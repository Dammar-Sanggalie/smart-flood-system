#!/usr/bin/env python3
"""
Train a genuine single-layer LSTM time-series forecasting model in pure NumPy
using Backpropagation Through Time (BPTT) and Adam optimizer on hydrological
water-level sequences (0 - 100 cm).

Outputs:
  1. backend/internal/ai/lstm_weights.json  (embedded directly in Go backend)
  2. ai/eval_results.json                   (exact train/val/test metrics)
  3. Laporan_Penelitian_Smart_Flood_Typst/figure/lstm-training-loss.png
  4. Laporan_Penelitian_Smart_Flood_Typst/figure/lstm-forecast-eval.png
"""

import json
import math
import os
import time
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt


SEED = 42
SEQ_LEN = 30          # Input lookback window (N = 30 steps)
HORIZON = 30          # Multi-step forecast horizon (K = 30 future steps)
HIDDEN_DIM = 32       # LSTM hidden & cell state dimension
MAX_LEVEL_CM = 100.0  # Reference container depth for normalization [0, 1]
EPOCHS = 80
BATCH_SIZE = 64
LR = 0.008


def sigmoid(x):
    x = np.clip(x, -30.0, 30.0)
    return 1.0 / (1.0 + np.exp(-x))


def generate_hydrograph_scenarios(rng: np.random.Generator):
    """
    Generate realistic water-level hydrological and laboratory container series (cm):
      1. Laboratory demo sinusoidal waves (periods 45s - 90s sampled at dt=2s)
      2. Flash-flood rising hydrographs (logistic / exponential surges)
      3. Flood rise + plateau + drainage recession curves
      4. Calm baseflow & slight ripple steady states
    """
    sequences = []

    # 1. Sinusoidal fill-and-drain cycles (matching 2s sampling cadence)
    for _ in range(18):
        length = 220
        t = np.arange(length) * 2.0  # seconds
        period = rng.uniform(45.0, 95.0)
        amp = rng.uniform(20.0, 42.0)
        mid = rng.uniform(35.0, 58.0)
        phase = rng.uniform(0.0, 2 * np.pi)
        signal = mid + amp * np.sin(2.0 * np.pi * t / period + phase)
        noise = rng.normal(0.0, 0.35, size=length)
        series = np.clip(signal + noise, 0.0, MAX_LEVEL_CM)
        sequences.append(series)

    # 2. Flash-flood logistic & storm surge hydrographs
    for _ in range(22):
        length = 200
        t = np.arange(length, dtype=np.float64)
        base = rng.uniform(8.0, 28.0)
        peak_rise = rng.uniform(45.0, 78.0)
        t_inflect = rng.uniform(55.0, 125.0)
        steepness = rng.uniform(0.05, 0.14)
        recession_tau = rng.uniform(50.0, 120.0)
        rise = peak_rise / (1.0 + np.exp(-steepness * (t - t_inflect)))
        decay_mask = t > (t_inflect + 20.0)
        decay = np.where(decay_mask, np.exp(-(t - (t_inflect + 20.0)) / recession_tau), 1.0)
        signal = base + rise * decay
        noise = rng.normal(0.0, 0.35, size=length)
        series = np.clip(signal + noise, 0.0, MAX_LEVEL_CM)
        sequences.append(series)

    # 3. Linear/staged step pumping & drainage events
    for _ in range(16):
        length = 180
        series = np.zeros(length)
        level = rng.uniform(12.0, 30.0)
        rate = rng.uniform(0.4, 1.4)
        switch_1 = int(rng.integers(35, 85))
        switch_2 = int(rng.integers(switch_1 + 25, 145))
        for i in range(length):
            if i < switch_1:
                level += rng.normal(0.0, 0.2)
            elif i < switch_2:
                level += rate + rng.normal(0.0, 0.25)
            else:
                level -= rate * rng.uniform(0.6, 1.0) + rng.normal(0.0, 0.25)
            level = float(np.clip(level, 0.0, MAX_LEVEL_CM))
            series[i] = level
        sequences.append(series)

    return sequences


def build_dataset(sequences, seq_len=SEQ_LEN, horizon=HORIZON):
    X_list, Y_list = [], []
    for s in sequences:
        norm = s / MAX_LEVEL_CM
        max_start = len(norm) - seq_len - horizon
        for start in range(0, max_start, 2):
            X_list.append(norm[start : start + seq_len])
            Y_list.append(norm[start + seq_len : start + seq_len + horizon])
    X = np.array(X_list, dtype=np.float64)[..., np.newaxis]  # (B, T, 1)
    Y = np.array(Y_list, dtype=np.float64)                    # (B, K)
    return X, Y


class NumpyLSTM:
    def __init__(self, input_dim=1, hidden_dim=HIDDEN_DIM, output_dim=HORIZON, seed=SEED):
        rng = np.random.default_rng(seed)
        self.input_dim = input_dim
        self.hidden_dim = hidden_dim
        self.output_dim = output_dim

        # Xavier/Glorot & orthogonal initialization for LSTM gates (f, i, c, o)
        scale_x = math.sqrt(2.0 / (input_dim + hidden_dim))
        scale_h = math.sqrt(1.0 / hidden_dim)

        def init_w():
            return rng.normal(0.0, scale_x, size=(input_dim, hidden_dim))

        def init_u():
            mat = rng.normal(0.0, scale_h, size=(hidden_dim, hidden_dim))
            q, _ = np.linalg.qr(mat)
            return q

        self.params = {
            "Wf": init_w(), "Uf": init_u(), "bf": np.ones(hidden_dim),  # forget bias = 1
            "Wi": init_w(), "Ui": init_u(), "bi": np.zeros(hidden_dim),
            "Wc": init_w(), "Uc": init_u(), "bc": np.zeros(hidden_dim),
            "Wo": init_w(), "Uo": init_u(), "bo": np.zeros(hidden_dim),
            "Wy": rng.normal(0.0, math.sqrt(2.0 / (hidden_dim + output_dim)), size=(hidden_dim, output_dim)),
            "by": np.zeros(output_dim),
        }

        # Adam state
        self.m = {k: np.zeros_like(v) for k, v in self.params.items()}
        self.v = {k: np.zeros_like(v) for k, v in self.params.items()}
        self.step_count = 0

    def forward(self, X):
        """
        X: shape (B, T, 1)
        Returns y_pred: shape (B, output_dim), plus cache for BPTT.
        """
        B, T, _ = X.shape
        H = self.hidden_dim
        p = self.params

        h = np.zeros((B, H), dtype=np.float64)
        c = np.zeros((B, H), dtype=np.float64)
        cache = []

        for t in range(T):
            x_t = X[:, t, :]  # (B, 1)
            f_t = sigmoid(x_t @ p["Wf"] + h @ p["Uf"] + p["bf"])
            i_t = sigmoid(x_t @ p["Wi"] + h @ p["Ui"] + p["bi"])
            c_tilde = np.tanh(x_t @ p["Wc"] + h @ p["Uc"] + p["bc"])
            c_next = f_t * c + i_t * c_tilde
            o_t = sigmoid(x_t @ p["Wo"] + h @ p["Uo"] + p["bo"])
            tanh_c = np.tanh(c_next)
            h_next = o_t * tanh_c

            cache.append((x_t, h, c, f_t, i_t, c_tilde, c_next, o_t, tanh_c))
            h, c = h_next, c_next

        y_pred = h @ p["Wy"] + p["by"]
        return y_pred, cache, h

    def backward_and_step(self, X, Y_true, y_pred, cache, h_last, lr=LR, clip=5.0):
        B, T, _ = X.shape
        H = self.hidden_dim
        p = self.params
        grads = {k: np.zeros_like(v) for k, v in p.items()}

        # MSE loss derivative: dL/dy_pred = 2 * (y_pred - Y_true) / (B * K)
        dy = (2.0 / (B * self.output_dim)) * (y_pred - Y_true)
        grads["Wy"] = h_last.T @ dy
        grads["by"] = np.sum(dy, axis=0)

        dh_next = dy @ p["Wy"].T
        dc_next = np.zeros((B, H), dtype=np.float64)

        for t in reversed(range(T)):
            x_t, h_prev, c_prev, f_t, i_t, c_tilde, c_t, o_t, tanh_c = cache[t]

            do_t = dh_next * tanh_c
            do_raw = do_t * o_t * (1.0 - o_t)

            dc = dc_next + dh_next * o_t * (1.0 - tanh_c ** 2)

            dc_tilde = dc * i_t
            dc_tilde_raw = dc_tilde * (1.0 - c_tilde ** 2)

            di_t = dc * c_tilde
            di_raw = di_t * i_t * (1.0 - i_t)

            df_t = dc * c_prev
            df_raw = df_t * f_t * (1.0 - f_t)

            grads["Wf"] += x_t.T @ df_raw
            grads["Uf"] += h_prev.T @ df_raw
            grads["bf"] += np.sum(df_raw, axis=0)

            grads["Wi"] += x_t.T @ di_raw
            grads["Ui"] += h_prev.T @ di_raw
            grads["bi"] += np.sum(di_raw, axis=0)

            grads["Wc"] += x_t.T @ dc_tilde_raw
            grads["Uc"] += h_prev.T @ dc_tilde_raw
            grads["bc"] += np.sum(dc_tilde_raw, axis=0)

            grads["Wo"] += x_t.T @ do_raw
            grads["Uo"] += h_prev.T @ do_raw
            grads["bo"] += np.sum(do_raw, axis=0)

            dh_next = (
                df_raw @ p["Uf"].T
                + di_raw @ p["Ui"].T
                + dc_tilde_raw @ p["Uc"].T
                + do_raw @ p["Uo"].T
            )
            dc_next = dc * f_t

        # Global gradient norm clipping
        total_norm = math.sqrt(sum(float(np.sum(g ** 2)) for g in grads.values()))
        if total_norm > clip:
            factor = clip / (total_norm + 1e-8)
            for k in grads:
                grads[k] *= factor

        # Adam update
        self.step_count += 1
        beta1, beta2, eps = 0.9, 0.999, 1e-8
        for k in p:
            self.m[k] = beta1 * self.m[k] + (1.0 - beta1) * grads[k]
            self.v[k] = beta2 * self.v[k] + (1.0 - beta2) * (grads[k] ** 2)
            m_hat = self.m[k] / (1.0 - beta1 ** self.step_count)
            v_hat = self.v[k] / (1.0 - beta2 ** self.step_count)
            p[k] -= lr * m_hat / (np.sqrt(v_hat) + eps)

    def predict(self, X):
        y_pred, _, _ = self.forward(X)
        return y_pred


def compute_metrics(y_true_cm, y_pred_cm):
    err = y_pred_cm - y_true_cm
    rmse = float(np.sqrt(np.mean(err ** 2)))
    mae = float(np.mean(np.abs(err)))
    ss_res = float(np.sum(err ** 2))
    ss_tot = float(np.sum((y_true_cm - np.mean(y_true_cm)) ** 2))
    r2 = 1.0 - (ss_res / ss_tot) if ss_tot > 0 else 0.0
    return {"rmseCm": round(rmse, 4), "maeCm": round(mae, 4), "r2": round(r2, 4)}


def main():
    t0 = time.time()
    rng = np.random.default_rng(SEED)
    sequences = generate_hydrograph_scenarios(rng)
    X, Y = build_dataset(sequences, SEQ_LEN, HORIZON)

    # Shuffle & split: 70% train, 15% val, 15% test
    n = len(X)
    idx = rng.permutation(n)
    X, Y = X[idx], Y[idx]

    n_train = int(0.70 * n)
    n_val = int(0.15 * n)

    X_train, Y_train = X[:n_train], Y[:n_train]
    X_val, Y_val = X[n_train : n_train + n_val], Y[n_train : n_train + n_val]
    X_test, Y_test = X[n_train + n_val :], Y[n_train + n_val :]

    print(f"Dataset size: total={n}, train={len(X_train)}, val={len(X_val)}, test={len(X_test)}")

    model = NumpyLSTM(input_dim=1, hidden_dim=HIDDEN_DIM, output_dim=HORIZON, seed=SEED)
    train_losses = []
    val_losses = []
    best_val = float("inf")
    best_params = None

    for epoch in range(1, EPOCHS + 1):
        perm = rng.permutation(len(X_train))
        epoch_loss = 0.0
        batches = 0
        # Cosine / step lr decay
        lr = LR * (0.5 ** (epoch // 30))

        for start in range(0, len(X_train), BATCH_SIZE):
            b_idx = perm[start : start + BATCH_SIZE]
            xb, yb = X_train[b_idx], Y_train[b_idx]
            yp, cache, h_last = model.forward(xb)
            loss = float(np.mean((yp - yb) ** 2))
            model.backward_and_step(xb, yb, yp, cache, h_last, lr=lr)
            epoch_loss += loss
            batches += 1

        train_mse = epoch_loss / max(batches, 1)
        val_pred = model.predict(X_val)
        val_mse = float(np.mean((val_pred - Y_val) ** 2))
        train_losses.append(train_mse)
        val_losses.append(val_mse)

        if val_mse < best_val:
            best_val = val_mse
            best_params = {k: v.copy() for k, v in model.params.items()}

        if epoch % 10 == 0 or epoch == 1:
            print(
                f"Epoch {epoch:02d}/{EPOCHS} | train_mse={train_mse:.6f} | "
                f"val_mse={val_mse:.6f} | val_rmse_cm={math.sqrt(val_mse)*MAX_LEVEL_CM:.3f} cm"
            )

    # Restore best validation weights
    model.params = best_params

    # Evaluate on Test Set
    t_inf0 = time.perf_counter()
    test_pred_norm = model.predict(X_test)
    t_inf1 = time.perf_counter()
    per_sample_ms = ((t_inf1 - t_inf0) * 1000.0) / len(X_test)

    y_test_cm = Y_test * MAX_LEVEL_CM
    y_pred_cm = np.clip(test_pred_norm * MAX_LEVEL_CM, 0.0, MAX_LEVEL_CM)

    overall_metrics = compute_metrics(y_test_cm, y_pred_cm)

    # Per-horizon residual std on validation set for empirical 95% confidence cone
    val_pred_cm = np.clip(model.predict(X_val) * MAX_LEVEL_CM, 0.0, MAX_LEVEL_CM)
    val_true_cm = Y_val * MAX_LEVEL_CM
    horizon_sigma = np.std(val_true_cm - val_pred_cm, axis=0)
    horizon_sigma = np.maximum(horizon_sigma, 0.5)  # min floor 0.5 cm

    # Check empirical 95% PI coverage on Test Set
    lower_95 = y_pred_cm - 1.96 * horizon_sigma[np.newaxis, :]
    upper_95 = y_pred_cm + 1.96 * horizon_sigma[np.newaxis, :]
    pi_coverage = float(np.mean((y_test_cm >= lower_95) & (y_test_cm <= upper_95)) * 100.0)

    # Key step metrics: step 8 (~25% horizon), step 15 (50% horizon), step 30 (100% horizon)
    step8_metrics = compute_metrics(y_test_cm[:, 7], y_pred_cm[:, 7])
    step15_metrics = compute_metrics(y_test_cm[:, 14], y_pred_cm[:, 14])
    step30_metrics = compute_metrics(y_test_cm[:, 29], y_pred_cm[:, 29])

    eval_summary = {
        "architecture": f"LSTM(input=1, hidden={HIDDEN_DIM}, lookback={SEQ_LEN}, horizon={HORIZON})",
        "dataset": {"total": n, "train": len(X_train), "val": len(X_val), "test": len(X_test)},
        "epochs": EPOCHS,
        "trainingDurationSeconds": round(time.time() - t0, 2),
        "testMetricsOverall": overall_metrics,
        "testMetricsStep8": step8_metrics,
        "testMetricsStep15": step15_metrics,
        "testMetricsStep30": step30_metrics,
        "pi95CoveragePct": round(pi_coverage, 2),
        "pythonAvgInferenceMs": round(per_sample_ms, 4),
    }
    print("\n=== TEST EVALUATION ===")
    print(json.dumps(eval_summary, indent=2))

    # Export weights for Go backend
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    weights_path = os.path.join(root, "backend", "internal", "ai", "lstm_weights.json")
    os.makedirs(os.path.dirname(weights_path), exist_ok=True)

    weights_payload = {
        "seqLen": SEQ_LEN,
        "horizon": HORIZON,
        "hiddenDim": HIDDEN_DIM,
        "maxLevelCm": MAX_LEVEL_CM,
        "horizonSigmaCm": [round(float(x), 5) for x in horizon_sigma],
        "metrics": eval_summary["testMetricsOverall"],
        "metricsStep15": step15_metrics,
        "metricsStep30": step30_metrics,
        "pi95CoveragePct": eval_summary["pi95CoveragePct"],
        "weights": {k: v.tolist() for k, v in model.params.items()},
    }
    with open(weights_path, "w") as f:
        json.dump(weights_payload, f)
    print(f"Saved weights to {weights_path}")

    eval_path = os.path.join(root, "ai", "eval_results.json")
    with open(eval_path, "w") as f:
        json.dump(eval_summary, f, indent=2)

    # Generate high-resolution report figures
    fig_dir = os.path.join(root, "Laporan_Penelitian_Smart_Flood_Typst", "figure")
    os.makedirs(fig_dir, exist_ok=True)

    # Plot 1: Training & Validation Loss
    plt.figure(figsize=(7.5, 4.2), dpi=220)
    epochs_axis = np.arange(1, EPOCHS + 1)
    plt.plot(epochs_axis, np.sqrt(train_losses) * MAX_LEVEL_CM, label="Training RMSE (cm)", color="#0284c7", linewidth=2)
    plt.plot(epochs_axis, np.sqrt(val_losses) * MAX_LEVEL_CM, label="Validation RMSE (cm)", color="#f59e0b", linewidth=2, linestyle="--")
    plt.title("Kurva Konvergensi Pelatihan Model LSTM (BPTT + Adam)", fontsize=11, fontweight="bold", pad=10)
    plt.xlabel("Epoch", fontsize=10)
    plt.ylabel("RMSE Ketinggian Air (cm)", fontsize=10)
    plt.grid(True, linestyle=":", alpha=0.6)
    plt.legend(frameon=True, fontsize=9)
    plt.tight_layout()
    loss_fig_path = os.path.join(fig_dir, "lstm-training-loss.png")
    plt.savefig(loss_fig_path)
    plt.close()
    print(f"Saved {loss_fig_path}")

    # Plot 2: Representative Test Sample Trajectory (Rising Surge Case + Sinusoidal Case)
    # Pick a steep rising sample and an oscillating sample from test set
    rising_scores = Y_test[:, -1] - X_test[:, -1, 0]
    rise_idx = int(np.argmax(rising_scores))
    osc_scores = np.std(Y_test, axis=1)
    osc_idx = int(np.argsort(osc_scores)[int(len(osc_scores) * 0.75)])

    fig, axes = plt.subplots(1, 2, figsize=(10.5, 4.2), dpi=220)
    for ax, s_idx, title in [
        (axes[0], rise_idx, "Skenario Uji A: Kenaikan Cepat (Surge)"),
        (axes[1], osc_idx, "Skenario Uji B: Fluktuasi Dinamis Siklus"),
    ]:
        hist = X_test[s_idx, :, 0] * MAX_LEVEL_CM
        true_fut = y_test_cm[s_idx]
        pred_fut = y_pred_cm[s_idx]
        low_fut = np.clip(pred_fut - 1.96 * horizon_sigma, 0.0, MAX_LEVEL_CM)
        up_fut = np.clip(pred_fut + 1.96 * horizon_sigma, 0.0, MAX_LEVEL_CM)

        t_hist = np.arange(-SEQ_LEN + 1, 1)
        t_fut = np.arange(1, HORIZON + 1)

        ax.plot(t_hist, hist, color="#0f172a", linewidth=1.8, label="Historis Input (30 step)")
        ax.plot(t_fut, true_fut, color="#0284c7", linewidth=2.0, label="Aktual (Ground Truth)")
        ax.plot(t_fut, pred_fut, color="#7c3aed", linewidth=2.0, linestyle="--", label="Prediksi LSTM")
        ax.fill_between(t_fut, low_fut, up_fut, color="#7c3aed", alpha=0.18, label="95% Confidence Interval")
        ax.axhline(80.0, color="#e11d48", linestyle=":", linewidth=1.2, label="Ambang Bahaya (80 cm)")
        ax.axhline(50.0, color="#d97706", linestyle=":", linewidth=1.2, label="Ambang Siaga (50 cm)")
        ax.axvline(0, color="#64748b", linestyle="-.", linewidth=1.0)
        ax.set_title(title, fontsize=10, fontweight="bold")
        ax.set_xlabel("Langkah Waktu Relatif (Step)", fontsize=9)
        ax.set_ylabel("Ketinggian Air (cm)", fontsize=9)
        ax.set_ylim(-2, 105)
        ax.grid(True, linestyle=":", alpha=0.5)
        ax.legend(fontsize=7.5, loc="upper left")

    plt.suptitle(
        f"Evaluasi Prediksi Multi-Horizon LSTM pada Dataset Uji (Overall RMSE = {overall_metrics['rmseCm']:.2f} cm, MAE = {overall_metrics['maeCm']:.2f} cm, R2 = {overall_metrics['r2']:.3f})",
        fontsize=10.5,
        fontweight="bold",
    )
    plt.tight_layout()
    eval_fig_path = os.path.join(fig_dir, "lstm-forecast-eval.png")
    plt.savefig(eval_fig_path)
    plt.close()
    print(f"Saved {eval_fig_path}")


if __name__ == "__main__":
    main()

// Package ai provides native in-process LSTM time-series water-level forecasting
// and Indonesian BNPB/BPBD GenAI situational report & tactical QA generation.
package ai

import (
	_ "embed"
	"encoding/json"
	"fmt"
	"math"
	"time"

	"smartflood/backend/internal/calculation"
	"smartflood/backend/internal/models"
)

//go:embed lstm_weights.json
var embeddedLSTMWeights []byte

type weightPayload struct {
	SeqLen         int         `json:"seqLen"`
	Horizon        int         `json:"horizon"`
	HiddenDim      int         `json:"hiddenDim"`
	MaxLevelCm     float64     `json:"maxLevelCm"`
	HorizonSigmaCm []float64   `json:"horizonSigmaCm"`
	Metrics        evalMetrics `json:"metrics"`
	Weights        rawWeights  `json:"weights"`
}

type evalMetrics struct {
	RMSECm float64 `json:"rmseCm"`
	MAECm  float64 `json:"maeCm"`
	R2     float64 `json:"r2"`
}

type rawWeights struct {
	Wf [][]float64 `json:"Wf"`
	Uf [][]float64 `json:"Uf"`
	Bf []float64   `json:"bf"`
	Wi [][]float64 `json:"Wi"`
	Ui [][]float64 `json:"Ui"`
	Bi []float64   `json:"bi"`
	Wc [][]float64 `json:"Wc"`
	Uc [][]float64 `json:"Uc"`
	Bc []float64   `json:"bc"`
	Wo [][]float64 `json:"Wo"`
	Uo [][]float64 `json:"Uo"`
	Bo []float64   `json:"bo"`
	Wy [][]float64 `json:"Wy"`
	By []float64   `json:"by"`
}

// LSTMModel performs zero-dependency in-process recurrent time-series inference.
type LSTMModel struct {
	payload weightPayload
}

// NewLSTMModel parses the embedded trained LSTM weights and returns a ready model.
func NewLSTMModel() (*LSTMModel, error) {
	var p weightPayload
	if err := json.Unmarshal(embeddedLSTMWeights, &p); err != nil {
		return nil, fmt.Errorf("ai: parse lstm weights: %w", err)
	}
	if p.SeqLen <= 0 || p.Horizon <= 0 || p.HiddenDim <= 0 {
		return nil, fmt.Errorf("ai: invalid LSTM dimensions")
	}
	return &LSTMModel{payload: p}, nil
}

func sigmoid(x float64) float64 {
	if x > 30 {
		x = 30
	} else if x < -30 {
		x = -30
	}
	return 1.0 / (1.0 + math.Exp(-x))
}

// forwardNorm runs the exact LSTM cell recurrence over normalized input sequence x (length T).
func (m *LSTMModel) forwardNorm(seq []float64) []float64 {
	H := m.payload.HiddenDim
	K := m.payload.Horizon
	w := m.payload.Weights

	h := make([]float64, H)
	c := make([]float64, H)
	hNext := make([]float64, H)
	cNext := make([]float64, H)

	for _, x := range seq {
		for j := 0; j < H; j++ {
			sumF := x*w.Wf[0][j] + w.Bf[j]
			sumI := x*w.Wi[0][j] + w.Bi[j]
			sumC := x*w.Wc[0][j] + w.Bc[j]
			sumO := x*w.Wo[0][j] + w.Bo[j]

			for i := 0; i < H; i++ {
				hi := h[i]
				sumF += hi * w.Uf[i][j]
				sumI += hi * w.Ui[i][j]
				sumC += hi * w.Uc[i][j]
				sumO += hi * w.Uo[i][j]
			}

			fT := sigmoid(sumF)
			iT := sigmoid(sumI)
			cTilde := math.Tanh(sumC)
			oT := sigmoid(sumO)

			cVal := fT*c[j] + iT*cTilde
			cNext[j] = cVal
			hNext[j] = oT * math.Tanh(cVal)
		}
		copy(c, cNext)
		copy(h, hNext)
	}

	out := make([]float64, K)
	for k := 0; k < K; k++ {
		s := w.By[k]
		for i := 0; i < H; i++ {
			s += h[i] * w.Wy[i][k]
		}
		out[k] = s
	}
	return out
}

// Predict executes LSTM inference on chronological or newest-first readings and computes
// rate of rise (dh/dt), 95% confidence bounds, and Estimated Time to Flood (ETTF).
// Note: readings slice from storage/service may be newest-first; Predict sorts/uses chronologically.
func (m *LSTMModel) Predict(readings []models.SensorReading, cfg *models.TankConfig) *models.ForecastResponse {
	start := time.Now()
	now := start.UTC()

	seqLen := m.payload.SeqLen
	horizon := m.payload.Horizon
	maxDepth := m.payload.MaxLevelCm
	if cfg != nil && cfg.DepthCm > 0 {
		maxDepth = cfg.DepthCm
	}
	dangerPct := 80.0
	if cfg != nil && cfg.DangerThresholdPct > 0 {
		dangerPct = cfg.DangerThresholdPct
	}
	dangerCm := (dangerPct / 100.0) * maxDepth

	// Collect valid readings in chronological order (oldest -> newest).
	valid := make([]models.SensorReading, 0, len(readings))
	for _, r := range readings {
		if r.SensorValid {
			valid = append(valid, r)
		}
	}
	if len(valid) >= 2 && valid[0].Timestamp.After(valid[len(valid)-1].Timestamp) {
		for i, j := 0, len(valid)-1; i < j; i, j = i+1, j-1 {
			valid[i], valid[j] = valid[j], valid[i]
		}
	}

	sampleCount := len(valid)
	var currentLevel float64
	if sampleCount > 0 {
		currentLevel = valid[sampleCount-1].WaterLevelCm
	}

	// Build normalized lookback window of length seqLen (front-pad with earliest level if warming up).
	normInput := make([]float64, seqLen)
	scale := maxDepth
	if scale <= 0 {
		scale = 100.0
	}

	if sampleCount == 0 {
		// No telemetry yet; zero vector
	} else if sampleCount >= seqLen {
		offset := sampleCount - seqLen
		for i := 0; i < seqLen; i++ {
			normInput[i] = calculation.ClampFloat(valid[offset+i].WaterLevelCm/scale, 0, 1)
		}
	} else {
		padLen := seqLen - sampleCount
		firstNorm := calculation.ClampFloat(valid[0].WaterLevelCm/scale, 0, 1)
		for i := 0; i < padLen; i++ {
			normInput[i] = firstNorm
		}
		for i := 0; i < sampleCount; i++ {
			normInput[padLen+i] = calculation.ClampFloat(valid[i].WaterLevelCm/scale, 0, 1)
		}
	}

	predNorm := m.forwardNorm(normInput)

	// Determine sampling step interval (default 2s matching ESP32/demo cadence).
	stepSeconds := 2.0
	if sampleCount >= 2 {
		lastIdx := sampleCount - 1
		span := valid[lastIdx].Timestamp.Sub(valid[0].Timestamp).Seconds()
		avgDt := span / float64(sampleCount-1)
		if avgDt >= 0.5 && avgDt <= 300.0 {
			stepSeconds = math.Round(avgDt*10) / 10
		}
	}
	baseTime := now
	if sampleCount > 0 {
		baseTime = valid[sampleCount-1].Timestamp
	}

	points := make([]models.ForecastPoint, horizon)
	sigmaScale := scale / m.payload.MaxLevelCm
	if sigmaScale <= 0 {
		sigmaScale = 1.0
	}

	for k := 0; k < horizon; k++ {
		predCm := calculation.ClampFloat(predNorm[k]*scale, 0, scale)
		sigma := 1.5
		if k < len(m.payload.HorizonSigmaCm) {
			sigma = m.payload.HorizonSigmaCm[k] * sigmaScale
		}
		lowCm := calculation.ClampFloat(predCm-1.96*sigma, 0, scale)
		upCm := calculation.ClampFloat(predCm+1.96*sigma, 0, scale)
		offsetSec := int(math.Round(float64(k+1) * stepSeconds))
		ptTime := baseTime.Add(time.Duration(offsetSec) * time.Second).Local()

		points[k] = models.ForecastPoint{
			Step:             k + 1,
			OffsetSeconds:    offsetSec,
			TimeLabel:        ptTime.Format("15:04:05"),
			PredictedLevelCm: round2(predCm),
			Lower95Cm:        round2(lowCm),
			Upper95Cm:        round2(upCm),
		}
	}

	// Calculate instantaneous rate of rise dh/dt (cm/min) over recent readings (up to last 6 samples)
	rateCmPerSec := computeSlopeCmPerSec(valid)
	// Also inspect model predicted short-term slope (+5 steps)
	if sampleCount == 0 {
		rateCmPerSec = 0
	} else if math.Abs(rateCmPerSec) < 0.001 && len(points) >= 5 {
		rateCmPerSec = (points[4].PredictedLevelCm - currentLevel) / (5.0 * stepSeconds)
	}
	rateCmPerMin := round2(rateCmPerSec * 60.0)

	trend := "STABLE"
	if rateCmPerMin > 1.5 {
		trend = "RISING"
	} else if rateCmPerMin < -1.5 {
		trend = "FALLING"
	}

	// Calculate ETTF (Estimated Time to Flood)
	ettfSec, ettfLabel, willFlood := computeETTF(currentLevel, dangerCm, rateCmPerSec, points, stepSeconds)

	h8, h15, h30 := currentLevel, currentLevel, currentLevel
	if len(points) >= 8 {
		h8 = points[7].PredictedLevelCm
	}
	if len(points) >= 15 {
		h15 = points[14].PredictedLevelCm
	}
	if len(points) >= 30 {
		h30 = points[29].PredictedLevelCm
	}

	elapsedMs := float64(time.Since(start).Microseconds()) / 1000.0

	fc := &models.ForecastResponse{
		CurrentLevelCm:     round2(currentLevel),
		RateOfRiseCmPerMin: rateCmPerMin,
		DangerThresholdCm:  round2(dangerCm),
		ETTFSeconds:        round2(ettfSec),
		ETTFLabel:          ettfLabel,
		WillFlood:          willFlood,
		Horizon8StepCm:     h8,
		Horizon15StepCm:    h15,
		Horizon30StepCm:    h30,
		TrendDirection:     trend,
		SampleCountUsed:    sampleCount,
		ModelArchitecture:  fmt.Sprintf("LSTM(hidden=%d, window=%d, horizon=%d) + Manning-Spatial", m.payload.HiddenDim, seqLen, horizon),
		TestRMSE:           m.payload.Metrics.RMSECm,
		TestMAE:            m.payload.Metrics.MAECm,
		TestR2:             m.payload.Metrics.R2,
		InferenceTimeMs:    0,
		GeneratedAt:        now,
		Points:             points,
	}

	enrichForecastWithSpatial(fc, valid, cfg, stepSeconds, rateCmPerSec)
	elapsedMs = float64(time.Since(start).Microseconds()) / 1000.0
	fc.InferenceTimeMs = math.Round(elapsedMs*1000) / 1000
	return fc
}

func computeSlopeCmPerSec(valid []models.SensorReading) float64 {
	n := len(valid)
	if n < 2 {
		return 0
	}
	k := 6
	if n < k {
		k = n
	}
	sub := valid[n-k:]
	t0 := sub[0].Timestamp
	var sumT, sumY, sumTT, sumTY float64
	for _, r := range sub {
		t := r.Timestamp.Sub(t0).Seconds()
		y := r.WaterLevelCm
		sumT += t
		sumY += y
		sumTT += t * t
		sumTY += t * y
	}
	kf := float64(k)
	denom := kf*sumTT - sumT*sumT
	if math.Abs(denom) < 1e-9 {
		return 0
	}
	return (kf*sumTY - sumT*sumY) / denom
}

func computeETTF(currentCm, dangerCm, rateCmPerSec float64, pts []models.ForecastPoint, stepSec float64) (float64, string, bool) {
	if currentCm >= dangerCm {
		return 0, "0 dtk (Status DANGER)", true
	}

	// First check if LSTM forecast trajectory crosses danger threshold within horizon
	prevVal := currentCm
	for _, p := range pts {
		if p.PredictedLevelCm >= dangerCm {
			// Linear interpolation within the crossing step
			frac := 1.0
			diff := p.PredictedLevelCm - prevVal
			if diff > 0 {
				frac = (dangerCm - prevVal) / diff
			}
			crossSec := float64(p.Step-1)*stepSec + frac*stepSec
			if crossSec < 0 {
				crossSec = float64(p.OffsetSeconds)
			}
			return crossSec, formatDurationIndo(crossSec), true
		}
		prevVal = p.PredictedLevelCm
	}

	// Fallback to linear dh/dt extrapolation if water is actively rising
	if rateCmPerSec > 0.025 { // > 1.5 cm/min
		ettfSec := (dangerCm - currentCm) / rateCmPerSec
		if ettfSec <= 7200 {
			return ettfSec, "~" + formatDurationIndo(ettfSec), true
		}
		return ettfSec, "> 2 jam", false
	}

	return -1, "Aman (Stabil / Surut)", false
}

func formatDurationIndo(sec float64) string {
	s := int(math.Round(sec))
	if s <= 0 {
		return "0 detik"
	}
	if s < 60 {
		return fmt.Sprintf("%d detik", s)
	}
	m := s / 60
	remS := s % 60
	if m < 60 {
		if remS == 0 {
			return fmt.Sprintf("%d menit", m)
		}
		return fmt.Sprintf("%d mnt %d dtk", m, remS)
	}
	h := m / 60
	remM := m % 60
	return fmt.Sprintf("%d jam %d mnt", h, remM)
}

func round2(v float64) float64 {
	return math.Round(v*100) / 100
}

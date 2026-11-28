# Smart Flood Early Warning System (3-Sensor AI-IoT + 3D Digital Twin)

> Sistem pemantauan & peringatan dini banjir spasio-temporal berbasis **ESP32 (Array 3-Sensor TDMA)**, **Go Backend + In-Process LSTM**, **Hidraulika Manning Runout**, **Sitrep Advisor BNPB/BPBD**, dan **3D Digital Twin Next.js 14**.

[![Go](https://img.shields.io/badge/Backend-Go-blue)](https://go.dev)
[![Next.js](https://img.shields.io/badge/Frontend-Next.js_14-black)](https://nextjs.org)
[![LSTM](https://img.shields.io/badge/AI-In--Process_LSTM-violet)](./backend/internal/ai)
[![MQTT](https://img.shields.io/badge/IoT-MQTT_%26_HTTP-green)](https://mqtt.org)

---

## Gambaran Proyek & Inovasi 3-Sensor

Berbeda dengan sistem IoT konvensional yang hanya menggunakan 1 sensor di 1 titik, sistem ini menggunakan **3 sensor HC-SR04 berurutan** pada 1 ESP32 (`TDMA round-robin 120 ms` bebas *crosstalk*):
1. **S1 (Hulu — `GPIO 5/18`)**: Elevasi tangki/kanal utama, tren $dh/dt$, prediksi **LSTM 30 langkah**, & estimasi waktu luap (**ETTF**).
2. **S2 (Pelimpah — `GPIO 19/23`)**: Deteksi awal limpasan melewati tanggul & ukur kecepatan rambat gelombang nyata ($v_{\text{obs}} = L_{12}/\Delta t_{12}$).
3. **S3 (Dataran Hilir — `GPIO 16/17`)**: Validasi jangkauan genangan (*flood runout extent*) menuju kawasan pemukiman serta pemicu alarm prioritas bahaya.

**Aliran data:**
```
ESP32 3-Sensor TDMA (S1/S2/S3) ──(HTTP POST / MQTT)──► Go Backend (:8080)
                                                          ├─ SQLite WAL & Water/Manning Math
                                                          ├─ In-Process LSTM Forecast & ETTF (0.127 ms)
                                                          ├─ BNPB Sitrep Advisor & Tactical QA
                                                          ▼
Browser (:3000) ◄── SSE Stream (/api/events) ─────── Next.js 14 + Digital Twin 3D 3-Zona
```

---

## Paket Dokumentasi Lengkap di Repositori

| Kebutuhan | Lokasi Folder / Dokumen |
|-----------|-------------------------|
| **Proposal Proyek** | [Proposal_Smart_Flood_Typst](./Proposal_Smart_Flood_Typst) ([PDF](./Proposal_Smart_Flood_Typst/proposal-smart-flood.pdf)) |
| **Laporan Penelitian (5 Bab UNESA)** | [Laporan_Smart_Flood_Typst](./Laporan_Smart_Flood_Typst) ([PDF](./Laporan_Smart_Flood_Typst/laporan-smart-flood.pdf)) |
| **Artikel Ilmiah 2-Kolom (IEEE/SINTA)** | [Artikel_Smart_Flood_Typst](./Artikel_Smart_Flood_Typst) ([PDF](./Artikel_Smart_Flood_Typst/artikel-smart-flood.pdf)) |
| **Slide Sidang & Poster Riset** | [Presentasi_Smart_Flood_Typst](./Presentasi_Smart_Flood_Typst) |
| **Firmware 3-Sensor & Arsip Wokwi** | [esp32/smart_flood_esp32.ino](./esp32/smart_flood_esp32.ino) & [esp32/wokwi](./esp32/wokwi) |
| **BOM Biaya, Wiring, Kalibrasi & Video Demo** | [docs/bom-wiring-3sensor.md](./docs/bom-wiring-3sensor.md), [docs/panduan-kalibrasi-dan-setup.md](./docs/panduan-kalibrasi-dan-setup.md), [docs/skrip-video-demo.md](./docs/skrip-video-demo.md) |

---

## Arsitektur & AI Pipeline

- **Arsitektur Lengkap**: [docs/architecture.md](./docs/architecture.md)
- **Pelatihan Model LSTM (`python3 ai/train_lstm.py`)**: Pure-NumPy BPTT + Adam optimizer (`3.940` sekuens; held-out test `RMSE = 4.45 cm`, `MAE = 2.73 cm`, `R² = 0.9537`), otomatis mengekspor `backend/internal/ai/lstm_weights.json`.

---

## Teknologi

| Komponen | Teknologi |
|----------|-----------|
| Mikrokontroler & Array | ESP32 DevKit-C V4 + 3× HC-SR04 (TDMA 120 ms) |
| Protokol IoT | HTTP REST POST JSON & MQTT v3/v5 |
| Backend & AI Engine | Go 1.21+ (`//go:embed` LSTM + Manning Hydraulic + BNPB NLG/LLM) |
| Database & Real-Time | SQLite WAL + Server-Sent Events (SSE) |
| Frontend & 3D Twin | Next.js 14, React 18, TypeScript, Tailwind CSS, React Three Fiber / Three.js, Recharts |
| Dokumentasi Akademik | Typst (`typst compile`) |

---

## Persyaratan Instalasi

- **Go 1.21+** (`go version`)
- **Node.js 18+** (`node --version`)
- **Python 3.9+** + NumPy/Matplotlib *(opsional, hanya bila melatih ulang LSTM)*
- **Typst 0.13+** *(opsional, untuk kompilasi PDF Laporan/Proposal/Artikel/Slide/Poster)*

---

## Cara Menjalankan Cepat (macOS / Linux / Windows)

### Opsi Paling Praktis (macOS / Linux)
```bash
chmod +x run.sh && ./run.sh
```
Atau di Windows PowerShell: `./run.ps1`.

### Jalankan Manual (Terminal Terpisah)

**Terminal 1 — Backend Go (:8080):**
```bash
cd backend
cp .env.example .env      # Sesuaikan jika pakai MQTT / SMARTFLOOD_LLM_API_KEY
DEMO_MODE=true PORT=8080 FRONTEND_URL=http://localhost:3000 go run ./cmd/server/main.go
```
*(Ganti `DEMO_MODE=false` untuk mode produksi menerima data nyata dari ESP32 via HTTP POST `/api/readings` atau MQTT).*

**Terminal 2 — Frontend Next.js (:3000):**
```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```
Buka **http://localhost:3000** di browser.

---

## Verifikasi Unit Test & Benchmark AI

```bash
# 1. Uji semua modul Go + Benchmark inferensi LSTM & hidraulika
cd backend
go test -v -bench=BenchmarkLSTMInference ./...

# 2. Uji type-check & build produksi frontend
cd ../frontend
npm run build
```

Output terverifikasi terakhir:
- `internal/calculation`: **13/13 PASS** (uji matematis tangki, batas NaN/Inf/0 + uji pelimpah & Manning)
- `internal/ai`: **3/3 PASS** (`TestLSTMModelLoadAndPredict`, `TestSitrepAndChatGrounded`, `TestSpatialWavefrontAndRunout`)
- `BenchmarkLSTMInference-8`: **`0.127 ms/op`** (`127,203 ns/op` pada `9.265` iterasi)
- `npm run build`: sukses (`/` route `137 kB`, First Load JS `225 kB`)

---

## Rumus Inti Hidraulika & Air

```
waterLevelCm        = clamp(sensorHeightCm - distanceCm, 0, tankDepthCm)
fillPercentage      = clamp((waterLevelCm / tankDepthCm) × 100, 0, 100)
q (pelimpah, m²/s)  = 1.705 × ((h1 - h_crest) / 100)^(3/2)
v_manning (m/s)     = (1 / n) × y_eq^(2/3) × sqrt(S0)
R_spread (m)        = min(v_eff × t_aktif, V_surplus / (W × max(y_eq, 0.005)))
```

### Contoh:
- Tangki: 100cm × 50cm × 100cm
- Sensor height: 100cm, Distance: 40cm
- Water level = 100 - 40 = **60 cm**
- Fill = 60% → **300 liter** dari kapasitas 500 liter

---

## Menjalankan Unit Test

```powershell
# Backend tests
cd "c:\Users\mohre\Documents\Kuliah Dammar\Project\IOT\smart-flood-system\backend"
go test ./internal/calculation/... -v
```

Output yang diharapkan:
```
--- PASS: TestCalculateWaterLevel_EmptyTank (0.00s)
--- PASS: TestCalculateWaterLevel_HalfFull (0.00s)
--- PASS: TestCalculateWaterLevel_SixtyPercent (0.00s)
--- PASS: TestCalculateWaterLevel_ClampNegative (0.00s)
--- PASS: TestIsValidDistance_Zero (0.00s)
--- PASS: TestIsValidDistance_Negative (0.00s)
--- PASS: TestIsValidDistance_NaN (0.00s)
--- PASS: TestCalculateFillPercentage_ZeroDepth (0.00s)
PASS
ok  smartflood/backend/internal/calculation
```

---

## Troubleshooting

### Backend tidak bisa connect ke MQTT

Gejala: Log menampilkan "MQTT connection failed" atau terus "reconnecting"

Penyebab & solusi:
1. **Broker offline** → Test broker publik kadang tidak tersedia. Coba lagi setelah beberapa menit.
2. **Firewall memblokir port 1883** → Periksa Windows Firewall / antivirus.
3. **Topic salah** → Pastikan MQTT_TOPIC di .env sama dengan yang digunakan ESP32.

```powershell
# Test koneksi broker dari komputer
Test-NetConnection test.mosquitto.org -Port 1883
```

### Dashboard tidak update real-time

Gejala: Dashboard terbuka tapi angka tidak berubah

1. Pastikan backend berjalan: `Invoke-RestMethod http://localhost:8080/api/health`
2. Buka DevTools browser → Network → cari request ke `/api/events`
3. Status harus `200 OK` dengan `Content-Type: text/event-stream`
4. Jika CORS error: pastikan FRONTEND_URL di .env backend = `http://localhost:3000`

### Data tampil STALE

Gejala: Dashboard menampilkan indikator data lama

Artinya: tidak ada pesan MQTT baru dalam batas waktu yang dikonfigurasi (default 30 detik).

Cek:
1. Apakah ESP32 masih berjalan dan mengirim data?
2. Apakah koneksi Wi-Fi ESP32 stabil?
3. Apakah broker MQTT masih tersedia?

### Model 3D tangki tidak muncul

1. Pastikan browser mendukung WebGL: https://get.webgl.org
2. Refresh halaman
3. Buka DevTools → Console, cari error Three.js

### ESP32 mengirim data tapi tidak terdeteksi backend

1. Periksa topic MQTT — harus sama persis (case-sensitive)
2. Verifikasi format JSON payload dengan mosquitto_sub
3. Periksa log backend untuk error parsing

---

## Struktur Folder

```
SmartFloodSystem/
├── Proposal_Smart_Flood_Typst/       # Proposal Penelitian (Typst + PDF)
├── Laporan_Smart_Flood_Typst/        # Laporan Penelitian 5 Bab (1 folder resmi)
├── Artikel_Smart_Flood_Typst/        # Artikel Ilmiah 2-Kolom IEEE/SINTA (Typst + PDF)
├── esp32/
│   ├── smart_flood_esp32.ino         # Firmware 3-Sensor TDMA (S1, S2, S3)
│   └── wokwi/                        # Arsip proyek simulasi Wokwi (diagram.json, sketch.ino)
├── ai/
│   ├── train_lstm.py                 # Pelatihan LSTM (BPTT + Adam)
│   └── eval_results.json             # Metrik evaluasi held-out test set
├── backend/
│   ├── cmd/server/main.go            # Entry point peladen Go (:8080)
│   ├── internal/
│   │   ├── ai/                       # LSTM in-process, celeritas/runout spasial & Sitrep BNPB
│   │   ├── calculation/              # Rumus ketinggian air, pelimpah & hidraulika Manning
│   │   ├── config/                   # Konfigurasi environment
│   │   ├── models/                   # Struktur payload multi-sensor & forecast
│   │   ├── mqtt/                     # Subscriber MQTT
│   │   ├── service/                  # Logika bisnis + SSE + simulator gelombang 3-zona
│   │   ├── storage/                  # SQLite WAL + migrasi otomatis
│   │   └── api/                      # Handler HTTP & router
│   └── data/                         # Database SQLite lokal (gitignored)
├── frontend/
│   ├── app/page.tsx                  # Dashboard utama Next.js 14
│   ├── components/                   # 3D Twin 3-Zona, Chart LSTM, SpatialRunoutPanel, Sitrep AI
│   ├── hooks/                        # useSSE & useTankData
│   └── lib/                          # REST client & perhitungan lokal
├── docs/
│   ├── architecture.md
│   ├── bom-wiring-3sensor.md         # Rancangan 3-sensor TDMA, BOM biaya & wiring GPIO
│   ├── mqtt-payload.md
│   └── testing.md
└── README.md
```

---

## API Endpoints

| Method | Endpoint | Deskripsi |
|--------|----------|-----------|
| GET | /api/health | Status kesehatan backend |
| GET | /api/status | Status koneksi + pembacaan 3-sensor terbaru |
| GET | /api/readings/latest | Pembacaan sensor terbaru (`S1`, `S2`, `S3`) |
| GET | /api/readings | Histori pembacaan (`limit` & `offset`) |
| POST | /api/readings | Ingesti telemetri HTTP langsung dari ESP32 |
| GET | /api/config | Konfigurasi geometri tangki & hidraulika dataran |
| PUT | /api/config | Update konfigurasi tangki & jarak antar sensor |
| GET | /api/forecast | Proyeksi LSTM 30 langkah, ETTF, kecepatan & jarak runout |
| POST | /api/sitrep | Generator laporan situasi kebencanaan BNPB/BPBD otomatis |
| POST | /api/chat | Asisten tanya jawab taktis berbasis data live |
| GET | /api/events | SSE stream real-time (`reading` & `forecast`) |

---

## Catatan Keamanan

- Broker MQTT publik (test.mosquitto.org) tidak menjamin privasi data
- Jangan expose port backend ke internet tanpa autentikasi tambahan
- Jangan commit file .env yang berisi password
- Untuk penggunaan selain akademik, gunakan broker MQTT privat

---

## Lisensi

Proyek akademik — Sistem Informasi / Teknik Informatika

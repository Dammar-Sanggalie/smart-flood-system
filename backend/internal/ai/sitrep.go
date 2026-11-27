package ai

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
	"strings"
	"time"

	"smartflood/backend/internal/models"
)

// SitrepGenerator produces structured Indonesian BNPB/BPBD flood situational reports
// and answers operator questions using live telemetry + LSTM forecast context.
// It uses an external LLM API when SMARTFLOOD_LLM_API_KEY is configured, and falls
// back to a deterministic rule-grounded NLG engine when offline.
type SitrepGenerator struct {
	httpClient *http.Client
	apiKey     string
	baseURL    string
	modelName  string
}

// NewSitrepGenerator constructs a SitrepGenerator using optional SMARTFLOOD_LLM_* env vars.
func NewSitrepGenerator() *SitrepGenerator {
	apiKey := strings.TrimSpace(os.Getenv("SMARTFLOOD_LLM_API_KEY"))
	baseURL := strings.TrimSpace(os.Getenv("SMARTFLOOD_LLM_BASE_URL"))
	if baseURL == "" {
		baseURL = "https://api.openai.com/v1"
	}
	modelName := strings.TrimSpace(os.Getenv("SMARTFLOOD_LLM_MODEL"))
	if modelName == "" {
		modelName = "gpt-4o-mini"
	}

	return &SitrepGenerator{
		httpClient: &http.Client{Timeout: 8 * time.Second},
		apiKey:     apiKey,
		baseURL:    strings.TrimRight(baseURL, "/"),
		modelName:  modelName,
	}
}

// GenerateSitrep synthesizes telemetry and LSTM predictions into an actionable report.
func (g *SitrepGenerator) GenerateSitrep(
	reading *models.SensorReading,
	forecast *models.ForecastResponse,
	cfg *models.TankConfig,
	operatorNote string,
) *models.SitrepResponse {
	start := time.Now()
	now := start.UTC()

	// Build structured rule-grounded baseline first (guarantees zero hallucination on numbers)
	resp := g.buildRuleGroundedSitrep(reading, forecast, cfg, operatorNote, now)

	// Optionally enhance narrative phrasing via external LLM API if user explicitly configured SMARTFLOOD_LLM_API_KEY
	if g.apiKey != "" {
		prompt := buildSitrepPrompt(reading, forecast, cfg, operatorNote)
		if llmText, err := g.callLLM(prompt); err == nil && strings.TrimSpace(llmText) != "" {
			resp.FullMarkdown = llmText
			resp.EngineMode = "llm-api"
			resp.ModelName = g.modelName
		}
	}

	resp.GenerationTimeMs = float64(time.Since(start).Microseconds()) / 1000.0
	return resp
}

// AnswerQuestion handles operator natural-language queries grounded in live system metrics.
func (g *SitrepGenerator) AnswerQuestion(
	question string,
	reading *models.SensorReading,
	forecast *models.ForecastResponse,
	cfg *models.TankConfig,
) *models.ChatResponse {
	start := time.Now()
	qTrim := strings.TrimSpace(question)
	if qTrim == "" {
		qTrim = "Bagaimana kondisi ketinggian air dan prediksi banjir saat ini?"
	}

	if g.apiKey != "" {
		prompt := buildChatPrompt(qTrim, reading, forecast, cfg)
		if llmAns, err := g.callLLM(prompt); err == nil && strings.TrimSpace(llmAns) != "" {
			return &models.ChatResponse{
				Answer:           llmAns,
				EngineMode:       "llm-api",
				GenerationTimeMs: float64(time.Since(start).Microseconds()) / 1000.0,
				GeneratedAt:      time.Now().UTC(),
			}
		}
	}

	answer := g.buildGroundedChatAnswer(qTrim, reading, forecast, cfg)
	return &models.ChatResponse{
		Answer:           answer,
		EngineMode:       "rule-grounded-nlp",
		GenerationTimeMs: float64(time.Since(start).Microseconds()) / 1000.0,
		GeneratedAt:      time.Now().UTC(),
	}
}

func (g *SitrepGenerator) buildRuleGroundedSitrep(
	reading *models.SensorReading,
	forecast *models.ForecastResponse,
	cfg *models.TankConfig,
	operatorNote string,
	now time.Time,
) *models.SitrepResponse {
	localTime := now.Local().Format("02 Jan 2006 15:04:05 WIB")
	deviceID := "smartflood-esp32-01"
	status := "UNKNOWN"
	waterLevel := 0.0
	fillPct := 0.0
	volumeL := 0.0
	capL := 500.0
	if cfg != nil && cfg.LengthCm > 0 && cfg.WidthCm > 0 && cfg.DepthCm > 0 {
		capL = (cfg.LengthCm * cfg.WidthCm * cfg.DepthCm) / 1000.0
	}

	if reading != nil {
		deviceID = reading.DeviceID
		status = reading.CalculatedStatus
		waterLevel = reading.WaterLevelCm
		fillPct = reading.FillPercentage
		volumeL = reading.VolumeLiters
		if reading.CapacityLiters > 0 {
			capL = reading.CapacityLiters
		}
	}

	alertBadge := "SIAGA HIJAU (AMAN)"
	switch status {
	case "DANGER":
		alertBadge = "AWAS / SIAGA 1 (BAHAYA KRITIS)"
	case "WARNING":
		alertBadge = "WASPADA / SIAGA 2 (PERINGATAN DINI)"
	case "INVALID":
		alertBadge = "GANGGUAN SENSOR / PERLU INSPEKSI"
	}

	rateStr := "0.00 cm/menit (Stabil)"
	ettfLabel := "Aman (Stabil / Surut)"
	h15, h30 := waterLevel, waterLevel
	dangerCm := 80.0
	if forecast != nil {
		dirIndo := "Stabil"
		if forecast.TrendDirection == "RISING" {
			dirIndo = "Naik"
		} else if forecast.TrendDirection == "FALLING" {
			dirIndo = "Surut"
		}
		rateStr = fmt.Sprintf("%+.2f cm/menit (%s)", forecast.RateOfRiseCmPerMin, dirIndo)
		ettfLabel = forecast.ETTFLabel
		h15 = forecast.Horizon15StepCm
		h30 = forecast.Horizon30StepCm
		dangerCm = forecast.DangerThresholdCm
	}

	summary := fmt.Sprintf(
		"Pos pantau %s melaporkan elevasi muka air %.1f cm (kapasitas terisi %.1f%% atau %.1f L dari %.1f L) pada %s. Status operasional saat ini: %s.",
		deviceID, waterLevel, fillPct, volumeL, capL, localTime, alertBadge,
	)

	predictive := fmt.Sprintf(
		"Analisis deret waktu LSTM menunjukkan laju perubahan air %s. Proyeksi horizon menengah (+15 step) diperkirakan berada pada %.1f cm dan horizon akhir (+30 step) mencapai %.1f cm terhadap ambang kritis %.1f cm. Estimasi waktu menuju luapan (ETTF): %s.",
		rateStr, h15, h30, dangerCm, ettfLabel,
	)

	var sop []string
	var waMsg string

	switch status {
	case "DANGER":
		sop = []string{
			"Aktifkan protokol evakuasi segera di sektor hilir dan bunyikan sirine lokal secara berkelanjutan.",
			"Buka penuh pintu air pembuangan utama (spillway) serta operasikan seluruh pompa penguras darurat.",
			"Laporkan status AWAS kepada koordinator BPBD dan posko relawan RT/RW terdampak.",
		}
		waMsg = fmt.Sprintf(
			"🚨 *PERINGATAN DINI BANJIR (STATUS BAHAYA)*\nWaktu: %s\nPos Pantau: %s\nTinggi Air: %.1f cm (%.1f%% penuh)\nLaju: %s\nStatus: *AWAS - SEGERA EVAKUASI*\n\nWarga di wilayah dataran rendah dimohon segera mengamankan barang berharga dan menuju titik kumpul aman terdekat. Ikuti arahan petugas posko.",
			localTime, deviceID, waterLevel, fillPct, rateStr,
		)
	case "WARNING":
		sop = []string{
			"Tingkatkan frekuensi pengawasan posko dan siagakan petugas pengelola pintu air serta pompa cadangan.",
			"Pantau kurva ETTF LSTM secara intensif; jika ETTF kurang dari 5 menit, siapkan pembukaan pintu bypass.",
			"Sampaikan imbauan kesiapsiagaan awal kepada ketua RT/RW melalui kanal siaran warga.",
		}
		waMsg = fmt.Sprintf(
			"⚠️ *INFO SIAGA BANJIR (WASPADA)*\nWaktu: %s\nPos Pantau: %s\nTinggi Air: %.1f cm (%.1f%% penuh)\nLaju: %s\nEstimasi Batas Bahaya (ETTF): %s\n\nMuka air terpantau meningkat. Warga dimohon tetap waspada, bersihkan saluran drainase sekitar, dan pantau informasi resmi selanjutnya.",
			localTime, deviceID, waterLevel, fillPct, rateStr, ettfLabel,
		)
	default:
		sop = []string{
			"Pertahankan pemantauan rutin berkala melalui antarmuka Digital Twin dan log hidrograf.",
			"Pastikan catu daya ESP32, sensor ultrasonik HC-SR04, dan koneksi jaringan tetap dalam kondisi prima.",
		}
		waMsg = fmt.Sprintf(
			"✅ *LAPORAN PANTAU AIR (AMAN)*\nWaktu: %s\nPos Pantau: %s\nTinggi Air: %.1f cm (%.1f%%)\nLaju: %s\n\nKondisi debit air terpantau normal dan terkendali.",
			localTime, deviceID, waterLevel, fillPct, rateStr,
		)
	}

	if strings.TrimSpace(operatorNote) != "" {
		sop = append(sop, fmt.Sprintf("Catatan Operator: %s", strings.TrimSpace(operatorNote)))
	}

	var md strings.Builder
	md.WriteString(fmt.Sprintf("### LAPORAN SITUASI CEPAT (SITREP KEBENCANAAN)\n"))
	md.WriteString(fmt.Sprintf("- **Waktu Laporan**: %s\n", localTime))
	md.WriteString(fmt.Sprintf("- **Pos Pantau / Perangkat**: `%s`\n", deviceID))
	md.WriteString(fmt.Sprintf("- **Tingkat Siaga**: **%s**\n\n", alertBadge))
	md.WriteString(fmt.Sprintf("**1. Ringkasan Situasi Aktual**\n%s\n\n", summary))
	md.WriteString(fmt.Sprintf("**2. Analisis Prediktif LSTM & ETTF**\n%s\n\n", predictive))
	md.WriteString("**3. Rekomendasi Tindakan Lapangan (SOP)**\n")
	for i, item := range sop {
		md.WriteString(fmt.Sprintf("%d. %s\n", i+1, item))
	}
	md.WriteString(fmt.Sprintf("\n**4. Draf Pesan Siaran Cepat Warga**\n> %s", strings.ReplaceAll(waMsg, "\n", "\n> ")))

	return &models.SitrepResponse{
		Title:              fmt.Sprintf("Sitrep Kebencanaan — %s", alertBadge),
		AlertLevel:         alertBadge,
		Summary:            summary,
		PredictiveAnalysis: predictive,
		SOPActions:         sop,
		WhatsAppBroadcast:  waMsg,
		FullMarkdown:       md.String(),
		EngineMode:         "rule-grounded-nlp",
		ModelName:          "BNPB-Sitrep-NLG-v1",
		GeneratedAt:        now,
	}
}

func (g *SitrepGenerator) buildGroundedChatAnswer(
	q string,
	reading *models.SensorReading,
	forecast *models.ForecastResponse,
	cfg *models.TankConfig,
) string {
	ql := strings.ToLower(q)
	level := 0.0
	fill := 0.0
	status := "UNKNOWN"
	vol := 0.0
	capL := 500.0
	if reading != nil {
		level = reading.WaterLevelCm
		fill = reading.FillPercentage
		status = reading.CalculatedStatus
		vol = reading.VolumeLiters
		if reading.CapacityLiters > 0 {
			capL = reading.CapacityLiters
		}
	}
	depth := 100.0
	if cfg != nil && cfg.DepthCm > 0 {
		depth = cfg.DepthCm
	}

	if strings.Contains(ql, "kapan") || strings.Contains(ql, "ettf") || strings.Contains(ql, "meluap") || strings.Contains(ql, "bahaya") {
		if forecast == nil {
			return "Data telemetri belum cukup untuk menjalankan proyeksi LSTM."
		}
		return fmt.Sprintf(
			"Berdasarkan model LSTM saat ini (ketinggian %.1f cm, laju %+.2f cm/menit, tren %s), estimasi waktu menuju ambang bahaya %.1f cm (ETTF) adalah: **%s**. Pada horizon +30 step, muka air diprediksi berada di kisaran %.1f cm.",
			level, forecast.RateOfRiseCmPerMin, forecast.TrendDirection, forecast.DangerThresholdCm, forecast.ETTFLabel, forecast.Horizon30StepCm,
		)
	}

	if strings.Contains(ql, "sisa") || strings.Contains(ql, "kapasitas") || strings.Contains(ql, "tampung") || strings.Contains(ql, "volume") {
		remCm := depth - level
		if remCm < 0 {
			remCm = 0
		}
		remL := capL - vol
		if remL < 0 {
			remL = 0
		}
		return fmt.Sprintf(
			"Kapasitas reservoir saat ini terisi **%.1f%%** (%.1f L dari %.1f L). Ruang tampung tersisa adalah **%.1f liter** dengan jarak ruang aman vertikal **%.1f cm** sebelum puncak wadah %.1f cm.",
			fill, vol, capL, remL, remCm, depth,
		)
	}

	if strings.Contains(ql, "tindakan") || strings.Contains(ql, "sop") || strings.Contains(ql, "rekomendasi") || strings.Contains(ql, "evakuasi") {
		switch status {
		case "DANGER":
			return "Status saat ini **DANGER**! Rekomendasi segera: (1) buka penuh pintu air pembuangan, (2) operasikan pompa darurat, dan (3) kirim draf pesan siaran evakuasi kepada warga sektor hilir."
		case "WARNING":
			return "Status saat ini **WARNING (Siaga)**. Siagakan operator pintu air, pantau ETTF LSTM secara kontinu, dan informasikan kesiapsiagaan awal kepada relawan RT/RW."
		default:
			return "Status terpantau **SAFE (Aman)**. Pertahankan pemantauan rutin pada dashboard Digital Twin dan pastikan konektivitas sensor HC-SR04 stabil."
		}
	}

	if strings.Contains(ql, "akurasi") || strings.Contains(ql, "rmse") || strings.Contains(ql, "mae") || strings.Contains(ql, "model") || strings.Contains(ql, "lstm") {
		if forecast != nil {
			return fmt.Sprintf(
				"Mesin peramalan menggunakan arsitektur **%s** yang dievaluasi pada dataset uji terpisah dengan metrik **RMSE = %.2f cm**, **MAE = %.2f cm**, dan **R² = %.4f**. Latensi inferensi rata-rata pada server Go hanya **%.3f ms**.",
				forecast.ModelArchitecture, forecast.TestRMSE, forecast.TestMAE, forecast.TestR2, forecast.InferenceTimeMs,
			)
		}
	}

	// Default grounded summary
	ettfInfo := "belum tersedia"
	rate := 0.0
	if forecast != nil {
		ettfInfo = forecast.ETTFLabel
		rate = forecast.RateOfRiseCmPerMin
	}
	return fmt.Sprintf(
		"Kondisi terkini pos pantau: tinggi air **%.1f cm** (%.1f%% kapasitas, status **%s**), laju perubahan **%+.2f cm/menit**, dan estimasi ETTF **%s**. Anda dapat menanyakan tentang ETTF, sisa kapasitas, akurasi LSTM, atau rekomendasi SOP.",
		level, fill, status, rate, ettfInfo,
	)
}

func buildSitrepPrompt(r *models.SensorReading, f *models.ForecastResponse, cfg *models.TankConfig, note string) string {
	lvl, fill, status := 0.0, 0.0, "UNKNOWN"
	if r != nil {
		lvl, fill, status = r.WaterLevelCm, r.FillPercentage, r.CalculatedStatus
	}
	rate, ettf, h30 := 0.0, "N/A", lvl
	if f != nil {
		rate, ettf, h30 = f.RateOfRiseCmPerMin, f.ETTFLabel, f.Horizon30StepCm
	}
	return fmt.Sprintf(
		"Anda adalah analis operasi darurat BPBD/BNPB. Susun laporan Sitrep singkat berbahasa Indonesia yang terstruktur (Ringkasan, Prediksi LSTM, Rekomendasi SOP, Draf WA Warga) HANYA berdasarkan fakta berikut tanpa mengarang angka:\n"+
			"- Tinggi air: %.1f cm (%.1f%%)\n- Status: %s\n- Laju kenaikan: %+.2f cm/menit\n- Prediksi +30 step: %.1f cm\n- Estimasi ETTF: %s\n- Catatan operator: %s",
		lvl, fill, status, rate, h30, ettf, note,
	)
}

func buildChatPrompt(q string, r *models.SensorReading, f *models.ForecastResponse, cfg *models.TankConfig) string {
	lvl, fill, status := 0.0, 0.0, "UNKNOWN"
	if r != nil {
		lvl, fill, status = r.WaterLevelCm, r.FillPercentage, r.CalculatedStatus
	}
	rate, ettf, h30 := 0.0, "N/A", lvl
	if f != nil {
		rate, ettf, h30 = f.RateOfRiseCmPerMin, f.ETTFLabel, f.Horizon30StepCm
	}
	return fmt.Sprintf(
		"Jawab pertanyaan operator banjir secara singkat, akurat, dan berbahasa Indonesia berdasarkan data live ini:\n"+
			"Tinggi=%.1f cm (%.1f%%), Status=%s, Laju=%+.2f cm/menit, Prediksi+30=%.1f cm, ETTF=%s.\nPertanyaan: %s",
		lvl, fill, status, rate, h30, ettf, q,
	)
}

func (g *SitrepGenerator) callLLM(prompt string) (string, error) {
	bodyMap := map[string]interface{}{
		"model": g.modelName,
		"messages": []map[string]string{
			{"role": "system", "content": "Anda asisten mitigasi bencana banjir berbasis fakta telemetri IoT."},
			{"role": "user", "content": prompt},
		},
		"temperature": 0.3,
		"max_tokens":  500,
	}
	raw, err := json.Marshal(bodyMap)
	if err != nil {
		return "", err
	}
	req, err := http.NewRequest(http.MethodPost, g.baseURL+"/chat/completions", bytes.NewReader(raw))
	if err != nil {
		return "", err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Bearer "+g.apiKey)

	resp, err := g.httpClient.Do(req)
	if err != nil {
		return "", err
	}
	defer resp.Body.Close()
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return "", fmt.Errorf("llm http %d", resp.StatusCode)
	}
	respBytes, err := io.ReadAll(resp.Body)
	if err != nil {
		return "", err
	}
	var parsed struct {
		Choices []struct {
			Message struct {
				Content string `json:"content"`
			} `json:"message"`
		} `json:"choices"`
	}
	if err := json.Unmarshal(respBytes, &parsed); err != nil {
		return "", err
	}
	if len(parsed.Choices) == 0 {
		return "", fmt.Errorf("empty choices")
	}
	return parsed.Choices[0].Message.Content, nil
}

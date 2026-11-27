package ai

import (
	"testing"
	"time"

	"smartflood/backend/internal/models"
)

func TestLSTMModelLoadAndPredict(t *testing.T) {
	model, err := NewLSTMModel()
	if err != nil {
		t.Fatalf("failed to load embedded LSTM model: %v", err)
	}

	cfg := &models.TankConfig{
		LengthCm:           100,
		WidthCm:            50,
		DepthCm:            100,
		SensorHeightCm:     100,
		WarnThresholdPct:   50,
		DangerThresholdPct: 80,
	}

	// Simulate steadily rising water over 30 steps (from 20 cm to 63.5 cm)
	now := time.Now().UTC()
	readings := make([]models.SensorReading, 30)
	for i := 0; i < 30; i++ {
		lvl := 20.0 + float64(i)*1.5
		readings[i] = models.SensorReading{
			DeviceID:     "test-esp32",
			WaterLevelCm: lvl,
			SensorValid:  true,
			Timestamp:    now.Add(time.Duration(i*2) * time.Second),
		}
	}

	forecast := model.Predict(readings, cfg)
	if forecast == nil {
		t.Fatal("expected non-nil forecast")
	}
	if len(forecast.Points) != 30 {
		t.Fatalf("expected 30 forecast points, got %d", len(forecast.Points))
	}
	if forecast.TrendDirection != "RISING" {
		t.Errorf("expected RISING trend, got %s (rate=%.2f)", forecast.TrendDirection, forecast.RateOfRiseCmPerMin)
	}
	if !forecast.WillFlood || forecast.ETTFSeconds <= 0 {
		t.Errorf("expected positive ETTF warning for rising water toward 80cm, got willFlood=%v ettf=%.2f (%s)",
			forecast.WillFlood, forecast.ETTFSeconds, forecast.ETTFLabel)
	}
	if forecast.InferenceTimeMs > 50.0 {
		t.Errorf("expected fast in-process inference < 50ms, got %.3fms", forecast.InferenceTimeMs)
	}
	for _, p := range forecast.Points {
		if p.Lower95Cm > p.PredictedLevelCm || p.PredictedLevelCm > p.Upper95Cm {
			t.Fatalf("invalid 95%% CI ordering at step %d: [%.2f, %.2f, %.2f]",
				p.Step, p.Lower95Cm, p.PredictedLevelCm, p.Upper95Cm)
		}
	}
}

func TestSitrepAndChatGrounded(t *testing.T) {
	model, err := NewLSTMModel()
	if err != nil {
		t.Fatalf("load model: %v", err)
	}
	cfg := &models.TankConfig{
		LengthCm: 100, WidthCm: 50, DepthCm: 100, SensorHeightCm: 100,
		WarnThresholdPct: 50, DangerThresholdPct: 80,
	}
	now := time.Now().UTC()
	readings := []models.SensorReading{
		{DeviceID: "smartflood-esp32-01", WaterLevelCm: 55, FillPercentage: 55, VolumeLiters: 275, CapacityLiters: 500, CalculatedStatus: "WARNING", SensorValid: true, Timestamp: now.Add(-4 * time.Second)},
		{DeviceID: "smartflood-esp32-01", WaterLevelCm: 62, FillPercentage: 62, VolumeLiters: 310, CapacityLiters: 500, CalculatedStatus: "WARNING", SensorValid: true, Timestamp: now},
	}
	fc := model.Predict(readings, cfg)
	gen := NewSitrepGenerator()

	sitrep := gen.GenerateSitrep(&readings[1], fc, cfg, "Pintu air standby")
	if sitrep.AlertLevel == "" || len(sitrep.SOPActions) == 0 || sitrep.WhatsAppBroadcast == "" {
		t.Fatal("incomplete sitrep response")
	}

	chat := gen.AnswerQuestion("Kapan perkiraan air meluap?", &readings[1], fc, cfg)
	if chat.Answer == "" {
		t.Fatal("expected non-empty chat answer")
	}
}

func BenchmarkLSTMInference(b *testing.B) {
	model, err := NewLSTMModel()
	if err != nil {
		b.Fatal(err)
	}
	cfg := &models.TankConfig{
		LengthCm: 100, WidthCm: 50, DepthCm: 100, SensorHeightCm: 100,
		WarnThresholdPct: 60, DangerThresholdPct: 80,
	}
	now := time.Now().UTC()
	readings := make([]models.SensorReading, 30)
	for i := 0; i < 30; i++ {
		readings[i] = models.SensorReading{
			DeviceID:     "bench-esp32",
			WaterLevelCm: 30.0 + float64(i)*1.2,
			SensorValid:  true,
			Timestamp:    now.Add(time.Duration(i*2) * time.Second),
		}
	}
	b.ResetTimer()
	for i := 0; i < b.N; i++ {
		_ = model.Predict(readings, cfg)
	}
}

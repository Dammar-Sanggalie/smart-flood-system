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

func TestSpatialWavefrontAndRunout(t *testing.T) {
	model, err := NewLSTMModel()
	if err != nil {
		t.Fatalf("load model: %v", err)
	}
	cfg := &models.TankConfig{
		LengthCm: 100, WidthCm: 50, DepthCm: 100, SensorHeightCm: 100,
		DistanceS1ToS2Cm: 40, DistanceS2ToS3Cm: 50, SpillwayCrestPct: 70,
		FloodplainWidthCm: 50, ChannelSlope: 0.008, ManningN: 0.025,
		WarnThresholdPct: 60, DangerThresholdPct: 80, StaleTimeoutSeconds: 30,
	}

	now := time.Now().UTC()
	readings := make([]models.SensorReading, 20)
	// Simulate spillover wave surging over 70cm crest at S1 and arriving 2 steps (4s) later at S2 -> celerity ~10 cm/s
	for i := 0; i < 20; i++ {
		s1 := 52.0 + float64(i)*1.8 // crosses 70cm crest around i=10 -> ends at 86.2 cm
		s2 := 0.0
		if i >= 12 {
			s2 = (s1 - 70.0) * 1.1
			if i >= 2 {
				s2 = (52.0 + float64(i-2)*1.8 - 70.0) * 1.1
				if s2 < 0 {
					s2 = 0
				}
			}
		}
		s3 := 0.0
		if i >= 15 {
			s3 = (52.0 + float64(i-5)*1.8 - 70.0) * 0.6
			if s3 < 0 {
				s3 = 0
			}
		}
		readings[i] = models.SensorReading{
			DeviceID:       "test-3sensor",
			WaterLevelCm:   s1,
			WaterLevelS1Cm: s1,
			WaterLevelS2Cm: s2,
			WaterLevelS3Cm: s3,
			SensorValid:    true,
			SensorValidS1:  true,
			SensorValidS2:  true,
			SensorValidS3:  true,
			Timestamp:      now.Add(time.Duration(i*2) * time.Second),
		}
	}

	fc := model.Predict(readings, cfg)
	if fc.Spatial == nil {
		t.Fatal("expected Spatial forecast metrics")
	}
	if fc.Spatial.ObservedCelerityCmPerSec <= 0 {
		t.Errorf("expected positive observed celerity from S1->S2 cross-correlation, got %.2f (corr=%.2f)",
			fc.Spatial.ObservedCelerityCmPerSec, fc.Spatial.CelerityCorrelation)
	}
	if fc.Spatial.WaveVelocityCmPerSec <= 0 {
		t.Errorf("expected positive flat-plain spillover velocity, got %.2f", fc.Spatial.WaveVelocityCmPerSec)
	}
	if fc.Spatial.EstimatedRunoutCm <= 0 {
		t.Errorf("expected positive estimated inundation runout distance, got %.2f", fc.Spatial.EstimatedRunoutCm)
	}

	gen := NewSitrepGenerator()
	chat := gen.AnswerQuestion("Seberapa cepat luapan air datar dan sejauh apa jaraknya?", &readings[19], fc, cfg)
	if chat.Answer == "" {
		t.Fatal("expected non-empty spatial chat answer")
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

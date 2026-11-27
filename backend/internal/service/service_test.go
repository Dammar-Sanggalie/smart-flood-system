package service

import (
	"path/filepath"
	"testing"

	"smartflood/backend/internal/config"
	"smartflood/backend/internal/storage"
)

func newTestService(t *testing.T, demo bool) *Service {
	t.Helper()
	dbPath := filepath.Join(t.TempDir(), "test.db")
	db, err := storage.NewDB(dbPath)
	if err != nil {
		t.Fatalf("open db: %v", err)
	}
	t.Cleanup(func() { _ = db.Close() })
	if err := db.Init(); err != nil {
		t.Fatalf("init db: %v", err)
	}
	cfg := config.Load()
	cfg.DemoMode = demo
	return NewService(cfg, db)
}

func TestHardwarePayloadSingleAndThreeSensorIngestion(t *testing.T) {
	svc := newTestService(t, false)

	// 1. Simulate real ESP32 3-sensor HTTP/MQTT payload crossing crest (S1=75cm -> dist=25cm) and inundating S2/S3
	payload3 := []byte(`{
		"deviceId": "smartflood-esp32-01",
		"distanceCm": 25.0,
		"distanceS1Cm": 25.0,
		"distanceS2Cm": 92.0,
		"distanceS3Cm": 93.0,
		"sensorValid": true,
		"sensorValidS1": true,
		"sensorValidS2": true,
		"sensorValidS3": true,
		"status": "DANGER",
		"uptimeSeconds": 120
	}`)
	r, err := svc.ProcessSensorPayload(payload3)
	if err != nil {
		t.Fatalf("expected 3-sensor payload to succeed, got: %v", err)
	}
	if r.WaterLevelS1Cm != 75.0 || r.WaterLevelS2Cm != 8.0 || r.WaterLevelS3Cm != 7.0 {
		t.Fatalf("unexpected 3-zone water levels: S1=%.1f S2=%.1f S3=%.1f",
			r.WaterLevelS1Cm, r.WaterLevelS2Cm, r.WaterLevelS3Cm)
	}
	if !r.SpilloverActive || r.CalculatedStatus != "DANGER" {
		t.Fatalf("expected active spillover and DANGER status, got spill=%v status=%s",
			r.SpilloverActive, r.CalculatedStatus)
	}

	// 2. Simulate explicit sensor error (-1.0, sensorValid:false) from hardware — must NOT drop!
	errPayload := []byte(`{
		"deviceId": "smartflood-esp32-01",
		"distanceCm": -1.0,
		"sensorValid": false,
		"status": "INVALID"
	}`)
	rErr, err := svc.ProcessSensorPayload(errPayload)
	if err != nil {
		t.Fatalf("expected explicit sensorValid=false packet to be recorded cleanly, got: %v", err)
	}
	if rErr.SensorValid || rErr.CalculatedStatus != "INVALID" {
		t.Fatalf("expected SensorValid=false & INVALID status, got valid=%v status=%s",
			rErr.SensorValid, rErr.CalculatedStatus)
	}

	// 3. Verify NetworkInfo works cleanly
	netInfo := svc.GetNetworkInfo()
	if netInfo.Port == "" || netInfo.RecommendedHTTPEndpoint == "" {
		t.Fatalf("expected non-empty network info: %+v", netInfo)
	}
}

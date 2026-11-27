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

	// 3. Simulate Kevin's sketch_oct16a.ino.ino exact JSON schema (sensor1Cm..sensor3Cm, activeSensor)
	// in a 30 cm small demo bucket matching JARAK_SIAGA=15cm (50%) and JARAK_BAHAYA=10cm (66%)
	smallCfg := svc.GetConfig()
	smallCfg.DepthCm = 30
	smallCfg.SensorHeightCm = 30
	smallCfg.SensorHeightS2Cm = 30
	smallCfg.SensorHeightS3Cm = 30
	smallCfg.WarnThresholdPct = 50
	smallCfg.DangerThresholdPct = 66
	if err := svc.UpdateConfig(smallCfg); err != nil {
		t.Fatalf("update small container config: %v", err)
	}

	kevinPayload := []byte(`{
		"deviceId": "smartflood-esp32-01",
		"activeSensor": 2,
		"distanceCm": 8.5,
		"sensor1Cm": 24.0,
		"sensor2Cm": 8.5,
		"sensor3Cm": 26.0,
		"status": "DANGER",
		"sensorValid": true,
		"wifiConnected": true,
		"uptimeSeconds": 50
	}`)
	rKevin, err := svc.ProcessSensorPayload(kevinPayload)
	if err != nil {
		t.Fatalf("expected sketch_oct16a payload to succeed, got: %v", err)
	}
	if rKevin.ActiveSensor != 2 || rKevin.WaterLevelS1Cm != 6.0 || rKevin.WaterLevelS2Cm != 21.5 || rKevin.WaterLevelS3Cm != 4.0 {
		t.Fatalf("unexpected sketch_oct16a parsed levels: active=%d S1=%.1f S2=%.1f S3=%.1f",
			rKevin.ActiveSensor, rKevin.WaterLevelS1Cm, rKevin.WaterLevelS2Cm, rKevin.WaterLevelS3Cm)
	}
	if rKevin.CalculatedStatus != "DANGER" || !rKevin.SensorValid {
		t.Fatalf("expected DANGER from S2 8.5cm peak in 30cm bucket, got %s (valid=%v)", rKevin.CalculatedStatus, rKevin.SensorValid)
	}

	// 4. Verify partial hookup (only S2 plugged in, S1=-1.0) does not error out
	partialPayload := []byte(`{
		"deviceId": "smartflood-esp32-01",
		"activeSensor": 2,
		"distanceCm": 12.0,
		"sensor1Cm": -1.0,
		"sensor2Cm": 12.0,
		"sensor3Cm": -1.0,
		"status": "WARNING",
		"sensorValid": true
	}`)
	rPartial, err := svc.ProcessSensorPayload(partialPayload)
	if err != nil {
		t.Fatalf("expected partial S2-only payload to succeed, got: %v", err)
	}
	if rPartial.SensorValidS1 || !rPartial.SensorValidS2 || rPartial.WaterLevelS2Cm != 18.0 || rPartial.CalculatedStatus != "WARNING" {
		t.Fatalf("unexpected partial hookup result: validS1=%v validS2=%v S2=%.1f status=%s",
			rPartial.SensorValidS1, rPartial.SensorValidS2, rPartial.WaterLevelS2Cm, rPartial.CalculatedStatus)
	}

	// 5. Verify NetworkInfo works cleanly
	netInfo := svc.GetNetworkInfo()
	if netInfo.Port == "" || netInfo.RecommendedHTTPEndpoint == "" {
		t.Fatalf("expected non-empty network info: %+v", netInfo)
	}
}

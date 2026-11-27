// Package service contains the core business logic, state management, and SSE fan-out.
package service

import (
	"context"
	"encoding/json"
	"fmt"
	"log"
	"math"
	"sync"
	"time"

	"smartflood/backend/internal/ai"
	"smartflood/backend/internal/calculation"
	"smartflood/backend/internal/config"
	"smartflood/backend/internal/models"
	"smartflood/backend/internal/storage"
)

// SSEEvent is re-exported from models for convenience in the api package.
type SSEEvent = models.SSEEvent

// Service is the application core.  All public methods are concurrency-safe.
type Service struct {
	mu               sync.RWMutex
	tankConfig       *models.TankConfig
	lastReading      *models.SensorReading
	lastForecast     *models.ForecastResponse
	lastMsgAt        *time.Time
	mqttStatus       string
	sseClients       map[chan SSEEvent]struct{}
	db               *storage.DB
	appCfg           *config.Config
	realDataReceived bool // set true when any real (non-demo) reading arrives
	demoHistory      []models.SensorReading
	lstmModel        *ai.LSTMModel
	sitrepGen        *ai.SitrepGenerator
}

// NewService creates a Service and loads tank config from the database (or falls back to defaults).
func NewService(cfg *config.Config, db *storage.DB) *Service {
	lstmModel, err := ai.NewLSTMModel()
	if err != nil {
		log.Printf("[Service] Warning: could not load LSTM model: %v", err)
	} else {
		log.Println("[Service] In-process LSTM forecasting model loaded")
	}

	s := &Service{
		mqttStatus: "disconnected",
		sseClients: make(map[chan SSEEvent]struct{}),
		db:         db,
		appCfg:     cfg,
		lstmModel:  lstmModel,
		sitrepGen:  ai.NewSitrepGenerator(),
	}

	// Try to load persisted tank config; fall back to application defaults.
	dbCfg, err := db.LoadConfig()
	if err != nil {
		log.Printf("[Service] Could not load config from DB: %v — using defaults", err)
	}
	if dbCfg != nil {
		norm := calculation.NormalizeTankConfig(dbCfg)
		s.tankConfig = &norm
	} else {
		norm := calculation.NormalizeTankConfig(&models.TankConfig{
			LengthCm:            cfg.DefaultTankLength,
			WidthCm:             cfg.DefaultTankWidth,
			DepthCm:             cfg.DefaultTankDepth,
			SensorHeightCm:      cfg.DefaultSensorHeight,
			WarnThresholdPct:    cfg.DefaultWarnThreshold,
			DangerThresholdPct:  cfg.DefaultDangerThreshold,
			StaleTimeoutSeconds: cfg.DefaultStaleTimeout,
		})
		s.tankConfig = &norm
	}

	return s
}

// Start launches background goroutines.  ctx cancellation stops them cleanly.
func (s *Service) Start(ctx context.Context) {
	go s.staleChecker(ctx)
	if s.appCfg.DemoMode {
		log.Println("[Service] Demo mode active — seeding warmup window & generating synthetic sensor data")
		startOrigin := s.seedDemoWarmup()
		go s.demoGenerator(ctx, startOrigin)
	}
}

// ─── MQTT integration ────────────────────────────────────────────────────────

// ProcessMQTTMessage is the handler callback wired to the MQTT client.
// parse → validate → calculate → store → broadcast SSE
func (s *Service) ProcessMQTTMessage(payload []byte) {
	var p models.MQTTPayload
	if err := json.Unmarshal(payload, &p); err != nil {
		log.Printf("[Service] JSON unmarshal error: %v", err)
		return
	}

	// Double-check distance validity (MQTT client already checks, but be defensive).
	if !calculation.IsValidDistance(p.DistanceCm) {
		log.Printf("[Service] Dropping reading with invalid distanceCm=%v from device=%q",
			p.DistanceCm, p.DeviceID)
		return
	}

	s.mu.RLock()
	normCfg := calculation.NormalizeTankConfig(s.tankConfig)
	s.mu.RUnlock()

	distS1 := p.DistanceCm
	if p.DistanceS1Cm != nil && calculation.IsValidDistance(*p.DistanceS1Cm) {
		distS1 = *p.DistanceS1Cm
	}
	waterLevel, fillPct, volumeLiters, capacityLiters := calculation.CalculateAll(distS1, &normCfg)
	calcStatus := calculation.DetermineCalculatedStatus(fillPct, &normCfg)

	var distS2, distS3, lvlS2, lvlS3 float64
	var validS2, validS3 bool
	if p.DistanceS2Cm != nil && calculation.IsValidDistance(*p.DistanceS2Cm) {
		distS2 = *p.DistanceS2Cm
		lvlS2 = calculation.CalculateWaterLevel(distS2, normCfg.SensorHeightS2Cm, normCfg.DepthCm)
		validS2 = p.SensorValidS2 == nil || *p.SensorValidS2
	} else {
		distS2 = normCfg.SensorHeightS2Cm
	}
	if p.DistanceS3Cm != nil && calculation.IsValidDistance(*p.DistanceS3Cm) {
		distS3 = *p.DistanceS3Cm
		lvlS3 = calculation.CalculateWaterLevel(distS3, normCfg.SensorHeightS3Cm, normCfg.DepthCm)
		validS3 = p.SensorValidS3 == nil || *p.SensorValidS3
	} else {
		distS3 = normCfg.SensorHeightS3Cm
	}

	// Escalate multi-zone status if downstream floodplain S3 or spillway S2 shows water
	if validS3 && lvlS3 >= 5.0 {
		calcStatus = "DANGER"
	} else if validS2 && lvlS2 >= 3.0 && calcStatus == "SAFE" {
		calcStatus = "WARNING"
	}

	crestCm := normCfg.DepthCm * (normCfg.SpillwayCrestPct / 100.0)
	spillActive := (waterLevel > crestCm) || (validS2 && lvlS2 >= 2.0)

	now := time.Now().UTC()

	// Parse optional device timestamp; fall back to reception time.
	ts := now
	if p.Timestamp != "" {
		if t, err := time.Parse(time.RFC3339, p.Timestamp); err == nil {
			ts = t.UTC()
		}
	}

	sensorValid := true
	if p.SensorValid != nil {
		sensorValid = *p.SensorValid
	}
	validS1 := sensorValid
	if p.SensorValidS1 != nil {
		validS1 = *p.SensorValidS1
	}

	var uptimeSeconds int64
	if p.UptimeSeconds != nil {
		uptimeSeconds = *p.UptimeSeconds
	}

	r := &models.SensorReading{
		DeviceID:         p.DeviceID,
		DistanceCm:       distS1,
		DistanceS1Cm:     distS1,
		DistanceS2Cm:     distS2,
		DistanceS3Cm:     distS3,
		WaterLevelCm:     waterLevel,
		WaterLevelS1Cm:   waterLevel,
		WaterLevelS2Cm:   lvlS2,
		WaterLevelS3Cm:   lvlS3,
		FillPercentage:   fillPct,
		VolumeLiters:     volumeLiters,
		CapacityLiters:   capacityLiters,
		DeviceStatus:     p.Status,
		CalculatedStatus: calcStatus,
		SensorValid:      sensorValid,
		SensorValidS1:    validS1,
		SensorValidS2:    validS2,
		SensorValidS3:    validS3,
		SpilloverActive:  spillActive,
		IsStale:          false,
		UptimeSeconds:    uptimeSeconds,
		Timestamp:        ts,
		ReceivedAt:       now,
	}

	// Persist to database.
	if err := s.db.SaveReading(r); err != nil {
		log.Printf("[Service] DB save error: %v", err)
	}

	// Update in-memory state.
	s.mu.Lock()
	s.lastReading = r
	s.lastMsgAt = &now
	s.realDataReceived = true
	s.mu.Unlock()

	// Refresh LSTM forecast and broadcast both reading and forecast events.
	s.publishReadingAndForecast(r, now)

	log.Printf("[Service] Reading processed: device=%q dist=%.1fcm level=%.1fcm fill=%.1f%% status=%s",
		r.DeviceID, r.DistanceCm, r.WaterLevelCm, r.FillPercentage, r.CalculatedStatus)
}

// ─── State accessors ─────────────────────────────────────────────────────────

// GetLatestReading returns the most recent in-memory reading (may be nil).
func (s *Service) GetLatestReading() *models.SensorReading {
	s.mu.RLock()
	defer s.mu.RUnlock()
	return s.lastReading
}

// GetConfig returns a copy of the current tank configuration.
func (s *Service) GetConfig() *models.TankConfig {
	s.mu.RLock()
	defer s.mu.RUnlock()
	// Return a copy so callers cannot mutate shared state.
	cfgCopy := *s.tankConfig
	return &cfgCopy
}

// UpdateConfig validates, persists, and applies a new tank configuration.
// If there is an existing reading it is recalculated with the new config and broadcast.
func (s *Service) UpdateConfig(cfg *models.TankConfig) error {
	norm := calculation.NormalizeTankConfig(cfg)
	if err := validateConfig(&norm); err != nil {
		return err
	}

	if err := s.db.SaveConfig(&norm); err != nil {
		return fmt.Errorf("service: save config: %w", err)
	}

	s.mu.Lock()
	s.tankConfig = &norm

	// Recalculate the last reading with the new config dimensions.
	if s.lastReading != nil {
		r := s.lastReading
		wl, fillPct, vol, cap := calculation.CalculateAll(r.DistanceCm, &norm)
		r.WaterLevelCm = wl
		r.WaterLevelS1Cm = wl
		r.FillPercentage = fillPct
		r.VolumeLiters = vol
		r.CapacityLiters = cap
		if r.SensorValidS2 {
			r.WaterLevelS2Cm = calculation.CalculateWaterLevel(r.DistanceS2Cm, norm.SensorHeightS2Cm, norm.DepthCm)
		}
		if r.SensorValidS3 {
			r.WaterLevelS3Cm = calculation.CalculateWaterLevel(r.DistanceS3Cm, norm.SensorHeightS3Cm, norm.DepthCm)
		}
		crestCm := norm.DepthCm * (norm.SpillwayCrestPct / 100.0)
		r.SpilloverActive = (wl > crestCm) || (r.SensorValidS2 && r.WaterLevelS2Cm >= 2.0)
		r.CalculatedStatus = calculation.DetermineCalculatedStatus(fillPct, &norm)
		if r.SensorValidS3 && r.WaterLevelS3Cm >= 5.0 {
			r.CalculatedStatus = "DANGER"
		}
	}
	s.mu.Unlock()

	// Notify clients that config changed.
	s.BroadcastSSE(SSEEvent{
		Type:      "status",
		Data:      map[string]string{"event": "config_updated"},
		Timestamp: time.Now().UTC(),
	})

	log.Printf("[Service] Tank config updated: %+v", cfg)
	return nil
}

// GetStatus assembles the full status payload for the /api/status endpoint.
func (s *Service) GetStatus() models.StatusResponse {
	s.mu.RLock()
	defer s.mu.RUnlock()

	mode := "live"
	if s.appCfg.DemoMode && !s.realDataReceived {
		mode = "demo"
	}

	return models.StatusResponse{
		BackendStatus: "ok",
		MQTTStatus:    s.mqttStatus,
		LastReading:   s.lastReading,
		LastMessageAt: s.lastMsgAt,
		Mode:          mode,
	}
}

// GetHistory returns readings newest-first, using demo ring buffer while in active demo mode.
func (s *Service) GetHistory(limit, offset int) ([]models.SensorReading, error) {
	s.mu.RLock()
	useDemo := s.appCfg.DemoMode && !s.realDataReceived && len(s.demoHistory) > 0
	if useDemo {
		total := len(s.demoHistory)
		if offset >= total {
			s.mu.RUnlock()
			return []models.SensorReading{}, nil
		}
		end := offset + limit
		if end > total {
			end = total
		}
		out := make([]models.SensorReading, end-offset)
		copy(out, s.demoHistory[offset:end])
		s.mu.RUnlock()
		return out, nil
	}
	s.mu.RUnlock()
	return s.db.GetHistory(limit, offset)
}

// GetForecast returns the latest LSTM forecast or computes one on-demand from history.
func (s *Service) GetForecast() *models.ForecastResponse {
	if s.lstmModel == nil {
		return nil
	}
	readings, err := s.GetHistory(30, 0)
	if err != nil {
		readings = nil
	}
	s.mu.RLock()
	cfg := s.tankConfig
	cached := s.lastForecast
	s.mu.RUnlock()

	if len(readings) == 0 && cached != nil {
		return cached
	}
	fc := s.lstmModel.Predict(readings, cfg)
	s.mu.Lock()
	s.lastForecast = fc
	s.mu.Unlock()
	return fc
}

// GenerateSitrep builds a situational report grounded in live sensor reading + LSTM forecast.
func (s *Service) GenerateSitrep(operatorNote string) *models.SitrepResponse {
	fc := s.GetForecast()
	s.mu.RLock()
	reading := s.lastReading
	cfg := s.tankConfig
	s.mu.RUnlock()
	return s.sitrepGen.GenerateSitrep(reading, fc, cfg, operatorNote)
}

// AnswerChat answers operator questions grounded in current telemetry and LSTM forecast.
func (s *Service) AnswerChat(question string) *models.ChatResponse {
	fc := s.GetForecast()
	s.mu.RLock()
	reading := s.lastReading
	cfg := s.tankConfig
	s.mu.RUnlock()
	return s.sitrepGen.AnswerQuestion(question, reading, fc, cfg)
}

func (s *Service) publishReadingAndForecast(r *models.SensorReading, now time.Time) {
	s.BroadcastSSE(SSEEvent{
		Type:      "reading",
		Data:      r,
		Timestamp: now,
	})
	if fc := s.GetForecast(); fc != nil {
		s.BroadcastSSE(SSEEvent{
			Type:      "forecast",
			Data:      fc,
			Timestamp: now,
		})
	}
}

// SetMQTTStatus is called by the MQTT client to update connection status.
func (s *Service) SetMQTTStatus(status string) {
	s.mu.Lock()
	s.mqttStatus = status
	s.mu.Unlock()

	s.BroadcastSSE(SSEEvent{
		Type:      "connection",
		Data:      map[string]string{"mqttStatus": status},
		Timestamp: time.Now().UTC(),
	})
}

// ─── SSE fan-out ──────────────────────────────────────────────────────────────

// RegisterSSEClient creates a buffered channel for a new SSE subscriber.
func (s *Service) RegisterSSEClient() chan SSEEvent {
	ch := make(chan SSEEvent, 32) // buffer prevents slow clients from blocking
	s.mu.Lock()
	s.sseClients[ch] = struct{}{}
	s.mu.Unlock()
	log.Printf("[SSE] Client registered (total=%d)", s.sseClientCount())
	return ch
}

// UnregisterSSEClient removes the subscriber and closes its channel.
func (s *Service) UnregisterSSEClient(ch chan SSEEvent) {
	s.mu.Lock()
	delete(s.sseClients, ch)
	close(ch)
	s.mu.Unlock()
	log.Printf("[SSE] Client unregistered (total=%d)", s.sseClientCount())
}

// BroadcastSSE delivers an event to every registered SSE client.
// It uses a non-blocking send so a slow client never blocks the broadcast.
func (s *Service) BroadcastSSE(event SSEEvent) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	for ch := range s.sseClients {
		select {
		case ch <- event:
		default:
			// Client channel is full — drop this event rather than block.
			log.Printf("[SSE] Dropped event for slow client (type=%s)", event.Type)
		}
	}
}

func (s *Service) sseClientCount() int {
	s.mu.RLock()
	defer s.mu.RUnlock()
	return len(s.sseClients)
}

// ─── Background goroutines ───────────────────────────────────────────────────

// staleChecker runs every 5 seconds and marks the last reading as stale
// if no new message has arrived within the configured timeout.
func (s *Service) staleChecker(ctx context.Context) {
	ticker := time.NewTicker(5 * time.Second)
	defer ticker.Stop()

	for {
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
			s.mu.Lock()
			if s.lastMsgAt != nil && s.lastReading != nil {
				timeout := time.Duration(s.tankConfig.StaleTimeoutSeconds) * time.Second
				if time.Since(*s.lastMsgAt) > timeout && !s.lastReading.IsStale {
					s.lastReading.IsStale = true
					r := s.lastReading // capture for broadcast (done outside lock below)
					s.mu.Unlock()

					log.Printf("[Service] Data is now stale — last message: %s", s.lastMsgAt.Format(time.RFC3339))
					s.BroadcastSSE(SSEEvent{
						Type:      "stale",
						Data:      r,
						Timestamp: time.Now().UTC(),
					})
					continue
				}
			}
			s.mu.Unlock()
		}
	}
}

func (s *Service) seedDemoWarmup() time.Time {
	nowInit := time.Now().UTC()
	s.mu.Lock()
	defer s.mu.Unlock()

	cfgInit := s.tankConfig
	const seedCount = 25
	s.demoHistory = make([]models.SensorReading, 0, 100)
	for i := seedCount - 1; i >= 0; i-- {
		ts := nowInit.Add(-time.Duration(i*2) * time.Second)
		elapsedSec := float64(seedCount-1-i) * 2.0
		rec := buildDemoReading(elapsedSec, ts, cfgInit)
		s.demoHistory = append([]models.SensorReading{rec}, s.demoHistory...)
	}
	latest := s.demoHistory[0]
	s.lastReading = &latest
	s.lastMsgAt = &nowInit
	return nowInit.Add(-time.Duration(seedCount-1) * 2 * time.Second)
}

// demoGenerator emits synthetic readings every 2 seconds after warm-up seeding.
func (s *Service) demoGenerator(ctx context.Context, start time.Time) {
	ticker := time.NewTicker(2 * time.Second)
	defer ticker.Stop()

	for {
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
			// Stop generating demo data once real sensor data arrives.
			s.mu.RLock()
			if s.realDataReceived {
				s.mu.RUnlock()
				log.Println("[Service] Real sensor data received — stopping demo generator")
				return
			}
			cfg := s.tankConfig
			s.mu.RUnlock()

			now := time.Now().UTC()
			elapsed := now.Sub(start).Seconds()
			rec := buildDemoReading(elapsed, now, cfg)

			s.mu.Lock()
			s.lastReading = &rec
			s.lastMsgAt = &now
			s.demoHistory = append([]models.SensorReading{rec}, s.demoHistory...)
			if len(s.demoHistory) > 100 {
				s.demoHistory = s.demoHistory[:100]
			}
			s.mu.Unlock()

			s.publishReadingAndForecast(&rec, now)
		}
	}
}

func buildDemoReading(elapsed float64, ts time.Time, cfg *models.TankConfig) models.SensorReading {
	norm := calculation.NormalizeTankConfig(cfg)
	// Upstream S1 (Hulu): oscillates between ~20 cm and ~92 cm over a 64 s hydrological surge cycle.
	waveAt := func(t float64) float64 {
		dist := 54.0 + 36.0*math.Sin(2*math.Pi*t/64.0)
		return calculation.CalculateWaterLevel(dist, norm.SensorHeightCm, norm.DepthCm)
	}

	distS1 := 54.0 + 36.0*math.Sin(2*math.Pi*elapsed/64.0)
	waterLevel, fillPct, volumeLiters, capacityLiters := calculation.CalculateAll(distS1, &norm)
	crestCm := norm.DepthCm * (norm.SpillwayCrestPct / 100.0)

	// Mid-channel Spillway S2 (lagged 4s behind S1 excess above spillway crest)
	lagS2 := math.Max(0, waveAt(elapsed-4.0)-crestCm)
	lvlS2 := calculation.ClampFloat(lagS2*1.15, 0, norm.DepthCm*0.45)
	distS2 := calculation.ClampFloat(norm.SensorHeightS2Cm-lvlS2, 2.0, norm.SensorHeightS2Cm)

	// Downstream Floodplain S3 (lagged 9s behind S1 excess, attenuated spread across flat zone)
	lagS3 := math.Max(0, waveAt(elapsed-9.0)-crestCm)
	lvlS3 := calculation.ClampFloat(lagS3*0.62, 0, norm.DepthCm*0.30)
	distS3 := calculation.ClampFloat(norm.SensorHeightS3Cm-lvlS3, 2.0, norm.SensorHeightS3Cm)

	spillActive := (waterLevel > crestCm) || (lvlS2 >= 2.0)
	calcStatus := calculation.DetermineCalculatedStatus(fillPct, &norm)
	if lvlS3 >= 5.0 {
		calcStatus = "DANGER"
	} else if lvlS2 >= 3.0 && calcStatus == "SAFE" {
		calcStatus = "WARNING"
	}

	return models.SensorReading{
		ID:               0,
		DeviceID:         "demo-3sensor-array",
		DistanceCm:       math.Round(distS1*10) / 10,
		DistanceS1Cm:     math.Round(distS1*10) / 10,
		DistanceS2Cm:     math.Round(distS2*10) / 10,
		DistanceS3Cm:     math.Round(distS3*10) / 10,
		WaterLevelCm:     math.Round(waterLevel*10) / 10,
		WaterLevelS1Cm:   math.Round(waterLevel*10) / 10,
		WaterLevelS2Cm:   math.Round(lvlS2*10) / 10,
		WaterLevelS3Cm:   math.Round(lvlS3*10) / 10,
		FillPercentage:   fillPct,
		VolumeLiters:     volumeLiters,
		CapacityLiters:   capacityLiters,
		DeviceStatus:     calcStatus,
		CalculatedStatus: calcStatus,
		SensorValid:      true,
		SensorValidS1:    true,
		SensorValidS2:    true,
		SensorValidS3:    true,
		SpilloverActive:  spillActive,
		IsStale:          false,
		UptimeSeconds:    int64(elapsed),
		Timestamp:        ts,
		ReceivedAt:       ts,
	}
}

// ─── Validation ───────────────────────────────────────────────────────────────

// validateConfig checks that the supplied TankConfig is physically sensible.
func validateConfig(cfg *models.TankConfig) error {
	switch {
	case cfg.LengthCm <= 0:
		return fmt.Errorf("lengthCm must be positive")
	case cfg.WidthCm <= 0:
		return fmt.Errorf("widthCm must be positive")
	case cfg.DepthCm <= 0:
		return fmt.Errorf("depthCm must be positive")
	case cfg.SensorHeightCm <= 0:
		return fmt.Errorf("sensorHeightCm must be positive")
	case cfg.WarnThresholdPct < 0 || cfg.WarnThresholdPct > 100:
		return fmt.Errorf("warnThresholdPercent must be 0–100")
	case cfg.DangerThresholdPct < 0 || cfg.DangerThresholdPct > 100:
		return fmt.Errorf("dangerThresholdPercent must be 0–100")
	case cfg.WarnThresholdPct >= cfg.DangerThresholdPct:
		return fmt.Errorf("warnThresholdPercent must be less than dangerThresholdPercent")
	case cfg.StaleTimeoutSeconds <= 0:
		return fmt.Errorf("staleTimeoutSeconds must be positive")
	}
	return nil
}

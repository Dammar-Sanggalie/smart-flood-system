// Package service contains the core business logic, state management, and SSE fan-out.
package service

import (
	"context"
	"encoding/json"
	"fmt"
	"log"
	"math"
	"net"
	"strings"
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
	ctx              context.Context
	tankConfig       *models.TankConfig
	lastReading      *models.SensorReading
	lastForecast     *models.ForecastResponse
	lastMsgAt        *time.Time
	mqttStatus       string
	sseClients       map[chan SSEEvent]struct{}
	db               *storage.DB
	appCfg           *config.Config
	realDataReceived bool // set true when any real (non-demo) reading arrives
	demoRunning      bool
	demoHistory      []models.SensorReading
	lstmModel        *ai.LSTMModel
	sitrepGen        *ai.SitrepGenerator
	mqttPublisher    func(topic string, payload []byte, retained bool) error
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
	s.mu.Lock()
	s.ctx = ctx
	s.mu.Unlock()

	go s.staleChecker(ctx)
	if s.appCfg.DemoMode {
		log.Println("[Service] Demo mode active — seeding warmup window & generating synthetic sensor data")
		s.StartDemoLoop()
	} else {
		// Load latest reading from SQLite if previously recorded
		if latest, err := s.db.GetLatestReading(); err == nil && latest != nil {
			s.mu.Lock()
			s.lastReading = latest
			t := latest.ReceivedAt
			s.lastMsgAt = &t
			s.mu.Unlock()
		}
	}
}

// StartDemoLoop initializes simulated 3-sensor history and launches demoGenerator if not already running.
func (s *Service) StartDemoLoop() {
	s.mu.Lock()
	if s.demoRunning {
		s.realDataReceived = false
		s.mu.Unlock()
		return
	}
	s.realDataReceived = false
	s.demoRunning = true
	ctx := s.ctx
	s.mu.Unlock()

	if ctx == nil {
		ctx = context.Background()
	}
	startOrigin := s.seedDemoWarmup()
	if latest := s.GetLatestReading(); latest != nil {
		s.publishReadingAndForecast(latest, time.Now().UTC())
	}
	s.BroadcastSSE(SSEEvent{
		Type:      "status",
		Data:      s.GetStatus(),
		Timestamp: time.Now().UTC(),
	})
	go s.demoGenerator(ctx, startOrigin)
}

// SetOperatingMode toggles between live hardware readiness and simulated demo playback.
func (s *Service) SetOperatingMode(mode string) error {
	switch strings.ToLower(strings.TrimSpace(mode)) {
	case "demo":
		s.StartDemoLoop()
		return nil
	case "live":
		s.mu.Lock()
		s.realDataReceived = true
		s.demoRunning = false
		s.mu.Unlock()
		s.BroadcastSSE(SSEEvent{
			Type:      "status",
			Data:      s.GetStatus(),
			Timestamp: time.Now().UTC(),
		})
		return nil
	default:
		return fmt.Errorf("mode must be 'demo' or 'live'")
	}
}

// ─── MQTT integration ────────────────────────────────────────────────────────

// ProcessMQTTMessage is the handler callback wired to the MQTT client.
func (s *Service) ProcessMQTTMessage(payload []byte) {
	if _, err := s.ProcessSensorPayload(payload); err != nil {
		log.Printf("[Service] Dropped MQTT payload: %v", err)
	}
}

// ProcessSensorPayload parses, validates, computes 3-sensor hydraulics + LSTM forecast,
// persists to SQLite, switches away from demo mode automatically, and broadcasts SSE.
func firstFloatPtr(ptrs ...*float64) *float64 {
	for _, p := range ptrs {
		if p != nil {
			return p
		}
	}
	return nil
}

func resolveActiveSensor(explicit *int, d1, d2, d3 float64, v1, v2, v3 bool) int {
	if explicit != nil && *explicit >= 1 && *explicit <= 3 {
		return *explicit
	}
	bestID := 1
	bestDist := 1e9
	if v1 && d1 < bestDist {
		bestID, bestDist = 1, d1
	}
	if v2 && d2 < bestDist {
		bestID, bestDist = 2, d2
	}
	if v3 && d3 < bestDist {
		bestID = 3
	}
	return bestID
}

func (s *Service) ProcessSensorPayload(payload []byte) (*models.SensorReading, error) {
	var p models.MQTTPayload
	if err := json.Unmarshal(payload, &p); err != nil {
		return nil, fmt.Errorf("invalid JSON payload: %w", err)
	}
	if strings.TrimSpace(p.DeviceID) == "" {
		p.DeviceID = "smartflood-esp32-01"
	}

	explicitInvalid := p.SensorValid != nil && !*p.SensorValid

	s.mu.RLock()
	normCfg := calculation.NormalizeTankConfig(s.tankConfig)
	s.mu.RUnlock()

	var distS1, distS2, distS3 float64
	var validS1, validS2, validS3 bool
	var waterLevel, lvlS2, lvlS3, fillPct, volumeLiters, capacityLiters float64

	// S1: supports distanceS1Cm (legacy/3-zone), sensor1Cm (sketch_oct16a), or single-sensor distanceCm.
	if p1 := firstFloatPtr(p.DistanceS1Cm, p.Sensor1Cm); p1 != nil {
		distS1 = *p1
		if calculation.IsValidDistance(*p1) && (p.SensorValidS1 == nil || *p.SensorValidS1) && !explicitInvalid {
			validS1 = true
		}
	} else {
		distS1 = p.DistanceCm
		if !explicitInvalid && calculation.IsValidDistance(p.DistanceCm) && (p.SensorValidS1 == nil || *p.SensorValidS1) {
			validS1 = true
		}
	}

	// S2: supports distanceS2Cm or sensor2Cm (sketch_oct16a).
	if p2 := firstFloatPtr(p.DistanceS2Cm, p.Sensor2Cm); p2 != nil && calculation.IsValidDistance(*p2) && (p.SensorValidS2 == nil || *p.SensorValidS2) && !explicitInvalid {
		distS2 = *p2
		lvlS2 = calculation.CalculateWaterLevel(distS2, normCfg.SensorHeightS2Cm, normCfg.DepthCm)
		validS2 = true
	} else {
		distS2 = normCfg.SensorHeightS2Cm
	}

	// S3: supports distanceS3Cm or sensor3Cm (sketch_oct16a).
	if p3 := firstFloatPtr(p.DistanceS3Cm, p.Sensor3Cm); p3 != nil && calculation.IsValidDistance(*p3) && (p.SensorValidS3 == nil || *p.SensorValidS3) && !explicitInvalid {
		distS3 = *p3
		lvlS3 = calculation.CalculateWaterLevel(distS3, normCfg.SensorHeightS3Cm, normCfg.DepthCm)
		validS3 = true
	} else {
		distS3 = normCfg.SensorHeightS3Cm
	}

	if !explicitInvalid && !validS1 && !validS2 && !validS3 && !calculation.IsValidDistance(p.DistanceCm) {
		return nil, fmt.Errorf("invalid distanceCm=%v from device=%q", distS1, p.DeviceID)
	}

	calcStatus := "INVALID"
	anyValid := !explicitInvalid && (validS1 || validS2 || validS3 || calculation.IsValidDistance(p.DistanceCm))
	if anyValid {
		tankDist := distS1
		if !validS1 {
			if validS2 {
				tankDist = distS2
			} else if validS3 {
				tankDist = distS3
			} else {
				tankDist = p.DistanceCm
			}
		}
		_, fpCalc, volCalc, capCalc := calculation.CalculateAll(tankDist, &normCfg)
		capacityLiters = capCalc
		if validS1 || calculation.IsValidDistance(p.DistanceCm) {
			fillPct = fpCalc
			volumeLiters = volCalc
		}

		peakFillPct := fillPct
		if validS2 {
			if pctS2 := calculation.CalculateFillPercentage(lvlS2, normCfg.DepthCm); pctS2 > peakFillPct {
				peakFillPct = pctS2
			}
		}
		if validS3 {
			if pctS3 := calculation.CalculateFillPercentage(lvlS3, normCfg.DepthCm); pctS3 > peakFillPct {
				peakFillPct = pctS3
			}
		}
		calcStatus = calculation.DetermineCalculatedStatus(peakFillPct, &normCfg)

		if validS3 && lvlS3 >= 5.0 {
			calcStatus = "DANGER"
		} else if validS2 && lvlS2 >= 3.0 && calcStatus == "SAFE" {
			calcStatus = "WARNING"
		}
	} else {
		capacityLiters = calculation.CalculateCapacityLiters(normCfg.LengthCm, normCfg.WidthCm, normCfg.DepthCm)
	}

	waterLevelS1 := 0.0
	if validS1 {
		waterLevelS1 = calculation.CalculateWaterLevel(distS1, normCfg.SensorHeightCm, normCfg.DepthCm)
		waterLevel = waterLevelS1
	} else if !explicitInvalid && (validS2 || validS3) {
		if validS2 && (!validS3 || distS2 <= distS3) {
			waterLevel = lvlS2
		} else {
			waterLevel = lvlS3
		}
	}

	crestCm := normCfg.DepthCm * (normCfg.SpillwayCrestPct / 100.0)
	spillActive := anyValid && ((waterLevelS1 > crestCm) || (validS2 && lvlS2 >= 2.0))

	now := time.Now().UTC()
	ts := now
	if p.Timestamp != "" {
		if t, err := time.Parse(time.RFC3339, p.Timestamp); err == nil {
			ts = t.UTC()
		}
	}

	activeSensor := resolveActiveSensor(p.ActiveSensor, distS1, distS2, distS3, validS1, validS2, validS3)
	outDist := p.DistanceCm
	if !calculation.IsValidDistance(outDist) {
		outDist = distS1
	}

	var uptimeSeconds int64
	if p.UptimeSeconds != nil {
		uptimeSeconds = *p.UptimeSeconds
	}

	r := &models.SensorReading{
		DeviceID:         p.DeviceID,
		ActiveSensor:     activeSensor,
		DistanceCm:       outDist,
		DistanceS1Cm:     distS1,
		DistanceS2Cm:     distS2,
		DistanceS3Cm:     distS3,
		WaterLevelCm:     waterLevel,
		WaterLevelS1Cm:   waterLevelS1,
		WaterLevelS2Cm:   lvlS2,
		WaterLevelS3Cm:   lvlS3,
		FillPercentage:   fillPct,
		VolumeLiters:     volumeLiters,
		CapacityLiters:   capacityLiters,
		DeviceStatus:     p.Status,
		CalculatedStatus: calcStatus,
		SensorValid:      anyValid,
		SensorValidS1:    validS1,
		SensorValidS2:    validS2,
		SensorValidS3:    validS3,
		SpilloverActive:  spillActive,
		IsStale:          false,
		UptimeSeconds:    uptimeSeconds,
		Timestamp:        ts,
		ReceivedAt:       now,
	}

	if err := s.db.SaveReading(r); err != nil {
		log.Printf("[Service] DB save error: %v", err)
	}

	s.mu.Lock()
	firstReal := !s.realDataReceived
	s.lastReading = r
	s.lastMsgAt = &now
	s.realDataReceived = true
	s.demoRunning = false
	s.mu.Unlock()

	if firstReal {
		s.BroadcastSSE(SSEEvent{
			Type:      "status",
			Data:      s.GetStatus(),
			Timestamp: now,
		})
	}
	s.publishReadingAndForecast(r, now)

	log.Printf("[Service] Reading processed: device=%q active=S%d valid=%v S1=%.1fcm S2=%.1fcm S3=%.1fcm status=%s",
		r.DeviceID, r.ActiveSensor, r.SensorValid, r.WaterLevelS1Cm, r.WaterLevelS2Cm, r.WaterLevelS3Cm, r.CalculatedStatus)
	return r, nil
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
		s1Dist := r.DistanceS1Cm
		if !calculation.IsValidDistance(s1Dist) {
			s1Dist = r.DistanceCm
		}
		wl, fillPct, vol, cap := calculation.CalculateAll(s1Dist, &norm)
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
		peakFillPct := fillPct
		if r.SensorValidS2 {
			if pctS2 := calculation.CalculateFillPercentage(r.WaterLevelS2Cm, norm.DepthCm); pctS2 > peakFillPct {
				peakFillPct = pctS2
			}
		}
		if r.SensorValidS3 {
			if pctS3 := calculation.CalculateFillPercentage(r.WaterLevelS3Cm, norm.DepthCm); pctS3 > peakFillPct {
				peakFillPct = pctS3
			}
		}
		crestCm := norm.DepthCm * (norm.SpillwayCrestPct / 100.0)
		r.SpilloverActive = (wl > crestCm) || (r.SensorValidS2 && r.WaterLevelS2Cm >= 2.0)
		r.CalculatedStatus = calculation.DetermineCalculatedStatus(peakFillPct, &norm)
		if r.SensorValidS3 && r.WaterLevelS3Cm >= 5.0 {
			r.CalculatedStatus = "DANGER"
		} else if r.SensorValidS2 && r.WaterLevelS2Cm >= 3.0 && r.CalculatedStatus == "SAFE" {
			r.CalculatedStatus = "WARNING"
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

	// Broadcast updated distance thresholds to MQTT so ESP32 physical actuators update instantly
	s.broadcastConfigToMQTT(&norm)

	return nil
}

// SetMQTTPublisher sets the callback used to publish messages to the MQTT broker.
func (s *Service) SetMQTTPublisher(pub func(topic string, payload []byte, retained bool) error) {
	s.mu.Lock()
	s.mqttPublisher = pub
	cfg := s.tankConfig
	s.mu.Unlock()

	if cfg != nil {
		s.broadcastConfigToMQTT(cfg)
	}
}

func (s *Service) broadcastConfigToMQTT(cfg *models.TankConfig) {
	s.mu.RLock()
	pub := s.mqttPublisher
	s.mu.RUnlock()
	if pub == nil || cfg == nil {
		return
	}

	dangerDist := cfg.SensorHeightCm - (cfg.DepthCm * cfg.DangerThresholdPct / 100.0)
	warnDist := cfg.SensorHeightCm - (cfg.DepthCm * cfg.WarnThresholdPct / 100.0)

	payload, err := json.Marshal(map[string]interface{}{
		"dangerDistanceCm":   math.Round(dangerDist*10) / 10,
		"warnDistanceCm":     math.Round(warnDist*10) / 10,
		"dangerThresholdPct": cfg.DangerThresholdPct,
		"warnThresholdPct":   cfg.WarnThresholdPct,
		"timestamp":          time.Now().UTC().Format(time.RFC3339),
	})
	if err != nil {
		return
	}

	topic := "ti2024i/kelompok3/smartflood/config"
	go func() {
		if err := pub(topic, payload, true); err != nil {
			log.Printf("[Service] Failed to publish config to MQTT (%s): %v", topic, err)
		} else {
			log.Printf("[Service] Published updated config to MQTT (%s): danger=%.1f cm, warn=%.1f cm", topic, dangerDist, warnDist)
		}
	}()
}

// GetStatus assembles the full status payload for the /api/status endpoint.
func (s *Service) GetStatus() models.StatusResponse {
	s.mu.RLock()
	defer s.mu.RUnlock()

	mode := "live"
	if !s.realDataReceived && (s.appCfg.DemoMode || s.demoRunning) {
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

// GetNetworkInfo returns backend LAN IPv4 addresses and copy-paste ESP32 setup endpoints.
func (s *Service) GetNetworkInfo() models.NetworkInfoResponse {
	s.mu.RLock()
	mqttStatus := s.mqttStatus
	realData := s.realDataReceived
	demo := s.appCfg.DemoMode || s.demoRunning
	port := s.appCfg.Port
	broker := s.appCfg.MQTTBrokerURL
	topic := s.appCfg.MQTTTopic
	s.mu.RUnlock()

	ips := discoverLANIPv4()
	recommended := fmt.Sprintf("http://localhost:%s/api/readings", port)
	if len(ips) > 0 {
		recommended = fmt.Sprintf("http://%s:%s/api/readings", ips[0], port)
	}

	mode := "live"
	if !realData && demo {
		mode = "demo"
	}

	return models.NetworkInfoResponse{
		Port:                    port,
		LANIPs:                  ips,
		RecommendedHTTPEndpoint: recommended,
		MQTTBrokerURL:           broker,
		MQTTTopic:               topic,
		MQTTStatus:              mqttStatus,
		Mode:                    mode,
		RealDataReceived:        realData,
		DemoCapable:             true,
	}
}

func discoverLANIPv4() []string {
	var privateIPs, otherIPs []string
	addrs, err := net.InterfaceAddrs()
	if err != nil {
		return nil
	}
	for _, a := range addrs {
		ipNet, ok := a.(*net.IPNet)
		if !ok || ipNet.IP.IsLoopback() {
			continue
		}
		v4 := ipNet.IP.To4()
		if v4 == nil {
			continue
		}
		s := v4.String()
		if strings.HasPrefix(s, "192.168.") || strings.HasPrefix(s, "10.") || strings.HasPrefix(s, "172.") {
			privateIPs = append(privateIPs, s)
		} else {
			otherIPs = append(otherIPs, s)
		}
	}
	return append(privateIPs, otherIPs...)
}

// GetHistory returns readings newest-first, using demo ring buffer while in active demo mode.
func (s *Service) GetHistory(limit, offset int) ([]models.SensorReading, error) {
	s.mu.RLock()
	useDemo := !s.realDataReceived && s.demoRunning && len(s.demoHistory) > 0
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
	defer func() {
		s.mu.Lock()
		s.demoRunning = false
		s.mu.Unlock()
	}()

	for {
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
			// Stop generating demo data once real sensor data arrives or live mode requested.
			s.mu.RLock()
			if s.realDataReceived || !s.demoRunning {
				s.mu.RUnlock()
				log.Println("[Service] Demo generator stopped (switched to live hardware mode)")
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
		ActiveSensor:     resolveActiveSensor(nil, distS1, distS2, distS3, true, true, true),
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

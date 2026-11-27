// Package models defines all shared data structures for the Smart Flood Detection System.
package models

import "time"

// MQTTPayload represents the raw JSON payload received from the ESP32 sensor device.
// Supports both sketch_oct16a schema (sensor1Cm..sensor3Cm, activeSensor) and distanceS1Cm..distanceS3Cm.
type MQTTPayload struct {
	DeviceID      string   `json:"deviceId"`
	ActiveSensor  *int     `json:"activeSensor,omitempty"`
	DistanceCm    float64  `json:"distanceCm"`
	Sensor1Cm     *float64 `json:"sensor1Cm,omitempty"`
	Sensor2Cm     *float64 `json:"sensor2Cm,omitempty"`
	Sensor3Cm     *float64 `json:"sensor3Cm,omitempty"`
	DistanceS1Cm  *float64 `json:"distanceS1Cm,omitempty"`
	DistanceS2Cm  *float64 `json:"distanceS2Cm,omitempty"`
	DistanceS3Cm  *float64 `json:"distanceS3Cm,omitempty"`
	Status        string   `json:"status,omitempty"`
	SensorValid   *bool    `json:"sensorValid,omitempty"`
	SensorValidS1 *bool    `json:"sensorValidS1,omitempty"`
	SensorValidS2 *bool    `json:"sensorValidS2,omitempty"`
	SensorValidS3 *bool    `json:"sensorValidS3,omitempty"`
	WifiConnected *bool    `json:"wifiConnected,omitempty"`
	UptimeSeconds *int64   `json:"uptimeSeconds,omitempty"`
	Timestamp     string   `json:"timestamp,omitempty"`
}

// SensorReading is the fully-processed 3-sensor reading after validation and water math.
type SensorReading struct {
	ID               int64     `json:"id"`
	DeviceID         string    `json:"deviceId"`
	ActiveSensor     int       `json:"activeSensor"`
	DistanceCm       float64   `json:"distanceCm"`
	DistanceS1Cm     float64   `json:"distanceS1Cm"`
	DistanceS2Cm     float64   `json:"distanceS2Cm"`
	DistanceS3Cm     float64   `json:"distanceS3Cm"`
	WaterLevelCm     float64   `json:"waterLevelCm"`
	WaterLevelS1Cm   float64   `json:"waterLevelS1Cm"`
	WaterLevelS2Cm   float64   `json:"waterLevelS2Cm"`
	WaterLevelS3Cm   float64   `json:"waterLevelS3Cm"`
	FillPercentage   float64   `json:"fillPercentage"`
	VolumeLiters     float64   `json:"volumeLiters"`
	CapacityLiters   float64   `json:"capacityLiters"`
	DeviceStatus     string    `json:"deviceStatus"`
	CalculatedStatus string    `json:"calculatedStatus"`
	SensorValid      bool      `json:"sensorValid"`
	SensorValidS1    bool      `json:"sensorValidS1"`
	SensorValidS2    bool      `json:"sensorValidS2"`
	SensorValidS3    bool      `json:"sensorValidS3"`
	SpilloverActive  bool      `json:"spilloverActive"`
	IsStale          bool      `json:"isStale"`
	UptimeSeconds    int64     `json:"uptimeSeconds"`
	Timestamp        time.Time `json:"timestamp"`
	ReceivedAt       time.Time `json:"receivedAt"`
}

// TankConfig holds physical geometry, alert thresholds, and 3-zone spatial floodplain parameters.
type TankConfig struct {
	LengthCm            float64 `json:"lengthCm"`
	WidthCm             float64 `json:"widthCm"`
	DepthCm             float64 `json:"depthCm"`
	SensorHeightCm      float64 `json:"sensorHeightCm"`
	SensorHeightS2Cm    float64 `json:"sensorHeightS2Cm,omitempty"`
	SensorHeightS3Cm    float64 `json:"sensorHeightS3Cm,omitempty"`
	DistanceS1ToS2Cm    float64 `json:"distanceS1ToS2Cm,omitempty"`
	DistanceS2ToS3Cm    float64 `json:"distanceS2ToS3Cm,omitempty"`
	SpillwayCrestPct    float64 `json:"spillwayCrestPercent,omitempty"`
	FloodplainWidthCm   float64 `json:"floodplainWidthCm,omitempty"`
	ChannelSlope        float64 `json:"channelSlope,omitempty"`
	ManningN            float64 `json:"manningN,omitempty"`
	WarnThresholdPct    float64 `json:"warnThresholdPercent"`
	DangerThresholdPct  float64 `json:"dangerThresholdPercent"`
	StaleTimeoutSeconds int     `json:"staleTimeoutSeconds"`
}

// APIResponse is the standard JSON envelope for all REST API responses.
type APIResponse struct {
	Success bool        `json:"success"`
	Data    interface{} `json:"data,omitempty"`
	Error   string      `json:"error,omitempty"`
}

// StatusResponse is the payload for GET /api/status.
type StatusResponse struct {
	BackendStatus string         `json:"backendStatus"`
	MQTTStatus    string         `json:"mqttStatus"`
	LastReading   *SensorReading `json:"lastReading"`
	LastMessageAt *time.Time     `json:"lastMessageAt"`
	Mode          string         `json:"mode"`
}

// NetworkInfoResponse exposes backend LAN IPv4 addresses and ESP32 endpoints for effortless hardware setup.
type NetworkInfoResponse struct {
	Port                    string   `json:"port"`
	LANIPs                  []string `json:"lanIps"`
	RecommendedHTTPEndpoint string   `json:"recommendedHttpEndpoint"`
	MQTTBrokerURL           string   `json:"mqttBrokerUrl"`
	MQTTTopic               string   `json:"mqttTopic"`
	MQTTStatus              string   `json:"mqttStatus"`
	Mode                    string   `json:"mode"`
	RealDataReceived        bool     `json:"realDataReceived"`
	DemoCapable             bool     `json:"demoCapable"`
}

// SSEEvent is the envelope for all Server-Sent Events pushed to frontend clients.
type SSEEvent struct {
	Type      string      `json:"type"`
	Data      interface{} `json:"data"`
	Timestamp time.Time   `json:"timestamp"`
}

// ForecastPoint represents one predicted step into the future from the LSTM + spatial model.
type ForecastPoint struct {
	Step              int     `json:"step"`
	OffsetSeconds     int     `json:"offsetSeconds"`
	TimeLabel         string  `json:"timeLabel"`
	PredictedLevelCm  float64 `json:"predictedLevelCm"`
	Lower95Cm         float64 `json:"lower95Cm"`
	Upper95Cm         float64 `json:"upper95Cm"`
	PredictedS2Cm     float64 `json:"predictedS2Cm"`
	PredictedS3Cm     float64 `json:"predictedS3Cm"`
	PredictedRunoutCm float64 `json:"predictedRunoutCm"`
}

// SpatialForecast contains physics-informed predictions for flat overland flood speed and runout extent.
type SpatialForecast struct {
	CrestHeightCm              float64 `json:"crestHeightCm"`
	CurrentExcessHeadCm        float64 `json:"currentExcessHeadCm"`
	PredictedPeakHeadCm        float64 `json:"predictedPeakHeadCm"`
	WaveVelocityCmPerSec       float64 `json:"waveVelocityCmPerSec"`
	WaveVelocityMPerSec        float64 `json:"waveVelocityMPerSec"`
	ObservedCelerityCmPerSec   float64 `json:"observedCelerityCmPerSec"`
	CelerityCorrelation        float64 `json:"celerityCorrelation"`
	EstimatedRunoutCm          float64 `json:"estimatedRunoutCm"`
	EstimatedRunoutMeters      float64 `json:"estimatedRunoutMeters"`
	MaxHorizonRunoutCm         float64 `json:"maxHorizonRunoutCm"`
	TotalReachCm               float64 `json:"totalReachCm"`
	SpilloverFlowLitersPerSec  float64 `json:"spilloverFlowLitersPerSec"`
	SheetDepthCm               float64 `json:"sheetDepthCm"`
	SpilloverActive            bool    `json:"spilloverActive"`
	SpilloverWillOccur         bool    `json:"spilloverWillOccur"`
	SpilloverETASeconds        float64 `json:"spilloverEtaSeconds"`
	SpilloverETALabel          string  `json:"spilloverEtaLabel"`
	ETAS1ToS2Seconds           float64 `json:"etaS1ToS2Seconds"`
	ETAS2ToS3Seconds           float64 `json:"etaS2ToS3Seconds"`
	ETAS2Label                 string  `json:"etaS2Label"`
	ETAS3Label                 string  `json:"etaS3Label"`
	ZoneReachStatus            string  `json:"zoneReachStatus"`
	CurrentS2LevelCm           float64 `json:"currentS2LevelCm"`
	CurrentS3LevelCm           float64 `json:"currentS3LevelCm"`
}

// ForecastResponse holds the complete LSTM time-series prediction, rate of rise, ETTF, and 3-sensor spatial runout.
type ForecastResponse struct {
	CurrentLevelCm     float64          `json:"currentLevelCm"`
	RateOfRiseCmPerMin float64          `json:"rateOfRiseCmPerMin"`
	DangerThresholdCm  float64          `json:"dangerThresholdCm"`
	ETTFSeconds        float64          `json:"ettfSeconds"`
	ETTFLabel          string           `json:"ettfLabel"`
	WillFlood          bool             `json:"willFlood"`
	Horizon8StepCm     float64          `json:"horizon8StepCm"`
	Horizon15StepCm    float64          `json:"horizon15StepCm"`
	Horizon30StepCm    float64          `json:"horizon30StepCm"`
	TrendDirection     string           `json:"trendDirection"`
	SampleCountUsed    int              `json:"sampleCountUsed"`
	ModelArchitecture  string           `json:"modelArchitecture"`
	TestRMSE           float64          `json:"testRmse"`
	TestMAE            float64          `json:"testMae"`
	TestR2             float64          `json:"testR2"`
	InferenceTimeMs    float64          `json:"inferenceTimeMs"`
	GeneratedAt        time.Time        `json:"generatedAt"`
	Points             []ForecastPoint  `json:"points"`
	Spatial            *SpatialForecast `json:"spatial,omitempty"`
}

// SitrepRequest represents an optional request body for POST /api/sitrep.
type SitrepRequest struct {
	OperatorNote string `json:"operatorNote,omitempty"`
}

// SitrepResponse holds the Indonesian BNPB/BPBD situational report.
type SitrepResponse struct {
	Title              string    `json:"title"`
	AlertLevel         string    `json:"alertLevel"`
	Summary            string    `json:"summary"`
	PredictiveAnalysis string    `json:"predictiveAnalysis"`
	SOPActions         []string  `json:"sopActions"`
	WhatsAppBroadcast  string    `json:"whatsappBroadcast"`
	FullMarkdown       string    `json:"fullMarkdown"`
	EngineMode         string    `json:"engineMode"`
	ModelName          string    `json:"modelName"`
	GenerationTimeMs   float64   `json:"generationTimeMs"`
	GeneratedAt        time.Time `json:"generatedAt"`
}

// ChatRequest holds an operator natural-language query.
type ChatRequest struct {
	Question string `json:"question"`
}

// ChatResponse returns an operator assistant reply grounded in live telemetry.
type ChatResponse struct {
	Answer           string    `json:"answer"`
	EngineMode       string    `json:"engineMode"`
	GenerationTimeMs float64   `json:"generationTimeMs"`
	GeneratedAt      time.Time `json:"generatedAt"`
}

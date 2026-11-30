// ──────────────────────────────────────────────────
// types/index.ts — All shared TypeScript types
// ──────────────────────────────────────────────────

export type WaterStatus = 'SAFE' | 'WARNING' | 'DANGER' | 'INVALID' | 'UNKNOWN';

export type MQTTConnectionStatus =
  | 'connected'
  | 'disconnected'
  | 'reconnecting'
  | 'error'
  | 'demo';

export type AppMode = 'live' | 'demo';

export type SSEEventType =
  | 'reading'
  | 'status'
  | 'connection'
  | 'stale'
  | 'forecast'
  | 'error';

// ── AI Forecast (LSTM) & Spatial Flood Runout ───────
export interface ForecastPoint {
  step: number;
  offsetSeconds: number;
  timeLabel: string;
  predictedLevelCm: number;
  lower95Cm: number;
  upper95Cm: number;
  predictedS2Cm?: number;
  predictedS3Cm?: number;
  predictedRunoutCm?: number;
}

export interface SpatialForecast {
  crestHeightCm: number;
  currentExcessHeadCm: number;
  predictedPeakHeadCm: number;
  waveVelocityCmPerSec: number;
  waveVelocityMPerSec: number;
  observedCelerityCmPerSec: number;
  celerityCorrelation: number;
  estimatedRunoutCm: number;
  estimatedRunoutMeters: number;
  maxHorizonRunoutCm: number;
  totalReachCm: number;
  spilloverFlowLitersPerSec: number;
  sheetDepthCm: number;
  spilloverActive: boolean;
  spilloverWillOccur: boolean;
  spilloverEtaSeconds: number;
  spilloverEtaLabel: string;
  etaS1ToS2Seconds: number;
  etaS2ToS3Seconds: number;
  etaS2Label: string;
  etaS3Label: string;
  zoneReachStatus: string;
  currentS2LevelCm: number;
  currentS3LevelCm: number;
  ettfDesaASeconds?: number;
  ettfDesaALabel?: string;
  ettfDesaBSeconds?: number;
  ettfDesaBLabel?: string;
  ettfDesaCSeconds?: number;
  ettfDesaCLabel?: string;
  timeToVillageASeconds?: number;
  timeToVillageALabel?: string;
  timeToVillageBSeconds?: number;
  timeToVillageBLabel?: string;
  timeToVillageCSeconds?: number;
  timeToVillageCLabel?: string;
  travelTimeAToBSeconds?: number;
  travelTimeBToCSeconds?: number;
  dangerThresholdDistCm?: number;
  warnThresholdDistCm?: number;
  riverToVillageDistCm?: number;
  distanceBetweenSensorsKm?: number;
}

export interface ForecastResponse {
  currentLevelCm: number;
  rateOfRiseCmPerMin: number;
  dangerThresholdCm: number;
  ettfSeconds: number;
  ettfLabel: string;
  willFlood: boolean;
  horizon8StepCm: number;
  horizon15StepCm: number;
  horizon30StepCm: number;
  trendDirection: 'RISING' | 'FALLING' | 'STABLE';
  sampleCountUsed: number;
  modelArchitecture: string;
  testRmse: number;
  testMae: number;
  testR2: number;
  inferenceTimeMs: number;
  generatedAt: string;
  points: ForecastPoint[];
  spatial?: SpatialForecast;
}

export interface SitrepResponse {
  title: string;
  alertLevel: string;
  threatLevel?: string;
  summary: string;
  predictiveAnalysis: string;
  sopActions: string[];
  whatsappBroadcast: string;
  fullMarkdown: string;
  reportText?: string;
  engineMode: 'llm-api' | 'rule-grounded-nlp';
  modelName: string;
  generationTimeMs: number;
  generatedAt: string;
}

export interface ChatResponse {
  answer: string;
  engineMode: 'llm-api' | 'rule-grounded-nlp';
  generationTimeMs: number;
  generatedAt: string;
}

export type LogSeverity = 'info' | 'warning' | 'error' | 'success';

// ── Sensor Reading (Multi-Zone 3-Sensor Array) ──────
export interface SensorReading {
  id: number;
  deviceId: string;
  activeSensor?: number;
  distanceCm: number;
  distanceS1Cm: number;
  distanceS2Cm: number;
  distanceS3Cm: number;
  waterLevelCm: number;
  waterLevelS1Cm: number;
  waterLevelS2Cm: number;
  waterLevelS3Cm: number;
  fillPercentage: number;
  volumeLiters: number;
  capacityLiters: number;
  deviceStatus: string;
  calculatedStatus: WaterStatus;
  sensorValid: boolean;
  sensorValidS1: boolean;
  sensorValidS2: boolean;
  sensorValidS3: boolean;
  spilloverActive: boolean;
  isStale: boolean;
  uptimeSeconds: number;
  timestamp: string;
  receivedAt: string;
}

// ── Tank & Spatial Hydraulic Configuration ──────────
export interface TankConfig {
  lengthCm: number;
  widthCm: number;
  depthCm: number;
  sensorHeightCm: number;
  sensorHeightS2Cm?: number;
  sensorHeightS3Cm?: number;
  distanceS1ToS2Cm?: number;
  distanceS2ToS3Cm?: number;
  spillwayCrestPercent?: number;
  floodplainWidthCm?: number;
  channelSlope?: number;
  manningN?: number;
  warnThresholdPercent: number;
  dangerThresholdPercent: number;
  dangerThresholdDistCm?: number;
  warnThresholdDistCm?: number;
  riverToVillageDistCm?: number;
  distanceBetweenSensorsKm?: number;
  staleTimeoutSeconds: number;
}

// ── Backend Status & Hardware Network Responses ────
export interface StatusResponse {
  backendStatus: string;
  mqttStatus: MQTTConnectionStatus;
  lastReading: SensorReading | null;
  lastMessageAt: string | null;
  mode: AppMode;
}

export interface NetworkInfoResponse {
  port: string;
  lanIps: string[];
  recommendedHttpEndpoint: string;
  mqttBrokerUrl: string;
  mqttTopic: string;
  mqttStatus: MQTTConnectionStatus;
  mode: AppMode;
  realDataReceived: boolean;
  demoCapable: boolean;
}

// ── SSE Event ─────────────────────────────────────
export interface SSEEvent {
  type: SSEEventType;
  data: unknown;
  timestamp: string;
}

// ── Activity Log ──────────────────────────────────
export interface ActivityLogEntry {
  id: string;
  timestamp: string;
  type: SSEEventType | 'system';
  message: string;
  severity: LogSeverity;
}

// ── History ───────────────────────────────────────
export interface HistoryEntry {
  timestamp: string;
  distanceCm: number;
  waterLevelCm: number;
  fillPercentage: number;
  volumeLiters: number;
  sensorValid: boolean;
}

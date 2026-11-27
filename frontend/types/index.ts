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

// ── AI Forecast (LSTM) & GenAI Sitrep ──────────────
export interface ForecastPoint {
  step: number;
  offsetSeconds: number;
  timeLabel: string;
  predictedLevelCm: number;
  lower95Cm: number;
  upper95Cm: number;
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
}

export interface SitrepResponse {
  title: string;
  alertLevel: string;
  summary: string;
  predictiveAnalysis: string;
  sopActions: string[];
  whatsappBroadcast: string;
  fullMarkdown: string;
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

// ── Sensor Reading ─────────────────────────────────
export interface SensorReading {
  id: number;
  deviceId: string;
  distanceCm: number;
  waterLevelCm: number;
  fillPercentage: number;
  volumeLiters: number;
  capacityLiters: number;
  deviceStatus: string;       // Status string from ESP32 firmware
  calculatedStatus: WaterStatus; // Status derived by backend/dashboard
  sensorValid: boolean;
  isStale: boolean;
  uptimeSeconds: number;
  timestamp: string;           // ISO 8601 – when sensor measured
  receivedAt: string;          // ISO 8601 – when backend received
}

// ── Tank Configuration ─────────────────────────────
export interface TankConfig {
  lengthCm: number;
  widthCm: number;
  depthCm: number;
  sensorHeightCm: number;
  warnThresholdPercent: number;
  dangerThresholdPercent: number;
  staleTimeoutSeconds: number;
}

// ── Backend Status Response ────────────────────────
export interface StatusResponse {
  backendStatus: string;
  mqttStatus: MQTTConnectionStatus;
  lastReading: SensorReading | null;
  lastMessageAt: string | null;
  mode: AppMode;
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

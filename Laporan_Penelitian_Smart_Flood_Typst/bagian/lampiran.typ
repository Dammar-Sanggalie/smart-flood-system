#heading(numbering: none)[Lampiran]

#show raw: set text(size: 7.8pt)
#show raw.where(block: true): it => block(
  width: 100%,
  stroke: 0.5pt + black,
  inset: 6pt,
  fill: luma(252),
  breakable: true,
  it,
)

#heading(level: 2, numbering: none)[Lampiran A: Algoritma Inti Firmware ESP32 (esp32/smart_flood_esp32.ino)]

```cpp
// 1. Pembacaan Ultrasonik Time-of-Flight & Penanganan Zona Buta (<= 2 cm)
bool readWaterLevel() {
  digitalWrite(TRIG_PIN, LOW);  delayMicroseconds(3);
  digitalWrite(TRIG_PIN, HIGH); delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);
  unsigned long duration = pulseIn(ECHO_PIN, HIGH, 30000UL);
  if (duration == 0) return false;
  float measuredDistance = duration / 58.0;
  if (measuredDistance > 400.0) return false;
  distanceCm = measuredDistance;
  if (measuredDistance <= 2.0) { waterLevelCm = TINGGI_REFERENSI_CM; return true; }
  waterLevelCm = TINGGI_REFERENSI_CM - measuredDistance;
  if (waterLevelCm < 0) waterLevelCm = 0;
  if (waterLevelCm > TINGGI_REFERENSI_CM) waterLevelCm = TINGGI_REFERENSI_CM;
  return true;
}

// 2. Penjadwalan Multi-Interval Non-Blocking Berbasis millis()
void loop() {
  unsigned long now = millis();
  if (now - lastSensorRead >= SENSOR_INTERVAL) {          // 500 ms (2 Hz)
    lastSensorRead = now;
    sensorValid = readWaterLevel();
    currentStatus = sensorValid ? determineStatus(waterLevelCm) : SENSOR_ERROR_STATE;
  }
  if (now - lastLEDUpdate >= LED_ANIMATION_INTERVAL) {    // 100 ms (Running LED)
    lastLEDUpdate = now; updateActuators();
  }
  if (now - lastLCDUpdate >= LCD_ANIMATION_INTERVAL) {    // 150 ms (Strobo LCD)
    lastLCDUpdate = now; updateLCD();
  }
  if (now - lastPublish >= PUBLISH_INTERVAL) {            // 2000 ms (HTTP POST)
    lastPublish = now; sendToBackend();
  }
}
```

#heading(level: 2, numbering: none)[Lampiran B: Implementasi Inferensi LSTM In-Process pada Backend Go (backend/internal/ai/lstm.go)]

```go
func (m *LSTMModel) forwardNorm(seq []float64) []float64 {
	H, K, w := m.payload.HiddenDim, m.payload.Horizon, m.payload.Weights
	h, c := make([]float64, H), make([]float64, H)
	hNext, cNext := make([]float64, H), make([]float64, H)
	for _, x := range seq {
		for j := 0; j < H; j++ {
			sumF := x*w.Wf[0][j] + w.Bf[j]
			sumI := x*w.Wi[0][j] + w.Bi[j]
			sumC := x*w.Wc[0][j] + w.Bc[j]
			sumO := x*w.Wo[0][j] + w.Bo[j]
			for i := 0; i < H; i++ {
				hi := h[i]
				sumF += hi * w.Uf[i][j]; sumI += hi * w.Ui[i][j]
				sumC += hi * w.Uc[i][j]; sumO += hi * w.Uo[i][j]
			}
			fT, iT := sigmoid(sumF), sigmoid(sumI)
			cVal := fT*c[j] + iT*math.Tanh(sumC)
			cNext[j] = cVal
			hNext[j] = sigmoid(sumO) * math.Tanh(cVal)
		}
		copy(c, cNext); copy(h, hNext)
	}
	out := make([]float64, K)
	for k := 0; k < K; k++ {
		s := w.By[k]
		for i := 0; i < H; i++ { s += h[i] * w.Wy[i][k] }
		out[k] = s
	}
	return out
}
```

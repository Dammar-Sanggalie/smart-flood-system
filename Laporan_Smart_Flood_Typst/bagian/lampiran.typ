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

#heading(level: 2, numbering: none)[Lampiran A: Pembacaan TDMA Anti-Stuck & Multi-Wadah (esp32/smart_flood_esp32.ino & mqtt.ino)]

```cpp
// Pemetaan Pin Array 3-Sensor: S1 (Hulu/A), S2 (Pelimpah/B), S3 (Dataran Hilir/C)
const int TRIG_1 = 5;  const int ECHO_1 = 18;
const int TRIG_2 = 19; const int ECHO_2 = 23;
const int TRIG_3 = 16; const int ECHO_3 = 17;

// Baca 1 saluran HC-SR04 dengan pemulihan pin ECHO yang macet HIGH & clamp zona buta
float readSingleUltrasonic(int trigPin, int echoPin) {
  if (digitalRead(echoPin) == HIGH) {
    pinMode(echoPin, OUTPUT);
    digitalWrite(echoPin, LOW);
    delayMicroseconds(10);
    pinMode(echoPin, INPUT);
  }
  digitalWrite(trigPin, LOW);  delayMicroseconds(3);
  digitalWrite(trigPin, HIGH); delayMicroseconds(10);
  digitalWrite(trigPin, LOW);

  unsigned long duration = pulseIn(echoPin, HIGH, 30000UL);
  if (duration == 0) return -1.0;
  float d = duration / 58.0;
  if (d > 400.0) return -1.0;
  if (d < 2.0) d = 2.0; // Clamp zona buta (< 2 cm tetap puncak penuh)
  return d;
}

// Evaluasi Status 3-Wadah Independen & LED Merah Mandiri (smart_flood_esp32_mqtt.ino)
void updateActuators() {
  digitalWrite(LED_MERAH_1, (statusA == DANGER_STATE) ? HIGH : LOW);
  digitalWrite(LED_MERAH_2, (statusB == DANGER_STATE) ? HIGH : LOW);
  digitalWrite(LED_MERAH_3, (statusC == DANGER_STATE) ? HIGH : LOW);
  if (statusA == DANGER_STATE || statusB == DANGER_STATE || statusC == DANGER_STATE) {
    tone(BUZZER_PIN, 1000);
  } else {
    noTone(BUZZER_PIN);
  }
  digitalWrite(LED_KUNING, (globalStatus == WARNING_STATE) ? HIGH : LOW);
  digitalWrite(LED_HIJAU,  (globalStatus == SAFE_STATE)    ? HIGH : LOW);
}
```

#heading(level: 2, numbering: none)[Lampiran B: Dual-Schema Payload & Kalkulasi Manning (backend/internal/)]

```go
// Dual-schema resolution di backend/internal/service/service.go
// Mendukung baik sensor1Cm..sensor3Cm + activeSensor maupun distanceS1Cm..distanceS3Cm
func firstFloatPtr(ptrs ...*float64) *float64 {
	for _, p := range ptrs {
		if p != nil { return p }
	}
	return nil
}

// Perhitungan Pelimpah Ambang Lebar & Kecepatan Aliran Datar Manning (calculation/hydraulic.go)
func BroadCrestedWeirUnitDischarge(excessHeadCm float64) float64 {
	if excessHeadCm <= 0 || math.IsNaN(excessHeadCm) || math.IsInf(excessHeadCm, 0) {
		return 0
	}
	return 1.705 * math.Pow(excessHeadCm/100.0, 1.5)
}

func ManningSheetVelocity(unitQM2PerSec, manningN, slope float64) (velocityMPerSec, sheetDepthM float64) {
	if unitQM2PerSec <= 0 || manningN <= 0 || slope <= 0 { return 0, 0 }
	sqrtS := math.Sqrt(slope)
	y := math.Pow((unitQM2PerSec*manningN)/sqrtS, 0.6)
	v := (1.0 / manningN) * math.Pow(y, 2.0/3.0) * sqrtS
	return v, y
}
```

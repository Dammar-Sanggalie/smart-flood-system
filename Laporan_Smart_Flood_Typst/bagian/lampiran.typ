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

#heading(level: 2, numbering: none)[Lampiran A: Pembacaan 3-Sensor TDMA & Evaluasi Multi-Zona (esp32/smart_flood_esp32.ino)]

```cpp
// Pin Array 3-Sensor: S1 (Hulu), S2 (Pelimpah), S3 (Dataran Hilir)
const int TRIG_PINS[3] = {5, 19, 16};
const int ECHO_PINS[3] = {18, 23, 17};
const unsigned long TDMA_SENSOR_INTERVAL = 120; // 1 sensor per 120ms = bebas crosstalk

bool readSensorChannel(int ch) {
  digitalWrite(TRIG_PINS[ch], LOW);  delayMicroseconds(3);
  digitalWrite(TRIG_PINS[ch], HIGH); delayMicroseconds(10);
  digitalWrite(TRIG_PINS[ch], LOW);
  unsigned long duration = pulseIn(ECHO_PINS[ch], HIGH, 25000UL);
  if (duration == 0) return false;
  float dist = duration / 58.0;
  if (dist > 400.0) return false;
  distanceCm[ch] = dist;
  waterLevelCm[ch] = (dist <= 2.0) ? TINGGI_REFERENSI_CM[ch]
                                   : constrain(TINGGI_REFERENSI_CM[ch] - dist, 0.0, TINGGI_REFERENSI_CM[ch]);
  return true;
}

WaterStatus determineMultiZoneStatus() {
  if (!sensorValid[0]) return SENSOR_ERROR_STATE;
  if ((sensorValid[2] && waterLevelCm[2] >= 5.0) || waterLevelCm[0] >= 80.0) return DANGER_STATE;
  if ((sensorValid[1] && waterLevelCm[1] >= 3.0) || waterLevelCm[0] >= 50.0) return WARNING_STATE;
  return SAFE_STATE;
}
```

#heading(level: 2, numbering: none)[Lampiran B: Kalkulasi Hidraulika Luapan Datar & Runout (backend/internal/calculation/hydraulic.go)]

```go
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

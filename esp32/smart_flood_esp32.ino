#include <Wire.h>
#include <LiquidCrystal_I2C.h>

// ── WiFi & HTTP POST ke Backend Go ──────────────────────────────────────────
#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>

// ── LCD I2C ESP32 ───────────────────────────────────────────────────────────
const int LCD_SDA_PIN = 21;
const int LCD_SCL_PIN = 22;
#define LCD_ADDRESS 0x27
LiquidCrystal_I2C lcd(LCD_ADDRESS, 16, 2);

// ── Array 3 Sensor Ultrasonik HC-SR04 (Multi-Lokasi: Hulu -> Pelimpah -> Hilir)
// Penjadwalan Round-Robin TDMA mencegah interferensi/crosstalk gelombang akustik
const int TRIG_PINS[3] = {5, 19, 16};   // S1: Hulu, S2: Pelimpah, S3: Dataran Hilir
const int ECHO_PINS[3] = {18, 23, 17};

// Referensi tinggi pemasangan sensor dari dasar zona masing-masing (cm)
// S1 dipasang di atas tangki utama (100 cm), S2/S3 di atas saluran pelimpah & dataran
const float TINGGI_REFERENSI_CM[3] = {100.0, 100.0, 100.0};

// ── Aktuator LED & Buzzer Lokal ─────────────────────────────────────────────
const int LED_HIJAU   = 25;
const int LED_KUNING  = 26;
const int LED_MERAH_1 = 27;
const int LED_MERAH_2 = 33;
const int LED_MERAH_3 = 32;
const int BUZZER_PIN  = 14;

// ── Ambang Peringatan Multi-Zona (cm ketinggian air dari dasar) ──────────────
const float THRESHOLD_S1_WARNING = 50.0; // S1 Siaga (50% tangki hulu)
const float THRESHOLD_S1_DANGER  = 80.0; // S1 Bahaya (80% tangki hulu)
const float THRESHOLD_S2_SPILL   = 3.0;  // S2 mendeteksi luapan melewati tanggul (> 3 cm)
const float THRESHOLD_S3_FLOOD   = 5.0;  // S3 dataran hilir tergenang (> 5 cm)

// ── Interval Non-Blocking & TDMA Slot ───────────────────────────────────────
// Tiap 120 ms hanya membaca 1 sensor (siklus penuh 3 sensor = 360 ms),
// memberi jeda senyap akustik >= 120 ms agar gema sensor sebelumnya hilang total.
const unsigned long TDMA_SENSOR_INTERVAL  = 120;
const unsigned long LCD_ROTATE_INTERVAL   = 2000;
const unsigned long LED_ANIMATION_INTERVAL = 100;
const unsigned long PUBLISH_INTERVAL      = 2000;

// ── Konfigurasi WiFi & Backend ──────────────────────────────────────────────
const char* WIFI_SSID     = "YOUR_WIFI_SSID";
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";
const char* BACKEND_URL   = "http://192.168.1.8:8080/api/readings";
const char* DEVICE_ID     = "smartflood-esp32-01";

unsigned long lastSensorTick = 0;
unsigned long lastLCDUpdate  = 0;
unsigned long lastLEDUpdate  = 0;
unsigned long lastPublish    = 0;
int activeChannel            = 0;
int lcdPage                  = 0;

float distanceCm[3]   = {0.0, 0.0, 0.0};
float waterLevelCm[3] = {0.0, 0.0, 0.0};
bool  sensorValid[3]  = {false, false, false};

enum WaterStatus { SAFE_STATE, WARNING_STATE, DANGER_STATE, SENSOR_ERROR_STATE };
WaterStatus currentStatus = SENSOR_ERROR_STATE;

const char* statusName(WaterStatus status) {
  switch (status) {
    case SAFE_STATE:    return "AMAN";
    case WARNING_STATE: return "SIAGA";
    case DANGER_STATE:  return "BAHAYA";
    default:            return "ERROR";
  }
}

const char* backendStatus(WaterStatus status) {
  switch (status) {
    case SAFE_STATE:    return "SAFE";
    case WARNING_STATE: return "WARNING";
    case DANGER_STATE:  return "DANGER";
    default:            return "INVALID";
  }
}

void lcdPrintLine(int row, String text) {
  if (text.length() > 16) text = text.substring(0, 16);
  while (text.length() < 16) text += ' ';
  lcd.setCursor(0, row);
  lcd.print(text);
}

// Baca 1 saluran HC-SR04 secara bergantian (TDMA Round-Robin)
bool readSensorChannel(int ch) {
  digitalWrite(TRIG_PINS[ch], LOW);
  delayMicroseconds(3);
  digitalWrite(TRIG_PINS[ch], HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PINS[ch], LOW);

  unsigned long duration = pulseIn(ECHO_PINS[ch], HIGH, 25000UL);
  if (duration == 0) return false;

  float measuredDistance = duration / 58.0;
  if (measuredDistance > 400.0) return false;

  distanceCm[ch] = measuredDistance;

  float refCm = TINGGI_REFERENSI_CM[ch];
  if (measuredDistance <= 2.0) {
    waterLevelCm[ch] = refCm;
    return true;
  }

  float lvl = refCm - measuredDistance;
  if (lvl < 0) lvl = 0;
  if (lvl > refCm) lvl = refCm;
  waterLevelCm[ch] = lvl;
  return true;
}

// Evaluasi status gabungan 3-zona: prioritas bahaya bila S3 hilir tergenang atau S1 kritis
WaterStatus determineMultiZoneStatus() {
  if (!sensorValid[0]) {
    return SENSOR_ERROR_STATE;
  }
  if ((sensorValid[2] && waterLevelCm[2] >= THRESHOLD_S3_FLOOD) ||
      waterLevelCm[0] >= THRESHOLD_S1_DANGER) {
    return DANGER_STATE;
  }
  if ((sensorValid[1] && waterLevelCm[1] >= THRESHOLD_S2_SPILL) ||
      waterLevelCm[0] >= THRESHOLD_S1_WARNING) {
    return WARNING_STATE;
  }
  return SAFE_STATE;
}

void updateActuators() {
  if (currentStatus == SAFE_STATE) {
    digitalWrite(LED_HIJAU, HIGH);
    digitalWrite(LED_KUNING, LOW);
    digitalWrite(LED_MERAH_1, LOW);
    digitalWrite(LED_MERAH_2, LOW);
    digitalWrite(LED_MERAH_3, LOW);
    noTone(BUZZER_PIN);
  } else if (currentStatus == WARNING_STATE) {
    digitalWrite(LED_HIJAU, LOW);
    digitalWrite(LED_KUNING, HIGH);
    digitalWrite(LED_MERAH_1, LOW);
    digitalWrite(LED_MERAH_2, LOW);
    digitalWrite(LED_MERAH_3, LOW);
    noTone(BUZZER_PIN);
  } else if (currentStatus == DANGER_STATE) {
    digitalWrite(LED_HIJAU, LOW);
    digitalWrite(LED_KUNING, LOW);
    tone(BUZZER_PIN, 1000);

    int ledFrame = (millis() / LED_ANIMATION_INTERVAL) % 4;
    if (ledFrame == 0 || ledFrame == 2) {
      digitalWrite(LED_MERAH_1, LOW);
      digitalWrite(LED_MERAH_2, HIGH);
      digitalWrite(LED_MERAH_3, LOW);
    } else if (ledFrame == 1) {
      digitalWrite(LED_MERAH_1, HIGH);
      digitalWrite(LED_MERAH_2, LOW);
      digitalWrite(LED_MERAH_3, LOW);
    } else {
      digitalWrite(LED_MERAH_1, LOW);
      digitalWrite(LED_MERAH_2, LOW);
      digitalWrite(LED_MERAH_3, HIGH);
    }
  } else {
    digitalWrite(LED_HIJAU, LOW);
    digitalWrite(LED_KUNING, LOW);
    digitalWrite(LED_MERAH_1, HIGH);
    digitalWrite(LED_MERAH_2, HIGH);
    digitalWrite(LED_MERAH_3, HIGH);
    noTone(BUZZER_PIN);
  }
}

void updateLCD() {
  if (!sensorValid[0]) {
    lcdPrintLine(0, "ERR SENSOR S1!");
    lcdPrintLine(1, "Cek Koneksi 3-Ch");
    return;
  }

  if (currentStatus == DANGER_STATE && (millis() / 500) % 2 == 0) {
    char kotak = 255;
    String strobo = String(kotak) + String(kotak);
    lcdPrintLine(0, "1:" + String((int)waterLevelCm[0]) + " 2:" + String((int)waterLevelCm[1]) + " 3:" + String((int)waterLevelCm[2]) + "cm");
    lcdPrintLine(1, strobo + "  BAHAYA!   " + strobo);
    return;
  }

  if (lcdPage == 0) {
    String row0 = "1:" + String((int)waterLevelCm[0]) + " 2:" + String((int)waterLevelCm[1]) + " 3:" + String((int)waterLevelCm[2]) + "cm";
    lcdPrintLine(0, row0);
    lcdPrintLine(1, "Status: " + String(statusName(currentStatus)));
  } else {
    String row0 = "J:" + String((int)distanceCm[0]) + "/" + String((int)distanceCm[1]) + "/" + String((int)distanceCm[2]);
    lcdPrintLine(0, row0);
    String wifiTxt = (WiFi.status() == WL_CONNECTED) ? "OK" : "--";
    lcdPrintLine(1, "WiFi:" + wifiTxt + " " + String(millis() / 1000) + "s");
  }
}

void setupWiFi() {
  if (WiFi.status() == WL_CONNECTED) return;

  Serial.print("Connecting to WiFi: ");
  Serial.println(WIFI_SSID);
  WiFi.disconnect(true);
  delay(200);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  int attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts < 20) {
    delay(300);
    Serial.print(".");
    attempts++;
  }

  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("\nWiFi OK! IP: " + WiFi.localIP().toString());
  } else {
    Serial.println("\nWiFi gagal sementara, retry di loop.");
  }
}

void sendToBackend() {
  if (WiFi.status() != WL_CONNECTED) {
    setupWiFi();
    if (WiFi.status() != WL_CONNECTED) return;
  }

  StaticJsonDocument<384> doc;
  doc["deviceId"] = DEVICE_ID;

  // Backward compatible primary fields (maps to Upstream Sensor S1)
  doc["distanceCm"]  = sensorValid[0] ? serialized(String(distanceCm[0], 1)) : serialized("-1.0");
  doc["sensorValid"] = sensorValid[0];

  // Explicit 3-zone spatial ultrasonic array fields
  doc["distanceS1Cm"]  = sensorValid[0] ? serialized(String(distanceCm[0], 1)) : serialized("-1.0");
  doc["distanceS2Cm"]  = sensorValid[1] ? serialized(String(distanceCm[1], 1)) : serialized("-1.0");
  doc["distanceS3Cm"]  = sensorValid[2] ? serialized(String(distanceCm[2], 1)) : serialized("-1.0");
  doc["sensorValidS1"] = sensorValid[0];
  doc["sensorValidS2"] = sensorValid[1];
  doc["sensorValidS3"] = sensorValid[2];

  doc["status"]        = backendStatus(currentStatus);
  doc["wifiConnected"] = (WiFi.status() == WL_CONNECTED);
  doc["uptimeSeconds"] = millis() / 1000;

  char buffer[384];
  serializeJson(doc, buffer);

  Serial.print("POST 3-Sensor -> ");
  Serial.println(buffer);

  HTTPClient http;
  http.begin(BACKEND_URL);
  http.addHeader("Content-Type", "application/json");
  http.setTimeout(3000);

  int code = http.POST(buffer);
  if (code > 0) {
    Serial.print("Backend response: ");
    Serial.println(code);
  } else {
    Serial.print("HTTP error: ");
    Serial.println(code);
  }
  http.end();
}

void setup() {
  Serial.begin(115200);

  Wire.begin(LCD_SDA_PIN, LCD_SCL_PIN);
  Wire.setClock(100000);
  delay(100);

  lcd.init();
  lcd.backlight();
  lcd.clear();
  lcdPrintLine(0, "SMART FLOOD K3");
  lcdPrintLine(1, "3-Sensor TDMA..");
  delay(1200);
  lcd.clear();

  for (int i = 0; i < 3; i++) {
    pinMode(TRIG_PINS[i], OUTPUT);
    pinMode(ECHO_PINS[i], INPUT);
    digitalWrite(TRIG_PINS[i], LOW);
  }

  pinMode(LED_HIJAU, OUTPUT);
  pinMode(LED_KUNING, OUTPUT);
  pinMode(LED_MERAH_1, OUTPUT);
  pinMode(LED_MERAH_2, OUTPUT);
  pinMode(LED_MERAH_3, OUTPUT);
  pinMode(BUZZER_PIN, OUTPUT);

  updateActuators();
  WiFi.mode(WIFI_STA);
  setupWiFi();
}

void loop() {
  unsigned long now = millis();

  // 1. Pembacaan 3 Sensor HC-SR04 secara TDMA Round-Robin (tiap 120 ms = 1 sensor)
  if (now - lastSensorTick >= TDMA_SENSOR_INTERVAL) {
    lastSensorTick = now;
    sensorValid[activeChannel] = readSensorChannel(activeChannel);
    activeChannel = (activeChannel + 1) % 3;

    if (activeChannel == 0) {
      currentStatus = determineMultiZoneStatus();
      Serial.printf("S1=%.1fcm S2=%.1fcm S3=%.1fcm | Status=%s\n",
                    waterLevelCm[0], waterLevelCm[1], waterLevelCm[2],
                    statusName(currentStatus));
    }
  }

  // 2. Kontrol Aktuator LED & Buzzer (100 ms)
  if (now - lastLEDUpdate >= LED_ANIMATION_INTERVAL) {
    lastLEDUpdate = now;
    updateActuators();
  }

  // 3. Rotasi halaman LCD 16x2
  if (now - lastLCDUpdate >= LCD_ROTATE_INTERVAL) {
    lastLCDUpdate = now;
    lcdPage = 1 - lcdPage;
    updateLCD();
  }

  // 4. Kirim payload multi-sensor via HTTP POST setiap 2 detik
  if (now - lastPublish >= PUBLISH_INTERVAL) {
    lastPublish = now;
    sendToBackend();
  }
}

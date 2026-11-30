#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>

// ── LCD I2C ESP32 ───────────────────────────────────────────────────────────
const int LCD_SDA_PIN = 21;
const int LCD_SCL_PIN = 22;
#define LCD_ADDRESS 0x27
LiquidCrystal_I2C lcd(LCD_ADDRESS, 16, 2);

// ── 3 SENSOR HC-SR04 (Multi-Lokasi / Multi-Zona) ────────────────────────────
const int TRIG_1 = 5;  const int ECHO_1 = 18;
const int TRIG_2 = 19; const int ECHO_2 = 23;
const int TRIG_3 = 16; const int ECHO_3 = 17;

// ── LED DAN BUZZER ──────────────────────────────────────────────────────────
const int LED_HIJAU   = 25;
const int LED_KUNING  = 26;
const int LED_MERAH_1 = 27; // Merah Kiri
const int LED_MERAH_2 = 33; // Merah Tengah
const int LED_MERAH_3 = 32; // Merah Kanan
const int BUZZER_PIN  = 14;

// ── LOGIKA JARAK POS SUNGAI DESA (cm udara dari sensor ke muka air) ─────────
// > 25.0 cm        = Hijau (AMAN, Buzzer OFF)
// 21.0 - 25.0 cm   = Kuning (SIAGA)
// <= 20.0 cm       = Merah + Buzzer ON (BAHAYA / AIR SEJAJAR DARATAN DESA)
const float JARAK_BAHAYA = 20.0; // Jarak sensor ke daratan desa (&le; 20 cm = Banjir/Meluap)
const float JARAK_SIAGA  = 25.0; // Jarak sensor ambang batas siaga kuning (21 - 25 cm)

// ── INTERVAL WAKTU (NON-BLOCKING & TDMA ANTI-CROSSTALK) ─────────────────────
const unsigned long SENSOR_STEP_INTERVAL    = 150;   // Baca bergantian tiap 150 ms (siklus 450 ms)
const unsigned long LCD_ANIMATION_INTERVAL  = 150;
const unsigned long LED_ANIMATION_INTERVAL  = 100;
const unsigned long PUBLISH_INTERVAL        = 2000;
const unsigned long WIFI_RECONNECT_INTERVAL = 10000; // Coba ulang Wi-Fi non-blocking tiap 10 dtk

// ── KONFIGURASI WIFI & BACKEND (EDIT SEBELUM UPLOAD) ────────────────────────
// Gunakan SSID hotspot Wi-Fi 2.4 GHz (bukan 5 GHz) dan cek IPv4 laptop pada Dashboard tab "Koneksi Alat"
const char* WIFI_SSID     = "YOUR_WIFI_SSID";
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";
const char* BACKEND_URL   = "http://192.168.1.8:8080/api/readings";
const char* DEVICE_ID     = "smartflood-esp32-01";

unsigned long lastSensorStep   = 0;
unsigned long lastLCDUpdate    = 0;
unsigned long lastLEDUpdate    = 0;
unsigned long lastPublish      = 0;
unsigned long lastWiFiAttempt  = 0;

int currentSensorIndex = 0;
float dist1 = -1, dist2 = -1, dist3 = -1;
float minDistanceCm = -1;
int closestSensorNum = 0; // Nomor sensor dengan permukaan air terdekat (1, 2, atau 3)
bool sensorValid = false;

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

// Baca 1 saluran HC-SR04 dengan pemulihan pin ECHO yang kadang stuck HIGH
float readSingleUltrasonic(int trigPin, int echoPin) {
  if (digitalRead(echoPin) == HIGH) {
    pinMode(echoPin, OUTPUT);
    digitalWrite(echoPin, LOW);
    delayMicroseconds(10);
    pinMode(echoPin, INPUT);
  }

  digitalWrite(trigPin, LOW);
  delayMicroseconds(3);
  digitalWrite(trigPin, HIGH);
  delayMicroseconds(10);
  digitalWrite(trigPin, LOW);

  unsigned long duration = pulseIn(echoPin, HIGH, 30000UL);
  if (duration == 0) return -1.0;

  float d = duration / 58.0;
  if (d > 400.0) return -1.0;
  if (d < 2.0) d = 2.0; // Clamp zona buta (< 2 cm tetap dianggap puncak penuh, bukan invalid)
  return d;
}

WaterStatus determineStatus(float dist) {
  if (dist <= JARAK_BAHAYA) return DANGER_STATE;
  if (dist <= JARAK_SIAGA)  return WARNING_STATE;
  return SAFE_STATE;
}

void evaluateAllSensors() {
  float closest = 9999.0;
  int sensorNum = 0;

  if (dist1 > 0 && dist1 < closest) { closest = dist1; sensorNum = 1; }
  if (dist2 > 0 && dist2 < closest) { closest = dist2; sensorNum = 2; }
  if (dist3 > 0 && dist3 < closest) { closest = dist3; sensorNum = 3; }

  if (sensorNum > 0) {
    sensorValid = true;
    minDistanceCm = closest;
    closestSensorNum = sensorNum;
    currentStatus = determineStatus(minDistanceCm);
  } else {
    sensorValid = false;
    minDistanceCm = -1.0;
    closestSensorNum = 0;
    currentStatus = SENSOR_ERROR_STATE;
  }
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
      digitalWrite(LED_MERAH_1, LOW);  digitalWrite(LED_MERAH_2, HIGH); digitalWrite(LED_MERAH_3, LOW);
    } else if (ledFrame == 1) {
      digitalWrite(LED_MERAH_1, HIGH); digitalWrite(LED_MERAH_2, LOW);  digitalWrite(LED_MERAH_3, LOW);
    } else {
      digitalWrite(LED_MERAH_1, LOW);  digitalWrite(LED_MERAH_2, LOW);  digitalWrite(LED_MERAH_3, HIGH);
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
  if (!sensorValid) {
    lcdPrintLine(0, "SENSOR ERROR!");
    lcdPrintLine(1, "Cek 3 HC-SR04");
    return;
  }

  // Baris Atas: Nomor sensor terdekat + jarak (contoh: "S2 Jrk: 8.5 cm")
  lcdPrintLine(0, "S" + String(closestSensorNum) + " Jrk: " + String(minDistanceCm, 1) + " cm");

  if (currentStatus == DANGER_STATE) {
    int blinkFrame = (millis() / LCD_ANIMATION_INTERVAL) % 4;
    char kotak = 255;
    String strobo = String(kotak) + String(kotak) + String(kotak);

    if (blinkFrame == 0)      lcdPrintLine(1, strobo + "  BAHAYA     ");
    else if (blinkFrame == 1) lcdPrintLine(1, "     BAHAYA  " + strobo);
    else if (blinkFrame == 2) lcdPrintLine(1, strobo + "  BAHAYA  " + strobo);
    else                      lcdPrintLine(1, "     BAHAYA     ");
  } else {
    lcdPrintLine(1, "Status: " + String(statusName(currentStatus)));
  }
}

void setupWiFi() {
  if (WiFi.status() == WL_CONNECTED) return;
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  unsigned long startAttempt = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - startAttempt < 3000) {
    delay(200);
  }
  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("\nWiFi OK! IP ESP32: " + WiFi.localIP().toString());
  } else {
    Serial.println("\nWiFi belum tersambung, akan auto-retry tiap 10 dtk.");
  }
}

void ensureWiFiNonBlocking(unsigned long now) {
  if (WiFi.status() == WL_CONNECTED) return;
  if (now - lastWiFiAttempt >= WIFI_RECONNECT_INTERVAL) {
    lastWiFiAttempt = now;
    Serial.println("[WiFi] Mencoba sambung ulang ke " + String(WIFI_SSID) + "...");
    WiFi.disconnect(false);
    WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  }
}

void sendToBackend() {
  if (WiFi.status() != WL_CONNECTED) return;

  StaticJsonDocument<384> doc;
  doc["deviceId"]      = DEVICE_ID;
  doc["activeSensor"]  = closestSensorNum;
  doc["distanceCm"]    = serialized(sensorValid ? String(minDistanceCm, 1) : String("-1.0"));
  doc["sensor1Cm"]     = serialized((dist1 > 0) ? String(dist1, 1) : String("-1.0"));
  doc["sensor2Cm"]     = serialized((dist2 > 0) ? String(dist2, 1) : String("-1.0"));
  doc["sensor3Cm"]     = serialized((dist3 > 0) ? String(dist3, 1) : String("-1.0"));
  doc["status"]        = backendStatus(currentStatus);
  doc["sensorValid"]   = sensorValid;
  doc["wifiConnected"] = true;
  doc["uptimeSeconds"] = millis() / 1000;

  char buffer[384];
  serializeJson(doc, buffer);

  HTTPClient http;
  http.begin(BACKEND_URL);
  http.addHeader("Content-Type", "application/json");
  http.setTimeout(3000); // 3 detik toleransi hotspot/Wi-Fi kampus padat

  int code = http.POST(buffer);
  Serial.println("HTTP Response: " + String(code));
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
  lcdPrintLine(1, "3 Sensor Aktif..");
  delay(1500);
  lcd.clear();

  pinMode(TRIG_1, OUTPUT); pinMode(ECHO_1, INPUT);
  pinMode(TRIG_2, OUTPUT); pinMode(ECHO_2, INPUT);
  pinMode(TRIG_3, OUTPUT); pinMode(ECHO_3, INPUT);
  digitalWrite(TRIG_1, LOW);
  digitalWrite(TRIG_2, LOW);
  digitalWrite(TRIG_3, LOW);

  pinMode(LED_HIJAU, OUTPUT);
  pinMode(LED_KUNING, OUTPUT);
  pinMode(LED_MERAH_1, OUTPUT);
  pinMode(LED_MERAH_2, OUTPUT);
  pinMode(LED_MERAH_3, OUTPUT);
  pinMode(BUZZER_PIN, OUTPUT);

  updateActuators();
  setupWiFi();
}

void loop() {
  unsigned long now = millis();

  // 0. Jaga koneksi Wi-Fi tetap hidup tanpa delay pemblokir
  ensureWiFiNonBlocking(now);

  // 1. Baca 3 sensor bergantian tiap 150 ms (TDMA Round-Robin)
  if (now - lastSensorStep >= SENSOR_STEP_INTERVAL) {
    lastSensorStep = now;

    if (currentSensorIndex == 0) {
      dist1 = readSingleUltrasonic(TRIG_1, ECHO_1);
    } else if (currentSensorIndex == 1) {
      dist2 = readSingleUltrasonic(TRIG_2, ECHO_2);
    } else {
      dist3 = readSingleUltrasonic(TRIG_3, ECHO_3);
      evaluateAllSensors();

      Serial.printf("S1: %.1f | S2: %.1f | S3: %.1f | Aktif: S%d (%.1f cm) | %s\n",
                    dist1, dist2, dist3, closestSensorNum, minDistanceCm, statusName(currentStatus));
    }

    currentSensorIndex = (currentSensorIndex + 1) % 3;
  }

  // 2. Animasi LED (100 ms)
  if (now - lastLEDUpdate >= LED_ANIMATION_INTERVAL) {
    lastLEDUpdate = now;
    updateActuators();
  }

  // 3. Animasi LCD (150 ms)
  if (now - lastLCDUpdate >= LCD_ANIMATION_INTERVAL) {
    lastLCDUpdate = now;
    updateLCD();
  }

  // 4. Kirim ke backend Go (2000 ms)
  if (now - lastPublish >= PUBLISH_INTERVAL) {
    lastPublish = now;
    sendToBackend();
  }
}

#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include <WiFi.h>
#include <PubSubClient.h>
#include <ArduinoJson.h>

// ── LCD I2C ESP32 ──────────────────────────────────
const int LCD_SDA_PIN = 21;
const int LCD_SCL_PIN = 22;
#define LCD_ADDRESS 0x27
LiquidCrystal_I2C lcd(LCD_ADDRESS, 16, 2);

// ── 3 SENSOR HC-SR04 (3 Wadah Independen) ──────────
const int TRIG_1 = 5;  const int ECHO_1 = 18; // Wadah A
const int TRIG_2 = 19; const int ECHO_2 = 23; // Wadah B (Cek jika Trig/Echo terbalik)
const int TRIG_3 = 16; const int ECHO_3 = 17; // Wadah C

// ── LED DAN BUZZER ─────────────────────────────────
const int LED_HIJAU   = 25; // Nyala jika SEMUA wadah AMAN
const int LED_KUNING  = 26; // Nyala jika ada wadah SIAGA
const int LED_MERAH_1 = 27; // Khusus Wadah A (Kiri)
const int LED_MERAH_2 = 33; // Khusus Wadah B (Tengah)
const int LED_MERAH_3 = 32; // Khusus Wadah C (Kanan)
const int BUZZER_PIN  = 14; // Bunyi jika minimal 1 wadah BAHAYA

// ── AMBANG BATAS JARAK AIR (cm dari sensor ke air) ─
// Nilai ini sekarang DINAMIS (bisa diubah dari Web Dashboard secara instan)
float JARAK_BAHAYA = 20.0; // Default: <= 20.0 cm = BAHAYA (Air Sejajar Daratan / Meluap)
float JARAK_SIAGA  = 25.0; // Default: 20.1 - 25.0 cm = SIAGA (21 - 25 cm)

// ── INTERVAL WAKTU (SUPER CEPAT & RESPONSIF) ───────
const unsigned long SENSOR_STEP_INTERVAL   = 60;  // Baca bergantian tiap 60ms (Total 1 siklus cuma 180ms!)
const unsigned long LCD_ANIMATION_INTERVAL = 150;
const unsigned long PUBLISH_INTERVAL       = 300; // Kirim ke MQTT tiap 300ms

// ── CONFIG WIFI & MQTT (EMQX) ──────────────────────
const char* WIFI_SSID         = "Kost Putri 3 No 39";
const char* WIFI_PASSWORD     = "puspaning";

const char* MQTT_BROKER       = "broker.emqx.io";
const int   MQTT_PORT         = 1883;
const char* MQTT_TOPIC        = "ti2024i/kelompok3/smartflood/data";
const char* MQTT_CONFIG_TOPIC = "ti2024i/kelompok3/smartflood/config";
const char* DEVICE_ID         = "smartflood-esp32-01";

WiFiClient espClient;
PubSubClient mqttClient(espClient);

unsigned long lastSensorStep   = 0;
unsigned long lastLCDUpdate    = 0;
unsigned long lastPublish      = 0;
unsigned long lastMQTTAttempt  = 0;
unsigned long lastWiFiAttempt  = 0;

int currentSensorIndex = 0;
float dist1 = 99.0, dist2 = 99.0, dist3 = 99.0;
float minDistanceCm = 99.0;
int closestSensorNum = 1;
bool sensorValid = true;

enum WaterStatus { SAFE_STATE, WARNING_STATE, DANGER_STATE };

WaterStatus statusA = SAFE_STATE;
WaterStatus statusB = SAFE_STATE;
WaterStatus statusC = SAFE_STATE;
WaterStatus globalStatus = SAFE_STATE;

const char* backendStatus(WaterStatus status) {
  switch (status) {
    case SAFE_STATE:    return "SAFE";
    case WARNING_STATE: return "WARNING";
    case DANGER_STATE:  return "DANGER";
    default:            return "SAFE";
  }
}

void lcdPrintLine(int row, String text) {
  if (text.length() > 16) text = text.substring(0, 16);
  while (text.length() < 16) text += ' ';
  lcd.setCursor(0, row);
  lcd.print(text);
}

// Pembacaan Ultrasonik Realtime Instan (Tanpa Caching Lama)
float readUltrasonicInstant(int trigPin, int echoPin) {
  // 1. Reset echo pin jika macet HIGH
  if (digitalRead(echoPin) == HIGH) {
    pinMode(echoPin, OUTPUT);
    digitalWrite(echoPin, LOW);
    delayMicroseconds(5);
    pinMode(echoPin, INPUT);
  }

  // 2. Kirim sinyal trigger 10 us
  digitalWrite(trigPin, LOW);
  delayMicroseconds(4);
  digitalWrite(trigPin, HIGH);
  delayMicroseconds(10);
  digitalWrite(trigPin, LOW);

  // 3. Baca echo (timeout 25ms = ~4.3 meter)
  unsigned long duration = pulseIn(echoPin, HIGH, 25000UL);

  // Jika tidak ada pantulan (duration == 0), artinya ruang terbuka / wadah kosong / tangan dilepas!
  // Nilai 99.0 cm berarti jarak jauh / KOSONG / AMAN (BUKAN ERROR, BUKAN DATA LAMA!)
  if (duration == 0) {
    return 99.0;
  }

  float d = duration / 58.0;
  if (d < 2.0) d = 2.0;       // Jarak fisik minimal
  if (d > 350.0) return 99.0; // Di luar jangkauan = Jauh / Aman
  return d;
}

WaterStatus evaluateDistance(float d) {
  if (d <= JARAK_BAHAYA) return DANGER_STATE;
  if (d <= JARAK_SIAGA)  return WARNING_STATE;
  return SAFE_STATE;
}

// Evaluasi status ketiga wadah seketika
void evaluateAllSensors() {
  statusA = evaluateDistance(dist1);
  statusB = evaluateDistance(dist2);
  statusC = evaluateDistance(dist3);

  // Cari wadah dengan air paling tinggi (jarak terdekat)
  float closest = 9999.0;
  int sensorNum = 1;

  if (dist1 < closest) { closest = dist1; sensorNum = 1; }
  if (dist2 < closest) { closest = dist2; sensorNum = 2; }
  if (dist3 < closest) { closest = dist3; sensorNum = 3; }

  minDistanceCm = closest;
  closestSensorNum = sensorNum;
  sensorValid = true;

  // Status global sistem (Worst-Case)
  if (statusA == DANGER_STATE || statusB == DANGER_STATE || statusC == DANGER_STATE) {
    globalStatus = DANGER_STATE;
  } else if (statusA == WARNING_STATE || statusB == WARNING_STATE || statusC == WARNING_STATE) {
    globalStatus = WARNING_STATE;
  } else {
    globalStatus = SAFE_STATE;
  }
}

// Aktuator responsif instan: Begitu tangan lepas, buzzer & LED MERAH LANGSUNG MATI!
void updateActuators() {
  // LED Merah mandiri per wadah
  digitalWrite(LED_MERAH_1, (statusA == DANGER_STATE) ? HIGH : LOW);
  digitalWrite(LED_MERAH_2, (statusB == DANGER_STATE) ? HIGH : LOW);
  digitalWrite(LED_MERAH_3, (statusC == DANGER_STATE) ? HIGH : LOW);

  // Buzzer: Hanya bunyi jika ADA MINIMAL SATU wadah yang BAHAYA
  // Jika semua wadah aman (tangan dilepas), buzzer LANGSUNG MATI seketika!
  if (statusA == DANGER_STATE || statusB == DANGER_STATE || statusC == DANGER_STATE) {
    tone(BUZZER_PIN, 1000);
  } else {
    noTone(BUZZER_PIN);
  }

  // LED Kuning & Hijau
  digitalWrite(LED_KUNING, (globalStatus == WARNING_STATE) ? HIGH : LOW);
  digitalWrite(LED_HIJAU, (globalStatus == SAFE_STATE) ? HIGH : LOW);
}

// Tampilan LCD Ringkas & Pasti Muat 16 Kolom
void updateLCD() {
  char line0[17];
  char sA[6], sB[6], sC[6];

  snprintf(sA, sizeof(sA), "%d", (int)round(dist1));
  snprintf(sB, sizeof(sB), "%d", (int)round(dist2));
  snprintf(sC, sizeof(sC), "%d", (int)round(dist3));

  if (dist1 >= 100 || dist2 >= 100 || dist3 >= 100) {
    snprintf(line0, sizeof(line0), "A%s B%s C%s", sA, sB, sC);
  } else {
    snprintf(line0, sizeof(line0), "A:%s B:%s C:%s", sA, sB, sC);
  }
  lcdPrintLine(0, String(line0));

  // Baris 1: Status ketiga wadah
  if (globalStatus == DANGER_STATE) {
    String dangerList = "BAHAYA: ";
    if (statusA == DANGER_STATE) dangerList += "A ";
    if (statusB == DANGER_STATE) dangerList += "B ";
    if (statusC == DANGER_STATE) dangerList += "C ";
    lcdPrintLine(1, dangerList);
  } else if (globalStatus == WARNING_STATE) {
    String warnList = "SIAGA: ";
    if (statusA == WARNING_STATE) warnList += "A ";
    if (statusB == WARNING_STATE) warnList += "B ";
    if (statusC == WARNING_STATE) warnList += "C ";
    lcdPrintLine(1, warnList);
  } else {
    lcdPrintLine(1, "Semua Wadah AMAN");
  }
}

// Callback otomatis saat ada perubahan batas dari Web Dashboard
void onMQTTMessage(char* topic, byte* payload, unsigned int length) {
  if (String(topic) == MQTT_CONFIG_TOPIC) {
    StaticJsonDocument<256> doc;
    DeserializationError err = deserializeJson(doc, payload, length);
    if (!err) {
      if (doc.containsKey("dangerDistanceCm")) {
        JARAK_BAHAYA = doc["dangerDistanceCm"].as<float>();
      }
      if (doc.containsKey("warnDistanceCm")) {
        JARAK_SIAGA = doc["warnDistanceCm"].as<float>();
      }
      Serial.printf("\n[SYNC] Batas Air Diperbarui dari Web Dashboard!\n");
      Serial.printf("       -> BAHAYA: <= %.1f cm (Buzzer ON)\n", JARAK_BAHAYA);
      Serial.printf("       -> SIAGA : <= %.1f cm (Kuning)\n\n", JARAK_SIAGA);

      // Evaluasi ulang kondisi wadah seketika dengan batas baru
      evaluateAllSensors();
      updateActuators();
    }
  }
}

void reconnectMQTT() {
  if (WiFi.status() != WL_CONNECTED) return;
  if (mqttClient.connected()) return;

  unsigned long now = millis();
  if (now - lastMQTTAttempt < 3000) return;
  lastMQTTAttempt = now;

  String clientId = "ESP32-SmartFlood-" + String(random(0xffff), HEX);
  if (mqttClient.connect(clientId.c_str())) {
    Serial.println("[EMQX MQTT] Terhubung!");
    // Berlangganan topik config agar batas jarak tersinkronisasi otomatis dari Web
    mqttClient.subscribe(MQTT_CONFIG_TOPIC);
    Serial.printf("[EMQX MQTT] Subscribed ke %s (Two-Way Sync Aktif)\n", MQTT_CONFIG_TOPIC);
  }
}

void sendToMQTT() {
  if (!mqttClient.connected()) return;

  StaticJsonDocument<384> doc;
  doc["deviceId"]      = DEVICE_ID;
  doc["activeSensor"]  = closestSensorNum;
  doc["distanceCm"]    = serialized(String(minDistanceCm, 1));
  
  doc["sensor1Cm"]     = serialized(String(dist1, 1));
  doc["sensor2Cm"]     = serialized(String(dist2, 1));
  doc["sensor3Cm"]     = serialized(String(dist3, 1));
  doc["distanceS1Cm"]  = serialized(String(dist1, 1));
  doc["distanceS2Cm"]  = serialized(String(dist2, 1));
  doc["distanceS3Cm"]  = serialized(String(dist3, 1));
  
  doc["status"]        = backendStatus(globalStatus);
  doc["sensorValid"]   = true;
  doc["wifiConnected"] = true;
  doc["uptimeSeconds"] = millis() / 1000;

  char buffer[384];
  serializeJson(doc, buffer);
  mqttClient.publish(MQTT_TOPIC, buffer);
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
  lcdPrintLine(1, "Sistem Siap...");
  delay(1000);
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

  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  mqttClient.setServer(MQTT_BROKER, MQTT_PORT);
  mqttClient.setCallback(onMQTTMessage); // Pasang listener untuk menerima konfigurasi dari Web
  mqttClient.setBufferSize(512);
}

void loop() {
  unsigned long now = millis();

  // Koneksi WiFi & MQTT
  if (WiFi.status() == WL_CONNECTED) {
    if (!mqttClient.connected()) {
      reconnectMQTT();
    } else {
      mqttClient.loop();
    }
  }

  // 1. Baca 3 sensor bergantian tiap 60ms (Sangat Cepat & Responsif)
  if (now - lastSensorStep >= SENSOR_STEP_INTERVAL) {
    lastSensorStep = now;

    if (currentSensorIndex == 0) {
      dist1 = readUltrasonicInstant(TRIG_1, ECHO_1);
    } else if (currentSensorIndex == 1) {
      dist2 = readUltrasonicInstant(TRIG_2, ECHO_2);
    } else {
      dist3 = readUltrasonicInstant(TRIG_3, ECHO_3);
    }

    // Evaluasi dan update aktuator SETIAP KALI ada sensor yang selesai dibaca!
    evaluateAllSensors();
    updateActuators();

    // Log Serial realtime untuk cek respon Sensor A, B, dan C
    if (currentSensorIndex == 2) {
      Serial.printf("[SENSOR] A: %.1f cm | B: %.1f cm | C: %.1f cm | Buzzer: %s (Batas: %.1f cm)\n",
                    dist1, dist2, dist3,
                    (statusA == DANGER_STATE || statusB == DANGER_STATE || statusC == DANGER_STATE) ? "ON" : "OFF",
                    JARAK_BAHAYA);
    }

    currentSensorIndex = (currentSensorIndex + 1) % 3;
  }

  // 2. LCD Update (150ms)
  if (now - lastLCDUpdate >= LCD_ANIMATION_INTERVAL) {
    lastLCDUpdate = now;
    updateLCD();
  }

  // 3. Publish MQTT (300ms)
  if (now - lastPublish >= PUBLISH_INTERVAL) {
    lastPublish = now;
    sendToMQTT();
  }
}

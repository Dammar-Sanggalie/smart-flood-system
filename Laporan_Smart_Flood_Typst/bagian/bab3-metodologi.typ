#import "/template/components.typ": *
#import "/config/gambar.typ": *

= Metodologi Perancangan dan Implementasi Sistem

== Arsitektur Sistem Lima Tingkat Berbasis Array 3-Sensor

Sistem _Smart Flood Early Warning System_ dirancang dengan arsitektur terdistribusi lima tingkat yang mendukung akuisisi tiga titik spasio-temporal maupun tiga wadah uji (`S1/A → S2/B → S3/C`):
1. *Lapisan Persepsi & Aktuasi Tepi*: Tiga unit sensor ultrasonik HC-SR04 (`S1` Hulu, `S2` Pelimpah, `S3` Dataran Hilir) terhubung pada satu ESP32 DevKit-C V4 dengan penjadwalan TDMA `150 ms` (HTTP) atau `60 ms` (MQTT) agar terbebas dari interferensi akustik, menjalankan FSM keselamatan gabungan multi-zona (`5 LED`, LCD 16×2, dan buzzer $1000$ Hz).
2. *Lapisan Jaringan & Transpor*: Mendukung metode ganda via *HTTP REST POST* (`/api/readings` setiap `2000 ms`, timeout `3000 ms`, autoreconnect non-blocking `10 dtk`) ataupun *MQTT* ke `broker.emqx.io:1883` / `test.mosquitto.org:1883` pada topik `ti2024i/kelompok3/smartflood/data` setiap `300 ms`.
3. *Lapisan Middleware & Persistensi*: Server Go (`port 8080`) membaca skema JSON ganda (`activeSensor` + `sensor1Cm..sensor3Cm` maupun `distanceS1Cm..distanceS3Cm`), mengolah validasi dan matematika tangki, bermigrasi otomatis pada skema SQLite WAL (`active_sensor` pada `smartflood.db`), dan mendorong pembaruan via *Server-Sent Events* (`/api/events`). Tersedia pula skrip cadangan Node.js (`scripts/mock-backend.js`) untuk uji antarmuka cepat.
4. *Lapisan AI & Hidraulika In-Process*: Menggabungkan inferensi LSTM tersemat (`//go:embed`) untuk proyeksi hulu $30$ langkah dengan mesin hidraulika pelimpah ambang lebar, hukum Manning, *cross-correlation/TOF celerity*, estimasi jarak *runout*, serta generator *Sitrep Advisor*.
5. *Lapisan Presentasi Digital Twin 3-Ruang*: Antarmuka Next.js 14 berdesain *shadcn/ui* (`localhost:3000`) terorganisir dalam 3 tab jelas, menampilkan kembar digital *Akuarium 3-Ruang Berbasis Three.js* (`TankScene.tsx`), grafik hidrograf 3 sensor + LSTM (`WaterLevelChart.tsx`), panel kecepatan luapan (`SpatialRunoutPanel.tsx`), preset kalibrasi 1-klik (`TankConfigForm.tsx`), dan konsol Sitrep AI.

== Perancangan Perangkat Keras & Prototipe 3-Lokasi yang Mudah Dibuat

=== Topologi Konseptual Array 3-Sensor Spasio-Temporal
Penempatan tiga sensor di tiga lokasi berjarak terkalibrasi ($L_(12) = 40$ cm dan $L_(23) = 50$ cm pada rig lab, maupun $20$ cm / $30$ cm pada maket uji meja $30$ cm) diilustrasikan pada @gbr-skema-3sensor.

#figure(
  image(fig-skema-3sensor, width: 92%),
  caption: [Skema konseptual penempatan array 3-sensor (S1 Hulu, S2 Pelimpah, S3 Dataran Hilir) dan propagasi luapan datar],
) <gbr-skema-3sensor>

=== Daftar Komponen (BOM) dan Pemetaan Pin GPIO Bebas Konflik
Seluruh komponen prototipe 3-sensor tergolong ekonomis (±Rp 254.000 total paket praktikum) karena hanya menambahkan dua sensor HC-SR04 (±Rp 15.000/buah) ke dalam sirkuit yang sama (`docs/bom-wiring-3sensor.md`). Spesifikasi utama dan pemetaan pin GPIO bebas konflik dirangkum pada @tbl-komponen-hw dan @tbl-pin-esp32, sedangkan diagram Wokwi awal terdokumentasi pada `esp32/wokwi/` dan @gbr-wokwi.

#figure(
  tabel(
    (1.1fr, 1.2fr, 1.7fr),
    ("Komponen", "Jumlah & Peran", "Spesifikasi Teknis Utama"),
    [ESP32 DevKit-C V4], [1 unit — Pengendali utama], [Dual-Core Xtensa LX6 240 MHz, SRAM 520 KB, Wi-Fi 802.11 b/g/n],
    [Ultrasonik HC-SR04], [3 unit (`S1, S2, S3`)], [40 kHz, jarak 2–400 cm, pembacaan TDMA round-robin `60–150 ms`],
    [LCD 16×2 I2C (`0x27`)], [1 unit — Display lokal], [Bus PCF8574 I2C menampilkan tinggi/jarak A/B/C & status aktif],
    [5 LED (H/K/3M) + Buzzer], [6 aktuator — Alarm lokal], [LED + resistor 220 $Omega$, Buzzer PWM 1000 Hz prioritas bahaya],
    [Wadah Uji 3-Zona], [1 set — Wadah A/B/C], [Mendukung maket meja $30$ cm maupun rig akrilik $100$ cm terintegrasi],
  ),
  caption: [Daftar komponen utama perakitan prototipe 3-sensor spasio-temporal],
  kind: table,
) <tbl-komponen-hw>

#figure(
  {
    set text(size: 9.5pt)
    set table(inset: 4pt)
    tabel(
      (1.15fr, 0.8fr, 0.9fr, 1.6fr),
      ("Modul / Kanal", "Pin Modul", "GPIO ESP32", "Jadwal TDMA & Fungsi"),
      [Sensor S1 / Wadah A], [TRIG / ECHO], [GPIO 5 / 18], [Slot TDMA \#0 ($t = 0$ ms) — elevasi hulu & pemicu LSTM],
      [Sensor S2 / Wadah B], [TRIG / ECHO], [GPIO 19 / 23], [Slot TDMA \#1 ($t = 60"–"150$ ms) — pelimpah & celeritas $v_(12)$],
      [Sensor S3 / Wadah C], [TRIG / ECHO], [GPIO 16 / 17], [Slot TDMA \#2 ($t = 120"–"300$ ms) — dataran hilir & runout],
      [LCD 16×2 I2C], [SDA / SCL], [GPIO 21 / 22], [Bus I2C 100 kHz, pembaruan tampilan `150 ms`],
      [LED Status (5 kanal)], [Anoda (+)], [GPIO 25, 26, 27, 33, 32], [Hijau, Kuning, serta 3 LED Merah (strobo / per wadah)],
      [Buzzer Piezo], [Signal (+)], [GPIO 14], [Alarm PWM $1000$ Hz aktif seketika bila minimal 1 titik Bahaya],
    )
  },
  caption: [Pemetaan pin GPIO ESP32 untuk array 3-sensor bebas konflik pin boot/ADC2],
  kind: table,
) <tbl-pin-esp32>

#figure(
  image(fig-wokwi, width: 74%),
  caption: [Referensi awal rangkaian sirkuit pada platform simulasi Wokwi (`esp32/wokwi/`)],
) <gbr-wokwi>

=== Rancangan Visual Prototipe Fisik 3-Sensor & Penerapan Lapangan
Untuk memperlihatkan rancangan mekanis yang mudah dibangun untuk evaluasi mata kuliah maupun penerapan lapangan, @gbr-prototipe-3sensor menampilkan konsep rig uji akrilik 3-zona lengkap dengan rel aluminium pembawa tiga sensor `S1`, `S2`, dan `S3`, tanggul pelimpah, tray dataran dengan miniatur rumah di sisi kanan, serta kotak kendali ESP32. Sebagai pembanding konseptual tahap lanjut, @gbr-prototipe-lapangan menampilkan kemasan kedap air berstandar IP65 bertenaga panel surya untuk pemasangan di saluran drainase terbuka.

#figure(
  image(fig-prototipe-3sensor, width: 84%),
  caption: [Konsep visual prototipe laboratorium akrilik 3-sensor (`S1` Hulu, `S2` Pelimpah, `S3` Dataran Hilir) dalam satu kendali ESP32],
) <gbr-prototipe-3sensor>

#figure(
  image(fig-prototipe-lapangan, width: 74%),
  caption: [Konsep kemasan lapangan tahan cuaca (IP65) pada pos pantau kanal drainase],
) <gbr-prototipe-lapangan>

== Perancangan Firmware ESP32 3-Kanal TDMA & Backend Hidraulika Go

Terdapat dua variasi firmware siap flash di direktori `esp32/`:
1. *`esp32/smart_flood_esp32.ino` (Mode HTTP POST LAN)*: Membaca satu sensor setiap `150 ms` (`450 ms` per siklus) dengan ambang jarak fisik `JARAK_SIAGA = 20,0 cm` dan `JARAK_BAHAYA = 15,0 cm`, dilengkapi pemulihan pin `ECHO` macet, *dead-zone clamping* `< 2,0 cm -> 2,0 cm`, serta rekoneksi Wi-Fi *non-blocking* tiap `10 dtk` dan batas waktu HTTP `3000 ms`.
2. *`esp32/smart_flood_esp32_mqtt.ino` (Mode MQTT Cepat 3-Wadah)*: Mempercepat TDMA menjadi `60 ms` per sensor (`180 ms` per siklus) serta mempublikasikan payload ke broker `broker.emqx.io:1883` setiap `300 ms`. Lampu LED merah (`GPIO 27, 33, 32`) menyala mandiri sesuai wadah mana (A, B, atau C) yang melewati ambang `JARAK_BAHAYA = 10,0 cm` (Siaga `15,0 cm`).

Pada sisi peladen Go, `ProcessSensorPayload()` di `backend/internal/service/service.go` mengadopsi pembacaan dual-schema (`firstFloatPtr` untuk `distanceS1-3Cm` maupun `sensor1-3Cm`), menangani pemasangan parsial (*1 atau 2 sensor saja*) tanpa galat HTTP 400, serta mengevakuasi status puncak (*peak fill %*) lintas zona sebelum menghitung persamaan pelimpah, kecepatan aliran Manning, dan jangkauan genangan.

== Skenario Pengujian Terintegrasi

Pengujian sistem mencakup empat tahap verifikasi empiris: (1) uji unit paket kalkulasi & hidraulika (`go test -count=1 ./internal/calculation/...`) dan paket layanan ingesti multi-sensor (`go test -count=1 ./internal/service/...`); (2) uji integrasi AI LSTM, estimator celeritas `S1→S2`, perhitungan *runout*, *Sitrep Advisor* (`go test -count=1 ./internal/ai/...`), serta *benchmark* latensi `BenchmarkLSTMInference`; (3) kompilasi produksi Next.js 14 beserta validasi TypeScript & linting (`npm run build`); dan (4) uji validasi demo alat fisik langsung saat sesi presentasi yang hasilnya dicatat pada Sub-bab 4.6.

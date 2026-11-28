#import "/template/components.typ": *
#import "/config/gambar.typ": *

= Metodologi Perancangan dan Implementasi Sistem

== Arsitektur Sistem Lima Tingkat Berbasis Array 3-Sensor

Sistem _Smart Flood Early Warning System_ dirancang dengan arsitektur terdistribusi lima tingkat yang mendukung akuisisi tiga titik spasio-temporal (`S1 → S2 → S3`):
1. *Lapisan Persepsi & Aktuasi Tepi*: Tiga unit sensor ultrasonik HC-SR04 (`S1` Hulu, `S2` Pelimpah, `S3` Dataran Hilir) terhubung pada satu ESP32 DevKit-C V4 dengan penjadwalan TDMA `120 ms` untuk mencegah interferensi akustik, menjalankan FSM keselamatan gabungan multi-zona (`5 LED`, LCD 16×2, dan buzzer $1000$ Hz).
2. *Lapisan Jaringan & Transpor*: Modul Wi-Fi mengirimkan paket JSON terstruktur (memuat jarak & validitas `S1`, `S2`, dan `S3` sekaligus menjaga kompatibilitas payload `distanceCm` tunggal) via HTTP POST (`/api/readings`) atau MQTT.
3. *Lapisan Middleware & Persistensi*: Server Go (`port 8080`) mengolah validasi dan konversi ketinggian multi-zona, bermigrasi otomatis pada skema SQLite WAL (`smartflood.db`), dan mendorong pembaruan waktu-nyata melalui SSE (`/api/events`).
4. *Lapisan AI & Hidraulika In-Process*: Menggabungkan inferensi LSTM tersemat (`//go:embed`) untuk proyeksi hulu $30$ langkah dengan mesin hidraulika pelimpah ambang lebar, hukum Manning, *cross-correlation/TOF celerity*, estimasi jarak *runout*, serta generator *Sitrep Advisor*.
5. *Lapisan Presentasi Digital Twin 3-Zona*: Antarmuka Next.js 14 (`localhost:3000`) merender model 3D tangki hulu + saluran pelimpah + dataran pemukiman (`TankScene.tsx`), grafik hidrograf 3 sensor + proyeksi LSTM (`WaterLevelChart.tsx`), panel kecepatan & jangkauan luapan (`SpatialRunoutPanel.tsx`), serta konsol Sitrep AI.

== Perancangan Perangkat Keras & Prototipe 3-Lokasi yang Mudah Dibuat

=== Topologi Konseptual Array 3-Sensor Spasio-Temporal
Penempatan tiga sensor di tiga lokasi berjarak diketahui ($L_(12) = 40$ cm dan $L_(23) = 50$ cm pada rig lab, atau dikonfigurasi hingga ratusan meter pada skala kanal nyata) diilustrasikan pada @gbr-skema-3sensor.

#figure(
  image(fig-skema-3sensor, width: 92%),
  caption: [Skema konseptual penempatan array 3-sensor (S1 Hulu, S2 Pelimpah, S3 Dataran Hilir) dan propagasi luapan datar],
) <gbr-skema-3sensor>

=== Daftar Komponen (BOM) dan Pemetaan Pin GPIO Bebas Konflik
Seluruh komponen prototipe 3-sensor tergolong ekonomis (~Rp 254.000 total paket praktikum) karena hanya menambahkan dua sensor HC-SR04 ($plus.minus$ Rp 15.000/buah) ke dalam sirkuit yang sama (`docs/bom-wiring-3sensor.md`). Spesifikasi utama dan pemetaan pin GPIO bebas konflik dirangkum pada @tbl-komponen-hw dan @tbl-pin-esp32, sedangkan diagram Wokwi awal terdokumentasi pada `esp32/wokwi/` dan @gbr-wokwi.

#figure(
  tabel(
    (1.1fr, 1.2fr, 1.7fr),
    ("Komponen", "Jumlah & Peran", "Spesifikasi Teknis Utama"),
    [ESP32 DevKit-C V4], [1 unit — Pengendali utama], [Dual-Core Xtensa LX6 240 MHz, SRAM 520 KB, Wi-Fi 802.11 b/g/n],
    [Ultrasonik HC-SR04], [3 unit (`S1, S2, S3`)], [40 kHz, jarak 2–400 cm, pembacaan TDMA round-robin 120 ms],
    [LCD 16×2 I2C (`0x27`)], [1 unit — Display lokal], [Bus PCF8574 I2C menampilkan tinggi S1/S2/S3 & status zona],
    [5 LED (H/K/3M) + Buzzer], [6 aktuator — Alarm lokal], [LED + resistor 220 $Omega$, Buzzer PWM 1000 Hz prioritas bahaya hilir],
    [Wadah Akrilik 3-Zona], [1 set — Rig uji aliran], [Tangki hulu ($100$ cm), sekat tanggul, saluran S2, dan tray dataran S3],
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
      [Sensor S1 (Hulu)], [TRIG / ECHO], [GPIO 5 / 18], [Slot TDMA \#0 ($t = 0$ ms) — elevasi reservoir & pemicu LSTM],
      [Sensor S2 (Pelimpah)], [TRIG / ECHO], [GPIO 19 / 23], [Slot TDMA \#1 ($t = 120$ ms) — deteksi awal luapan & celeritas $v_(12)$],
      [Sensor S3 (Dataran Hilir)], [TRIG / ECHO], [GPIO 16 / 17], [Slot TDMA \#2 ($t = 240$ ms) — tinggi genangan pemukiman & runout],
      [LCD 16×2 I2C], [SDA / SCL], [GPIO 21 / 22], [Bus I2C 100 kHz, rotasi halaman tiap $2000$ ms],
      [LED Status (5 kanal)], [Anoda (+)], [GPIO 25, 26, 27, 33, 32], [Hijau, Kuning, serta 3 LED Merah strobo ($100$ ms)],
      [Buzzer Piezo], [Signal (+)], [GPIO 14], [Alarm PWM $1000$ Hz aktif bila $S_1 >= 80$ cm atau $S_3 >= 5$ cm],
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
Untuk memperlihatkan bentuk fisik yang mudah dibangun untuk evaluasi mata kuliah maupun penerapan lapangan, @gbr-prototipe-3sensor menampilkan rancangan rig uji akrilik 3-zona lengkap dengan rel aluminium pembawa tiga sensor `S1`, `S2`, dan `S3`, tanggul pelimpah, tray dataran dengan miniatur rumah di sisi kanan, serta kotak kendali ESP32 + LCD + LED + buzzer di bagian depan. Sebagai pembanding konseptual tahap lanjut, @gbr-prototipe-lapangan menampilkan kemasan kedap air berstandar IP65 bertenaga panel surya untuk pemasangan di saluran drainase terbuka.

#figure(
  image(fig-prototipe-3sensor, width: 84%),
  caption: [Konsep visual prototipe laboratorium akrilik 3-sensor (`S1` Hulu, `S2` Pelimpah, `S3` Dataran Hilir) dalam satu kendali ESP32],
) <gbr-prototipe-3sensor>

#figure(
  image(fig-prototipe-lapangan, width: 74%),
  caption: [Konsep kemasan lapangan tahan cuaca (IP65) pada pos pantau kanal drainase],
) <gbr-prototipe-lapangan>

== Perancangan Firmware ESP32 3-Kanal TDMA & Backend Hidraulika Go

Firmware pada `esp32/smart_flood_esp32.ino` membaca satu kanal sensor per `120 ms` (`TDMA_SENSOR_INTERVAL`) sehingga satu putaran 3 sensor selesai setiap `360 ms`. Logika keselamatan multi-zona `determineMultiZoneStatus()` memberikan prioritas tertinggi (*BAHAYA*) apabila genangan telah mencapai sektor pemukiman `S3` ($>= 5$ cm) atau hulu `S1` mencapai $80$ cm. Paket JSON yang dikirim melalui `HTTP POST` menyertakan field kompatibel mundur (`distanceCm`) dan field eksplisit multi-lokasi (`distanceS1Cm`, `distanceS2Cm`, `distanceS3Cm`, `sensorValidS1..S3`).

Pada sisi peladen Go, paket `backend/internal/calculation/hydraulic.go` mengeksekusi persamaan pelimpah ambang lebar (@eq-weir), kecepatan aliran datar Manning (@eq-manning), serta batas konservasi volume (@eq-runout). Sementara itu, `backend/internal/ai/spatial.go` melengkapi hasil inferensi LSTM (`ai/train_lstm.py` dengan $3.940$ sekuens pelatihan) dengan estimasi celeritas terukur `EstimateObservedCelerity()` serta proyeksi 30 langkah ke depan untuk kedalaman `S2`, `S3`, jarak jangkauan genangan (*runout*), dan ETA kedatangan gelombang.

== Skenario Pengujian Terintegrasi

Pengujian sistem mencakup empat tahap verifikasi empiris: (1) uji unit paket kalkulasi & hidraulika (`go test ./internal/calculation/...`); (2) uji integrasi AI LSTM, estimator celeritas `S1→S2`, perhitungan *runout*, serta *Sitrep Advisor* (`go test ./internal/ai/...`) dan *benchmark* latensi `BenchmarkLSTMInference`; (3) kompilasi produksi Next.js 14 beserta validasi TypeScript (`npm run build`); dan (4) uji jalan peladen mode demo gelombang berurutan (`S1 → S2 → S3`) pada server backend Go dan frontend Next.js.

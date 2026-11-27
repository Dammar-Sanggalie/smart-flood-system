#import "/template/components.typ": *
#import "/config/gambar.typ": *

= Metodologi Perancangan dan Implementasi Sistem

== Arsitektur Sistem Lima Tingkat (Five-Tier AI-IoT)

Sistem _Smart Flood Early Warning System_ dibangun menggunakan arsitektur terdistribusi lima tingkat yang memisahkan akuisisi fisik tepi dari pemrosesan data, inferensi kecerdasan buatan, dan visualisasi interaktif:
1. *Lapisan Persepsi & Aktuasi Tepi*: Sensor ultrasonik HC-SR04 dan mikrokontroler ESP32 DevKit-C V4 mengeksekusi mesin status bahaya lokal (_Finite State Machine_), menyalakan indikator 5 LED multi-warna, layar LCD 16×2 I2C, dan buzzer piezoelektrik $1000$ Hz tanpa ketergantungan jaringan internet.
2. *Lapisan Jaringan & Transpor*: Modul Wi-Fi IEEE 802.11 b/g/n mengirimkan payload JSON telemetri menuju server backend melalui protokol HTTP REST POST (`/api/readings`) maupun saluran broker MQTT (`ti2024i/kelompok3/smartflood/data`).
3. *Lapisan Middleware & Persistensi*: Layanan server Go (_Golang_) pada port `8080` memvalidasi payload masuk, menghitung ketinggian air, persentase kapasitas, serta volume liter, menyimpan data ke basis data SQLite WAL (`smartflood.db`), dan mendistribusikan event waktu-nyata via SSE (`/api/events`).
4. *Lapisan Analitik Kecerdasan Buatan (In-Process AI)*: Mesin inferensi LSTM tersemat (`//go:embed`) yang mengeksekusi peramalan deret waktu $30$ langkah masa depan beserta penghitungan ETTF pada `/api/forecast`, serta modul *Sitrep Advisor* dan asisten dialog taktis pada endpoint `/api/sitrep` dan `/api/chat`.
5. *Lapisan Presentasi & Kembar Digital*: Aplikasi web Next.js 14 (`localhost:3000`) menampilkan status eksekutif, model 3D reservoir balok kaca optik interaktif, grafik hidrograf + kurva proyeksi LSTM + pita kepercayaan 95%, serta konsol Sitrep dan AI Chat.

== Perancangan Perangkat Keras dan Desain Prototipe IoT

=== Spesifikasi Komponen Perangkat Keras
Rincian spesifikasi seluruh komponen fisik yang digunakan dalam perakitan purwarupa tercantum pada @tbl-komponen-hw.

#figure(
  tabel(
    (1fr, 1.3fr, 1.7fr),
    ("Komponen", "Fungsi Utama", "Spesifikasi Teknis"),
    [ESP32 DevKit-C V4], [Mikrokontroler & pemroses utama], [Dual-Core Xtensa 32-bit LX6 240 MHz, 520 KB SRAM, Wi-Fi 802.11 b/g/n, BLE],
    [HC-SR04], [Sensor jarak ultrasonik nir-sentuh], [Frekuensi kerja 40 kHz, sudut $< 15 degree$, jangkauan 2–400 cm, VCC 5V],
    [LCD 16×2 I2C], [Penampil status alfanumerik lokal], [Modul LCD1602 dengan _I2C backpack_ PCF8574 alamat `0x27`, backlight biru],
    [LED Hijau & Kuning], [Indikator SAFE dan WARNING], [LED 5 mm dengan resistor pembatas arus 220 $Omega$ pada masing-masing katoda],
    [3× LED Merah (5 mm)], [Indikator BAHAYA & SENSOR ERROR], [Tiga unit LED (Kiri, Tengah, Kanan) untuk animasi lari dan indikasi kesalahan],
    [Buzzer Piezo 5V], [Alarm akustik peringatan dini], [Nada audio PWM konstan $1000$ Hz saat kondisi DANGER],
    [Resistor 220 $Omega$ (5 buah)], [Proteksi arus berlebih LED], [Daya 1/4 Watt, toleransi 5%, terpasang seri ke ground (GND)],
    [Breadboard & Jumper], [Papan perakitan sirkuit uji], [Breadboard 400 titik kontak, kabel jumper male-to-male & male-to-female],
  ),
  caption: [Daftar spesifikasi komponen perangkat keras prototipe],
  kind: table,
) <tbl-komponen-hw>

=== Pemetaan Pin GPIO ESP32 dan Skematik Simulasi
Alokasi pin mikrokontroler ESP32 dirancang untuk menghindari konflik bus serial I2C (`GPIO 21` dan `GPIO 22`), seperti dirangkum pada @tbl-pin-esp32, serta diverifikasi terlebih dahulu melalui simulasi rangkaian Wokwi pada @gbr-wokwi.

#figure(
  {
    set text(size: 9.5pt)
    set table(inset: 4pt)
    tabel(
      (1fr, 0.9fr, 0.9fr, 1.6fr),
      ("Periferal / Modul", "Pin Modul", "GPIO ESP32", "Keterangan Rangkaian"),
      [Sensor HC-SR04], [TRIG / ECHO], [GPIO 5 / 18], [Pemicu pulsa 10 $mu$s dan pembaca gema pantulan],
      [Display LCD 16×2], [SDA / SCL], [GPIO 21 / 22], [Bus komunikasi serial I2C (Wire 100 kHz)],
      [LED Hijau (SAFE)], [Anoda (+)], [GPIO 25], [Katoda ke resistor 220 $Omega$ menuju GND],
      [LED Kuning (WARN)], [Anoda (+)], [GPIO 26], [Katoda ke resistor 220 $Omega$ menuju GND],
      [LED Merah (Kiri/Tengah/Kanan)], [Anoda (+)], [GPIO 27 / 33 / 32], [Tiga kanal keluaran digital untuk efek lari strobo],
      [Buzzer Piezoelektrik], [Positif (+)], [GPIO 14], [Sinyal PWM $1000$ Hz (dipindah dari pin 21 agar bebas konflik)],
    )
  },
  caption: [Pemetaan pin GPIO ESP32 pada rangkaian perangkat keras],
  kind: table,
) <tbl-pin-esp32>

#figure(
  image(fig-wokwi, width: 78%),
  caption: [Skematik perkabelan sirkuit dan simulasi awal pada platform Wokwi],
) <gbr-wokwi>

=== Rancangan Visual Prototipe Produk dan Kemasan Alat IoT
Sebagai jembatan antara rangkaian kabel purwarupa dan produk terkemas yang siap diuji maupun diaplikasikan di lapangan, perangkat keras dirancang dalam dua konfigurasi mekanis:
1. *Purwarupa Rig Uji Laboratorium (@gbr-prototipe-lab)*: Wadah uji akrilik bening berskala ukur metrik $0$–$100$ cm dilengkapi bingkai penyangga aluminium atas agar sensor ultrasonik HC-SR04 terpasang kokoh mengarah vertikal ke permukaan air tanpa kontak fisik. Modul ESP32, buzzer $1000$ Hz, LCD 16×2 I2C biru, dan deretan 5 LED indikator dikemas rapi dalam kotak kontrol cetak 3D translusen pada sisi kanan atas wadah dengan suplai daya USB 5V.
2. *Konsep Kemasan Lapangan IP65 (@gbr-prototipe-lapangan)*: Untuk penerapan di saluran drainase terbuka atau pintu air sungai, unit dikemas dalam kotak tahan cuaca IP65 berjendela inspeksi transparan pada lengan braket baja tahan karat, dilengkapi corong pelindung akustik pada transduser bawah, lampu suar darurat atas, serta panel surya pengisi daya mandiri.

#figure(
  image(fig-prototipe-lab, width: 76%),
  caption: [Rancangan konsep 3D prototipe rig uji laboratorium Smart Flood IoT],
) <gbr-prototipe-lab>

#figure(
  image(fig-prototipe-lapangan, width: 76%),
  caption: [Konsep kemasan lapangan tahan cuaca (IP65) pada pos pantau kanal drainase],
) <gbr-prototipe-lapangan>

== Perancangan Firmware ESP32 (Non-Blocking & FSM)

Firmware tertanam (`esp32/smart_flood_esp32.ino`) memisahkan eksekusi program menjadi empat siklus berbasis `millis()` tanpa `delay()` pemblokir pada `loop()`:
1. *Akuisisi Sensor (`SENSOR_INTERVAL = 500` ms)*: Mengukur jarak ultrasonik dengan batas _timeout_ `30000UL` (maksimal $400$ cm) serta menangani zona buta ($<= 2,0$ cm dipetakan ke penuh $100$ cm).
2. *Animasi LED (`LED_ANIMATION_INTERVAL = 100` ms)*: Menggerakkan pola strobo 4-frame pada tiga LED merah (`pin 27, 33, 32`) ketika status bahaya aktif.
3. *Penyegaran Display LCD (`LCD_ANIMATION_INTERVAL = 150` ms)*: Menampilkan nilai `Jarak` di baris atas dan status kondisi (termasuk animasi blok pekat `ASCII 255` di sekeliling kata `BAHAYA`).
4. *Publikasi HTTP POST (`PUBLISH_INTERVAL = 2000` ms)*: Mengirimkan payload JSON (`deviceId`, `distanceCm`, `status`, `sensorValid`, `wifiConnected`, `uptimeSeconds`) ke endpoint `/api/readings`.

== Perancangan dan Pelatihan Model Deep Learning LSTM

Mesin peramalan dibangun dari awal menggunakan skrip pelatihan Python dan NumPy (`ai/train_lstm.py`) dengan algoritma *Backpropagation Through Time* (BPTT) dan optimasi *Adam* ($80$ *epoch*, *batch size* $64$, *gradient clipping* $5,0$). Dataset mencakup $3.940$ jendela sekuens ($N = 30$ langkah input, $K = 30$ langkah proyeksi) yang merepresentasikan dinamika lonjakan banjir kilat (*flash flood surge*), pengisian bertahap, siklus sinusoidal tangki laboratorium, dan derau sensor realistis ($sigma = 0,35$ cm), yang dibagi secara proporsional menjadi $70%$ latih ($2.758$), $15%$ validasi ($591$), dan $15%$ uji ($591$).

Bobot model terbaik pada himpunan validasi ($W_f, U_f, b_f, W_i, U_i, b_i, W_c, U_c, b_c, W_o, U_o, b_o, W_y, b_y$) beserta simpangan baku residu per langkah ($sigma_k$) diekspor ke `backend/internal/ai/lstm_weights.json` dan disematkan ke biner server Go (`//go:embed`). Dengan rancangan ini, peladen Go dapat mengeksekusi inferensi peramalan LSTM, penghitungan $d h slash d t$, ETTF, dan batas interval kepercayaan 95% langsung di dalam memori tanpa ketergantungan proses Python saat produksi.

== Perancangan Modul Sitrep Advisor dan Asisten Dialog

Layanan `ai.SitrepGenerator` pada peladen Go bekerja dalam dua mode adaptif:
1. *Mode Built-In Rule-Grounded NLG (BNPB-Sitrep-NLG-v1)*: Menyusun laporan situasi kebencanaan resmi berdasarkan templat terstruktur tanpa halusinasi angka (menggunakan data tinggi air aktual, persentase kapasitas, laju $d h slash d t$, proyeksi LSTM, dan nilai ETTF), lengkap dengan daftar tindakan SOP lapangan dan draf siaran cepat WhatsApp siap salin.
2. *Mode External LLM API (Opsional)*: Jika operator mengonfigurasi variabel lingkungan `SMARTFLOOD_LLM_API_KEY`, peladen otomatis meneruskan konteks telemetri ke API model bahasa besar untuk memperkaya redaksi narasi laporan dan tanya jawab interaktif.

== Desain Skenario Pengujian dan Evaluasi Sistem

Pengujian menyeluruh dilakukan pada empat lapisan: (1) uji unit fungsi kalkulasi hidrologi dan modul AI di Go (`go test ./...`) beserta *benchmark* latensi inferensi `BenchmarkLSTMInference`; (2) evaluasi akurasi prediksi LSTM (*RMSE*, *MAE*, $R^2$, dan cakupan *95% CI*) pada dataset uji; (3) uji *production build* antarmuka web Next.js 14; serta (4) verifikasi fungsional prototipe fisik dan antarmuka dashboard secara langsung.

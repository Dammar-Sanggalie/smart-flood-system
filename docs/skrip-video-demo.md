# Skrip & Skenario Video Demo Proyek (Durasi 2:30 – 3:00 Menit)

Dokumen ini menjadi panduan praktis pengambilan video demonstrasi **Smart Flood Early Warning System (Array 3-Sensor + LSTM + Hidraulika Manning + Digital Twin 3D)** untuk keperluan penilaian praktikum/UAS IoT maupun pameran proyek.

---

## Persiapan Sebelum Rekam
1. Jalankan backend dan frontend (mode demo untuk simulasi awal atau mode live bersama rig fisik ESP32):
   ```bash
   ./run.sh
   ```
2. Buka `http://localhost:3000` pada mode layar penuh (tampilan **Tampilkan Semua**).
3. Siapkan gelas/pompa berisi air (berwarna biru tipis agar kontras pada tangki akrilik) untuk mendemonstrasikan kondisi **AMAN → SIAGA → MELIMPAS (S2) → BAHAYA HILIR (S3)**.

---

## Rundown & Narasi Video Demo

### Segmen 1 — Pengantar Masalah & Konsep 3-Sensor (`00:00 – 00:35`)
- **Visual (Shot)**: Tampilkan rig prototipe 3-zona (*Hulu S1, Pelimpah S2, Dataran Hilir S3*) bersama kotak ESP32 + LCD menyala, disusul tampilan antarmuka web sekilas.
- **Narasi**:
  > *"Halo, kami dari Kelompok 3 TI 2024I Universitas Negeri Surabaya. Sistem deteksi banjir IoT konvensional umumnya hanya memakai satu sensor sehingga baru berbunyi setelah banjir terjadi, dan tidak tahu seberapa cepat serta jauh luapan menyebar di dataran. Untuk menjawab itu, kami mengembangkan Smart Flood Early Warning System berbasis array 3-sensor spasio-temporal dengan kecerdasan buatan terpadu."*

### Segmen 2 — Demo Perangkat Keras & Anti-Crosstalk TDMA (`00:35 – 01:15`)
- **Visual (Shot)**: Close-up kabel 3 sensor HC-SR04 (`S1`, `S2`, `S3`), lalu tuangkan air bertahap ke Tangki Utama (`S1`):
  1. Saat level rendah (`< 50 cm`): **LED Hijau** menyala, LCD tampil `Status: AMAN`.
  2. Tuang air hingga melewati `50 cm`: **LED Kuning** aktif (`SIAGA`).
  3. Tuang air terus hingga melampaui sekat bibir tanggul (`70 cm`) masuk ke saluran tengah (`S2`) dan mengalir ke dataran datar (`S3`): **3 LED Merah animasi strobo lari**, **Buzzer 1000 Hz** berbunyi, dan LCD berkedip `BAHAYA!`.
- **Narasi**:
  > *"Ketiga sensor dikendalikan oleh satu ESP32 menggunakan jadwal TDMA round-robin 120 milidetik agar gelombang suara antar-sensor tidak saling mengganggu. Ketika air melimpas dari Zona 1 menuju pelimpah S2 dan dataran pemukiman S3, aktuator peringatan dini merespons seketika secara non-blocking."*

### Segmen 3 — Live Digital Twin 3D, Prediksi LSTM & Panel Propagasi Datar (`01:15 – 02:10`)
- **Visual (Shot)**: Screen recording dashboard `http://localhost:3000`:
  1. Putar perlahan **Digital Twin 3D 3-Zona** dengan mouse untuk memperlihatkan kenaikan fluida di tangki hulu, aliran ke pelimpah, dan genangan datar mendekati rumah pemukiman di `S3`.
  2. Sorot **3-Sensor Hydrograph & LSTM AI Forecast** (garis biru `S1`, teal `S2`, jingga `S3`, serta proyeksi ungu putus-putus + pita kepercayaan 95% + badge `ETTF`).
  3. Sorot **Panel Prediksi Propagasi Luapan Datar (Manning + Cross-Correlation)**: tunjukkan angka live **Kecepatan Luapan Datar (`cm/dtk`)**, **Prediksi Jarak Genangan (`cm` / `m`)**, **Obs S1→S2**, serta ETA ke `S2` dan `S3`.
- **Narasi**:
  > *"Data telemetri langsung diproses oleh backend bahasa Go secara in-process. Model LSTM kami memproyeksikan ketinggian air 30 langkah ke depan beserta ETTF dengan latensi inferensi hanya 0,127 milidetik. Bersamaan dengan itu, mesin hidraulika Manning dan Time-of-Flight S1 ke S2 menghitung seberapa cepat air merambat di bidang datar dan membatasi estimasi jarak genangannya ke pemukiman hilir."*

### Segmen 4 — GenAI Sitrep Advisor & Penutup (`02:10 – 02:50`)
- **Visual (Shot)**: Klik tombol **"Perbarui Sitrep"** di **GenAI Situational Report Advisor**, klik salah satu chip pertanyaan di **Asisten Dialog Taktis** (*"Seberapa cepat luapan datar & sejauh apa jaraknya?"*), dan klik **"Salin Broadcast Warga"**. Tutup dengan menampilkan `Laporan` & `Artikel` yang sudah terkompilasi rapi.
- **Narasi**:
  > *"Terakhir, Sitrep Advisor otomatis menyintesis seluruh angka sensor, kecepatan aliran, dan SOP mitigasi berstandar BNPB/BPBD beserta draf siaran cepat WhatsApp siap kirim ke warga. Demikian demonstrasi inovasi Smart Flood 3-Sensor dari tim kami, terima kasih!"*

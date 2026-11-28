# Panduan Wiring Pinout, Kalibrasi Fisik & Setup Koneksi Smart Flood

Panduan ini berisi langkah operasional standar (SOP) untuk merakit rangkaian 3-sensor, melakukan kalibrasi akurasi jarak HC-SR04 terhadap penggaris/mistar ukur, menangani zona buta ultrasonik, serta menghubungkan ESP32 ke backend Go dan dashboard Next.js.

---

## 1. Kalibrasi Akurasi Sensor Ultrasonik (Mistar Ukur vs HC-SR04)

Sebelum pengujian aliran penuh, setiap kanal ultrasonik (`S1`, `S2`, `S3`) wajib dikalibrasi secara berurutan pada suhu ruang:

### Langkah Kalibrasi
1. Siapkan wadah uji kosong (`depthCm = 100` cm atau sesuaikan dengan tangki akrilik yang dipakai) serta tempelkan mistar ukur vertikal tepat di dinding kaca depan.
2. Pasang sensor `S1`, `S2`, dan `S3` sejajar tegak lurus menghadap bidang datar pantul di bawahnya.
3. Hubungkan ESP32 via kabel USB ke laptop, buka **Arduino IDE → Serial Monitor (`115200 baud`)**.
4. Catat pembacaan jarak mentah `distanceCm` terhadap tinggi air nyata (atau papan pantul datar pada ketinggian terukur `20 cm`, `40 cm`, `60 cm`, `80 cm`).
5. **Menentukan `SensorHeightCm` (`T_ref`)**:
   - Ukur tinggi tepat antara permukaan transduser HC-SR04 ke dasar masing-masing zona (`S1`: dasar tangki utama, `S2`: dasar saluran pelimpah, `S3`: lantai dataran hilir).
   - Masukkan nilai tersebut ke konstanta `TINGGI_REFERENSI_CM[3]` pada [esp32/smart_flood_esp32.ino](../esp32/smart_flood_esp32.ino) serta di menu dashboard **Hardware & Pengaturan (`sensorHeightCm`)**.
6. **Penanganan Zona Buta (`<= 2.0 cm`)**:
   - Sensor HC-SR04 tidak mampu membedakan waktu pantul di bawah ~2 cm (*dead-zone*). Apabila jarak udara mengecil hingga `<= 2.0 cm` (muka air menyentuh puncak tangki), firmware dan backend Go otomatis mengunci bacaan ke kapasitas penuh aman (`waterLevelCm = sensorHeightCm`) agar alarm `BAHAYA` tidak tiba-tiba berubah menjadi `SENSOR ERROR`.

### Tabel Verifikasi Kalibrasi Lapangan/Lab (Templat Catatan Pengujian)
| Titik Uji Nyata (Mistar) | Jarak Terukur `distanceCm` | Tinggi Air `waterLevelCm` | Selisih Galat (`|Δh|`) | Status Terbaca |
|--------------------------|---------------------------|---------------------------|----------------------|----------------|
| 0 cm (Kosong) | ~100,0 cm | 0,0 cm | ... cm | `SAFE` |
| 25 cm | ~75,0 cm | 25,0 cm | ... cm | `SAFE` |
| 50 cm (Ambang Siaga) | ~50,0 cm | 50,0 cm | ... cm | `WARNING` |
| 70 cm (Bibir Tanggul) | ~30,0 cm | 70,0 cm | ... cm | `WARNING` (Siap Limpas) |
| 80 cm (Ambang Bahaya) | ~20,0 cm | 80,0 cm | ... cm | `DANGER` + Buzzer |

---

## 2. Setup Koneksi Wi-Fi, IPv4 Backend & MQTT

Agar data dari ESP32 masuk ke dashboard web secara mulus:

1. **Pastikan Wi-Fi 2,4 GHz**: ESP32 **tidak mendukung Wi-Fi 5 GHz**. Gunakan hotspot HP 2,4 GHz atau SSID router tanpa akhiran `_5G`.
2. **Cari IPv4 Laptop**:
   - **macOS / Linux**: jalankan `ipconfig getifaddr en0` (atau `ifconfig | grep "inet "`).
   - **Windows**: jalankan `ipconfig` dan salin baris **IPv4 Address** (contoh: `192.168.1.8`).
3. **Edit [esp32/smart_flood_esp32.ino](../esp32/smart_flood_esp32.ino)**:
   ```cpp
   const char* WIFI_SSID     = "NAMA_WIFI_24GHZ";
   const char* WIFI_PASSWORD = "PASSWORD_WIFI";
   const char* BACKEND_URL   = "http://192.168.1.8:8080/api/readings";
   ```
4. **Pastikan Port 8080 Terbuka & Menjalankan Backend**:
   ```bash
   cd backend && DEMO_MODE=false PORT=8080 FRONTEND_URL=http://localhost:3000 go run ./cmd/server/main.go
   ```
5. **Kalibrasi Spasial di Dashboard**:
   Buka `http://localhost:3000` → tab **Hardware & Pengaturan** → sesuaikan `Jarak S1 → S2` (`L12`), `Jarak S2 → S3` (`L23`), `Bibir Tanggul (%)`, `Kemiringan S0`, dan `Manning n` sesuai ukuran rig akrilik/lokasi pemasangan nyata.

---

## 3. Checklist Troubleshooting Cepat

| Gejala | Akar Masalah Umum | Solusi Cepat |
|--------|-------------------|--------------|
| Bacaan LCD `ERR SENSOR S1!` | Kabel `TRIG`/`ECHO` longgar atau catu HC-SR04 kurang dari `5V` | Pastikan kaki `VCC` HC-SR04 tersambung ke pin `5V`/`VIN` ESP32 (bukan `3.3V`) |
| Angka `S2`/`S3` melompat acak saat berdekatan | Gema ultrasonik saling bertabrakan bila TDMA dimatikan | Pertahankan `TDMA_SENSOR_INTERVAL = 120` ms di firmware dan pasang sekat tipis antar zona |
| ESP32 `HTTP error: -1` | Beda subnet Wi-Fi atau Firewall Windows/macOS memblokir port `8080` | Pastikan laptop & ESP32 di Wi-Fi sama; izinkan `go` di Firewall |
| Wi-Fi terus gagal konek | Jaringan bertipe `5 GHz` atau password salah | Ubah AP hotspot ke pita `2.4 GHz` |

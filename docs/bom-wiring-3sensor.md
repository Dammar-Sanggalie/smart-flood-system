# Panduan Rancangan Prototipe 3-Sensor Spasio-Temporal & BOM

Dokumen ini menjelaskan rancangan perangkat keras prototipe **3-Sensor Hydro-Spillover & Flood Runout Array** menggunakan **1 papan ESP32 DevKit-C V4** agar mudah dibangun, murah untuk skala praktikum kuliah IoT, dan mampu mengukur kecepatan rambat serta jarak genangan air pada bidang datar secara nyata.

---

## 1. Konsep Penempatan 3 Sensor (3 Lokasi Berjarak Terkalibrasi)

```
 [Zona 1: Hulu / S1] ──(Pelimpah / Weir)──► [Zona 2: Tengah / S2] ──────► [Zona 3: Dataran Hilir / S3]
   Tangki tampung                           Saluran datar pelimpasan      Lantai datar pemukiman
   Jarak awal = 0 cm                        L_12 = 40 cm (konfigurabel)   L_23 = 50 cm (total 90 cm)
   TRIG=5, ECHO=18                          TRIG=19, ECHO=23              TRIG=16, ECHO=17
```

Keunggulan sistem 3 titik dibanding sistem 1 titik konvensional:
1. **Deteksi Luapan Awal ($S_1 \to S_2$)**: Saat tinggi air $h_1$ melampaui ambang sekat pelimpah (*spillway crest*), air mulai masuk ke saluran datar $S_2$. Selisih waktu naiknya sinyal $S_1$ ke $S_2$ ($\Delta t_{12}$) menghasilkan kecepatan gelombang banjir terukur langsung: $v_{12} = L_{12} / \Delta t_{12}$.
2. **Prediksi Luapan Datar & Jarak Jangkauan ($R_{\text{spread}}$)**: Sebelum air mencapai $S_2$ maupun $S_3$, model LSTM membaca tren kenaikan $h_1(t)$ dan dipadukan dengan persamaan hidrolika pelimpah ambang lebar + aliran terbuka **Manning** untuk menghitung kecepatan aliran pada bidang datar serta jarak maksimum genangan air.
3. **Verifikasi Dampak Hilir ($S_3$)**: Sensor ke-3 pada ujung dataran datar memastikan akurasi model (*closed-loop verification*) dan otomatis memicu status bahaya penuh bila genangan menyentuh kawasan hilir.

---

## 2. Daftar Komponen (Bill of Materials / BOM)

| No | Komponen | Jumlah | Fungsi | Estimasi Harga (Rp) |
|----|----------|--------|--------|---------------------|
| 1 | ESP32 DevKit-C V4 (38-pin) | 1 | Mikrokontroler utama + Wi-Fi + TDMA scheduler | 55.000 |
| 2 | Sensor Ultrasonik HC-SR04 | 3 | Pengukuran non-kontak 3 zona ($S_1$, $S_2$, $S_3$) | 45.000 (@15.000) |
| 3 | LCD 16x2 + Modul I2C (0x27) | 1 | Tampilan lokal multi-zona real-time | 28.000 |
| 4 | Buzzer Aktif 5V + Transistor/Res | 1 | Alarm audio saat status DANGER / genangan S3 | 6.000 |
| 5 | LED 5 mm (1 Hijau, 1 Kuning, 3 Merah) + 5x 220Ω | 5 | Indikator visual status & animasi peringatan | 5.000 |
| 6 | Breadboard 830 titik + Kabel Jumper M-M / M-F | 1 set | Jalur distribusi daya & sinyal GPIO | 25.000 |
| 7 | Wadah Uji Akrilik / Boks Kontainer Bening 3-Kompartemen | 1 set | Miniatur tangki hulu + sekat tanggul + tray dataran | 65.000 |
| 8 | Kabel Micro-USB / USB-C + Adaptor 5V 2A | 1 | Catu daya stabil | 25.000 |
| **Total** | | | **Paket Prototipe Lengkap 3-Sensor** | **~Rp 254.000** |

> [!TIP]
> Untuk penerapan di luar ruangan / selokan nyata, modul `HC-SR04` cukup diganti menjadi sensor ultrasonik kedap air tipe `JSN-SR04T` atau `AJ-SR04M` dengan pin GPIO dan skrip firmware yang identik!

---

## 3. Pemetaan Pin ESP32 (Bebas Konflik & TDMA Anti-Crosstalk)

Seluruh 3 sensor berbagi satu mikrokontroler tanpa bentrok pin *boot-strapping* maupun *ADC2/WiFi*:

| Modul | Pin Modul | Pin ESP32 | Catatan Teknis |
|-------|-----------|-----------|----------------|
| **Sensor S1 (Hulu)** | `TRIG` / `ECHO` | `GPIO 5` / `GPIO 18` | Slot TDMA #0 (`t = 0 ms`) |
| **Sensor S2 (Pelimpah)** | `TRIG` / `ECHO` | `GPIO 19` / `GPIO 23` | Slot TDMA #1 (`t = 120 ms`) |
| **Sensor S3 (Dataran Hilir)** | `TRIG` / `ECHO` | `GPIO 16` / `GPIO 17` | Slot TDMA #2 (`t = 240 ms`) |
| **LCD I2C 16x2** | `SDA` / `SCL` | `GPIO 21` / `GPIO 22` | Bus I2C 100 kHz |
| **LED Status** | Hijau / Kuning / Merah 1–3 | `GPIO 25, 26, 27, 33, 32` | Aktif HIGH via resistor 220Ω |
| **Buzzer Alarm** | `+` (Signal) | `GPIO 14` | PWM `tone(1000 Hz)` saat Bahaya |

### Mengapa Menggunakan TDMA (*Time-Division Multiple Access*) `120 ms`?
Bila ketiga HC-SR04 dipicu bersamaan, gema pantulan $40\text{ kHz}$ dari sensor $S_1$ akan tertangkap oleh $S_2$ atau $S_3$ (*acoustic crosstalk*), menghasilkan angka acak. Dengan menembakkan satu sensor setiap `120 ms` (siklus penuh `360 ms`), gelombang suara memiliki waktu `120 ms` (> 40 meter lintasan suara di udara) untuk meredam sempurna sebelum sensor berikutnya memancarkan pulsa.

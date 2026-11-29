#import "/template/components.typ": *

= Penutup

== Kesimpulan

Berdasarkan perancangan, implementasi kode sumber lintas perangkat keras hingga antarmuka web, serta pengujian empiris pada sistem *Smart Flood Early Warning System Berbasis Array 3-Sensor Spasio-Temporal*, diperoleh kesimpulan berikut:
1. *Inovasi Array 3-Sensor TDMA yang Ekonomis & Bebas Crosstalk*: Penambahan dua sensor ultrasonik HC-SR04 (`S2/B` dan `S3/C`) pada satu papan ESP32 melalui penjadwalan *round-robin* TDMA `60–150 ms` berhasil memantau tiga zona lokasi atau wadah berbeda dengan biaya total ±Rp 254.000, bebas gema silang, tahan pin `ECHO` macet, serta mendukung komunikasi ganda HTTP POST maupun MQTT (`broker.emqx.io`).
2. *Prediksi Kecepatan Luapan Datar & Jarak Jangkauan Genangan*: Integrasi model *Deep Learning* LSTM tersemat dengan persamaan pelimpah ambang lebar, aliran terbuka Manning, serta estimator celeritas empiris `S1→S2` pada peladen Go mampu menghitung kecepatan rambat air di bidang datar ($v_"efektif"$), estimasi jarak penyebaran banjir ($R_"spread"$), serta ETA kedatangan gelombang di sektor tengah (`S2`) dan pemukiman hilir (`S3`).
3. *Kinerja Komputasi In-Process & Kualitas Akurasi Terverifikasi*: Model LSTM mencapai akurasi set uji $"RMSE" = 4,45$ cm, $"MAE" = 2,73$ cm, $R^2 = 0,9537$, serta cakupan empiris pita kepercayaan 95% sebesar $94,67%$. Eksekusi gabungan inferensi LSTM dan analitik spasial di Go tercatat hanya membutuhkan rata-rata $0,177$ ms per siklus (`177.082 ns/op`).
4. *Keandalan Integrasi End-to-End & Dashboard Modern*: Seluruh $17$ pengujian unit otomatis backend Go (`13` paket `calculation`, `3` paket `ai`, `1` paket `service` dual-schema 5 skenario) serta kompilasi produksi Next.js 14 (*shadcn/ui + 3-Chamber Aquarium 3D Twin* + preset kalibrasi 1-klik) lolos $100%$ tanpa galat, dengan slot uji demo langsung dan evaluasi dosen disiapkan pada Sub-bab 4.6 untuk dilengkapi usai presentasi.

== Saran

1. *Pencatatan Uji Kalibrasi Fisik Usai Presentasi*: Mengisi tabel verifikasi jarak sensor terhadap mistar ukur (@tbl-uji-demo-live) serta foto demo live (@gbr-dashboard-live) menggunakan wadah maket `30 cm` atau rig akrilik `100 cm` dan merekam masukan Bapak Dosen pada @tbl-evaluasi-dosen sebelum pengumpulan berkas final.
2. *Penggantian Transduser Kedap Air untuk Penerapan Sungai*: Menggunakan modul ultrasonik tahan air (seperti `JSN-SR04T`) disertai kompensasi temperatur `DS18B20` saat menaruh simpul sensor `S1`, `S2`, dan `S3` secara terpisah di saluran drainase terbuka.
3. *Konektivitas Multi-Node Nirkabel untuk Jarak Ratusan Meter*: Pada implementasi lapangan skala luas di mana jarak `S1→S2→S3` mencapai ratusan meter, komunikasi tiap node sensor dapat menggunakan modul telemetri LoRa atau Wi-Fi Mesh menuju satu topik MQTT terpusat tanpa mengubah logika analitik pada peladen Go.

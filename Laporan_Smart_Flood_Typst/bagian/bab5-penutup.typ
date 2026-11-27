#import "/template/components.typ": *

= Penutup

== Kesimpulan

Berdasarkan perancangan, implementasi kode sumber lintas perangkat keras hingga antarmuka web, serta pengujian empiris pada sistem *Smart Flood Early Warning System Berbasis Array 3-Sensor Spasio-Temporal*, diperoleh kesimpulan berikut:
1. *Inovasi Array 3-Sensor TDMA yang Ekonomis & Bebas Crosstalk*: Penambahan dua sensor ultrasonik HC-SR04 (`S2` di Pelimpah dan `S3` di Dataran Hilir) pada satu papan ESP32 melalui penjadwalan *round-robin* TDMA `120 ms` berhasil memantau tiga zona lokasi berbeda dengan tambahan biaya minimal serta bebas interferensi gema silang.
2. *Prediksi Kecepatan Luapan Datar & Jarak Jangkauan Genangan*: Integrasi model *Deep Learning* LSTM tersemat dengan persamaan pelimpah ambang lebar, aliran terbuka Manning, serta estimator celeritas empiris `S1→S2` pada peladen Go mampu menghitung kecepatan rambat air di bidang datar ($v_"efektif"$), estimasi jarak penyebaran banjir ($R_"spread"$), serta ETA kedatangan gelombang di sektor tengah (`S2`) dan pemukiman hilir (`S3`).
3. *Kinerja Komputasi In-Process & Kualitas Akurasi Terverifikasi*: Model LSTM mencapai akurasi set uji $"RMSE" = 4,45$ cm, $"MAE" = 2,73$ cm, $R^2 = 0,9537$, serta cakupan empiris pita kepercayaan 95% sebesar $94,67%$. Eksekusi gabungan inferensi LSTM dan analitik spasial di Go hanya membutuhkan waktu rata-rata $0,127$ ms per siklus (`127.203 ns/op`).
4. *Keandalan Integrasi End-to-End*: Seluruh $16$ skenario uji otomatis pada backend Go (`13/13` paket `calculation`, `3/3` paket `ai`) serta kompilasi produksi antarmuka Next.js 14 3-Zona berhasil lolos $100%$ tanpa galat.

== Saran

1. *Pengujian Kalibrasi Aliran Fisik pada Wadah Akrilik 3-Zona*: Melakukan percobaan tuangan debit air terukur di laboratorium pada tanggul pelimpah skala akrilik guna mencocokkan nilai koefisien kekasaran Manning $n$ dan kemiringan $S_0$ dengan waktu tempuh nyata air dari `S1` menuju `S2` dan `S3`.
2. *Penggantian Transduser Kedap Air untuk Penerapan Sungai*: Menggunakan modul ultrasonik tahan air (seperti `JSN-SR04T`) disertai kompensasi temperatur `DS18B20` saat menaruh simpul sensor `S1`, `S2`, dan `S3` secara terpisah di saluran drainase terbuka.
3. *Konektivitas Multi-Node Nirkabel untuk Jarak Ratusan Meter*: Pada implementasi lapangan skala luas di mana jarak `S1→S2→S3` mencapai ratusan meter, komunikasi tiap node sensor dapat menggunakan modul telemetri LoRa atau Wi-Fi Mesh menuju satu topik MQTT terpusat tanpa mengubah logika analitik pada peladen Go.

#import "/template/components.typ": *

= Penutup

== Kesimpulan

Berdasarkan perancangan, implementasi kode sumber, pelatihan model kecerdasan buatan, dan pengujian menyeluruh yang telah dilakukan pada proyek _Smart Flood Early Warning System_, dapat disimpulkan hal-hal berikut:

1. *Keandalan Akuisisi & Peringatan Tepi Non-Blocking*: Rangkaian prototipe berbasis ESP32 DevKit-C V4 dan sensor HC-SR04 berhasil mengukur elevasi muka air pada wadah uji $100$ cm secara nir-sentuh. Penjadwalan waktu mandiri `millis()` menjamin animasi strobo 3 LED merah ($100$ ms), penampil LCD 16×2 ($150$ ms), buzzer alarm $1000$ Hz, serta transmisi telemetri HTTP POST ($2000$ ms) berjalan mulus tanpa _freezing_.
2. *Efisiensi Backend Go & Inferensi LSTM In-Process*: Peladen mikro Go berhasil memproses payload sensor melalui jalur ganda (HTTP REST dan MQTT), menyimpannya ke SQLite WAL, dan memancarkan event waktu-nyata ke antarmuka web via _Server-Sent Events_ (SSE). Model LSTM (`hidden=32, window=30, horizon=30`) yang dilatih menggunakan algoritma BPTT dan optimasi Adam mencapai akurasi uji *overall* $"RMSE" = 4,45$ cm, $"MAE" = 2,73$ cm, $R^2 = 0,9537$ (dengan akurasi horizon dekat *step +8* $"RMSE" = 2,13$ cm dan $R^2 = 0,9895$) serta cakupan empiris interval kepercayaan 95% sebesar $94,67%$. Ketika dijalankan _in-process_ pada Go, inferensi beserta perhitungan $d h slash d t$ dan ETTF hanya memerlukan waktu rata-rata $0,124$ ms ($124.094$ ns/op).
3. *Integrasi Dashboard Digital Twin 3D & Sitrep Advisor*: Aplikasi web Next.js 14 menampilkan kembar digital reservoir balok kaca 3D optik dengan riak permukaan dinamis, grafik hidrograf yang memadukan kurva historis dan proyeksi LSTM beserta pita kepercayaan 95%, serta panel *Sitrep Advisor* dan asisten dialog taktis yang memangkas waktu pembuatan laporan siaga darurat hingga skala milidetik.
4. *Validasi Pengujian Otomatis*: Seluruh 12 skenario pengujian unit pada paket `calculation` dan `ai` di Go maupun kompilasi produksi TypeScript/Next.js 14 lolos $100%$ tanpa galat.

== Saran

Untuk pengembangan penelitian dan implementasi lanjutan di lapangan, beberapa saran teknis yang diajukan meliputi:
1. *Penggunaan Sensor Tahan Cuaca & Kompensasi Suhu*: Mengganti HC-SR04 standar dengan transduser ultrasonik kedap air (seperti JSN-SR04T atau A02YYUW) disertai sensor suhu DS18B20 agar laju rambat suara dikompensasi otomatis terhadap perubahan temperatur lingkungan luar ruang.
2. *Kalibrasi Model AI pada Data Aliran Sungai Nyata*: Melatih ulang bobot `lstm_weights.json` menggunakan rangkaian data historis elevasi Pos Duga Air (AWLR) sungai atau saluran drainase kota sebenarnya guna memvalidasi horizon prediksi jangka menengah $15$–$60$ menit di lapangan.
3. *Kemandirian Daya & Kanal Notifikasi Eksternal*: Memasang sistem panel surya dengan baterai LiFePO4 serta menghubungkan endpoint `/api/sitrep` ke *webhook* bot Telegram atau WhatsApp Gateway resmi untuk siaran darurat otomatis tanpa intervensi operator.

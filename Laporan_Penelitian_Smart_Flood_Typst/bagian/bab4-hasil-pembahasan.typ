#import "/template/components.typ": *
#import "/config/gambar.typ": *

= Hasil dan Pembahasan

== Realisasi Prototipe Perangkat Keras Fisik

Perakitan purwarupa fisik telah dilaksanakan menggunakan mikrokontroler ESP32 DevKit-C V4, transduser ultrasonik HC-SR04, modul LCD 16×2 I2C, lima unit LED indikator (`GPIO 25, 26, 27, 33, 32`), dan buzzer piezoelektrik (`GPIO 14`) pada _breadboard_ $400$ titik yang dipasang di atas wadah uji referensi laboratorium (@gbr-hardware-fisik). Penempatan sensor di tepi atas wadah menghasilkan garis pandang akustik tegak lurus terhadap permukaan air sekaligus melindungi seluruh modul elektronik dari percikan cairan.

#figure(
  image(fig-hardware, width: 76%),
  caption: [Realisasi perakitan unit prototipe perangkat keras fisik di meja uji laboratorium],
) <gbr-hardware-fisik>

== Hasil Pengujian Mesin Status (FSM) dan Eksekusi Non-Blocking

Logika transisi status bahaya pada _firmware_ ESP32 diuji pada kondisi ketinggian air normal, siaga, bahaya kritis, serta kondisi kabel sensor terlepas. Pengukuran jarak menggunakan persamaan waktu tempuh ultrasonik menghasilkan respon aktuator lokal sesuai matriks pada @tbl-fsm. Pada kondisi `DANGER` ($h_("air") >= 80,0$ cm), tiga LED merah menjalankan pola pancaran bergantian setiap $100$ ms sementara layar LCD memperbarui strobo karakter penuh `ASCII 255` setiap $150$ ms bersamaan dengan pengiriman payload HTTP POST setiap $2000$ ms tanpa terjadinya pembekuan program (*zero delay blocking*).

#figure(
  tabel(
    (0.9fr, 1.1fr, 1fr, 1.2fr, 0.9fr),
    ("Status", "Syarat Ketinggian", "Indikator LED", "Animasi Khusus", "Buzzer"),
    [SAFE (Aman)], [$h_("air") < 50.0$ cm], [Hijau: AKTIF \ Lainnya: MATI], [Penerangan statis normal], [Mati (_silent_)],
    [WARNING (Siaga)], [$50.0 <= h_("air") < 80.0$ cm], [Kuning: AKTIF \ Lainnya: MATI], [Penerangan statis siaga], [Mati (_silent_)],
    [DANGER (Bahaya)], [$h_("air") >= 80.0$ cm], [3 LED Merah beranimasi], [Pancaran lari dari tengah ($100$ ms)], [Aktif konstan $1000$ Hz],
    [SENSOR ERROR], [Sensor invalid / gema hilang], [3 LED Merah AKTIF], [Ketiga LED merah menyala diam], [Mati (_silent_)],
  ),
  caption: [Matriks respons status bahaya FSM dan perilaku aktuator terverifikasi],
  kind: table,
) <tbl-fsm>

== Hasil Pelatihan dan Evaluasi Model Deep Learning LSTM

Skrip pelatihan `ai/train_lstm.py` melatih model jaringan saraf berulang LSTM (`hidden=32`, jendela input $N = 30$, horizon proyeksi $K = 30$ langkah) terhadap total $3.940$ sekuens hidrograf yang terbagi atas $2.758$ data latih ($70%$), $591$ data validasi ($15%$), dan $591$ data uji terpisah (*held-out test set*, $15%$). Pelatihan selama $80$ *epoch* menggunakan optimasi Adam dan BPTT selesai dalam waktu $18,28$ detik dan menunjukkan konvergensi stabil tanpa gejala *overfitting*, di mana RMSE validasi menurun dari $18,37$ cm pada epoch ke-1 menjadi sekitar $4,70$ cm pada epoch ke-70 (@gbr-lstm-loss).

#figure(
  image(fig-lstm-loss, width: 84%),
  caption: [Kurva konvergensi pelatihan dan validasi model LSTM selama 80 epoch],
) <gbr-lstm-loss>

Evaluasi kuantitatif pada $591$ sekuens himpunan uji dirangkum pada @tbl-eval-lstm, sementara perbandingan visual lintasan prediksi terhadap nilai aktual pada skenario lonjakan cepat (*surge*) dan siklus dinamis ditampilkan pada @gbr-lstm-eval.

#figure(
  tabel(
    (1.5fr, 0.8fr, 0.8fr, 0.8fr, 1.3fr),
    ("Horizon Evaluasi Uji", "RMSE (cm)", "MAE (cm)", "R² Score", "Catatan Karakteristik"),
    [Horizon Dekat (*Step +8*)], [2,13], [1,52], [0,9895], [Akurasi sangat presisi untuk peringatan awal seketika],
    [Horizon Menengah (*Step +15*)], [3,75], [2,66], [0,9668], [Mendukung penghitungan tren laju $d h slash d t$ & ETTF],
    [Horizon Jauh (*Step +30*)], [7,62], [5,23], [0,8622], [Variabilitas meningkat, terkawal pita 95% CI],
    [*Keseluruhan (*All 30 Steps*) *], [*4,45*], [*2,73*], [*0,9537*], [*Cakupan empiris 95% PI = 94,67%*],
  ),
  caption: [Hasil evaluasi akurasi model LSTM pada himpunan data uji (591 sekuens)],
  kind: table,
) <tbl-eval-lstm>

#figure(
  image(fig-lstm-eval, width: 92%),
  caption: [Evaluasi prediksi multi-horizon LSTM dengan interval kepercayaan 95% pada himpunan uji],
) <gbr-lstm-eval>

Pembahasan hasil evaluasi @tbl-eval-lstm menunjukkan bahwa error prediksi bertambah seiring menjauhnya horizon (RMSE dari $2,13$ cm pada *step +8* ke $7,62$ cm pada *step +30*), yang merupakan sifat alami deret waktu stokastik akibat akumulasi ketidakpastian dinamika aliran. Namun, cakupan empiris pita kepercayaan $95%$ (*prediction interval*) mencapai $94,67%$, membuktikan kalibrasi batas atas dan bawah $plus.minus 1.96 dot sigma_k$ berjalan sangat akurat sesuai ekspektasi statistik $95%$.

== Hasil Uji Unit, Benchmark Backend Go, dan Build Frontend

Seluruh modul logika kalkulasi air (`backend/internal/calculation`), inferensi AI in-process (`backend/internal/ai`), serta kompilasi antarmuka web Next.js 14 diuji secara otomatis setelah integrasi akhir. Rangkuman hasil pengujian dan *benchmark* sistem tersaji pada @tbl-hasil-uji-sistem.

#figure(
  {
    set text(size: 9.5pt)
    set table(inset: 4.5pt)
    tabel(
      (1.15fr, 1.85fr, 1.2fr),
      ("Komponen / Paket Uji", "Skenario / Perintah Uji", "Hasil Pengujian Nyata"),
      [Kalkulasi Air Go (`calculation`)], [`go test ./internal/calculation/... -v` ($10$ skenario uji termasuk batas 0, negatif, NaN/Inf, clamp, threshold)], [*10/10 PASS* (waktu eksekusi $0,342$ s)],
      [Layanan AI Go (`ai`)], [`go test ./internal/ai/... -v` \ (`TestLSTMModelLoadAndPredict`, \ `TestSitrepAndChatGrounded`)], [*2/2 PASS* (validasi orde CI, ETTF, Sitrep & QA)],
      [Benchmark Inferensi LSTM Go], [`go test -bench=BenchmarkLSTMInference` \ ($9.535$ iterasi pada prosesor Apple M1)], [*0,124 ms/op* ($124.094$ ns/op), jauh di bawah target $< 1.000$ ms],
      [Kompilasi Frontend Next.js], [`npm run build` (Next.js 14.2.5 + TypeScript check + static prerendering)], [*Compiled & Linted OK* (route `/` = $135$ kB, JS = $222$ kB)],
    )
  },
  caption: [Rekapitulasi hasil pengujian unit, benchmark inferensi AI, dan build antarmuka web],
  kind: table,
) <tbl-hasil-uji-sistem>

Kecepatan inferensi $0,124$ ms per siklus pada peladen Go membuktikan keunggulan penyematan bobot jaringan saraf secara _in-process_ (`//go:embed lstm_weights.json`): sistem tidak mengalami beban latensi komunikasi antarproses (*IPC/HTTP overhead*) maupun ketergantungan *runtime* berat, sehingga setiap pembacaan baru tiap $2$ detik langsung diikuti pembaruan kurva proyeksi LSTM dan estimasi ETTF via SSE.

== Integrasi Antarmuka Web Dashboard Terpadu

Antarmuka web `http://localhost:3000` mengintegrasikan seluruh subsistem ke dalam tata letak progresif dengan kanvas terang (`#f8fafc`):
1. *Digital Twin 3D Reservoir (`TankScene.tsx`)*: Menampilkan ruang tangki balok kaca transparan skala metrik dengan pancaran berkas ultrasonik visual dan fluida dinamis berombak sesuai laju perubahan air.
2. *Grafik Hidrograf & Proyeksi LSTM (`WaterLevelChart.tsx`)*: Menggabungkan kurva telemetri aktual (garis biru solid), lintasan prediksi LSTM 30 langkah (garis ungu putus-putus), area pita kepercayaan 95%, serta bar ringkasan $d h slash d t$ dan status ETTF.
3. *Konsol GenAI Sitrep & Asisten AI (`AISitrepConsole.tsx`)*: Menyajikan laporan darurat berstandar BNPB/BPBD lengkap dengan daftar SOP, draf pesan siap salin untuk siaran cepat WhatsApp warga, serta kotak dialog tanya-jawab taktis operator.

Tampilan menyeluruh antarmuka web terpadu ditunjukkan pada @gbr-dashboard-live.

#figure(
  placeholder-gambar(
    label: "TANGKAPAN LAYAR ANTARMUKA WEB DASHBOARD TERPADU (LIVE AI + 3D TWIN)",
    petunjuk: "Aktifkan remote debugging Chrome (chrome://inspect/#remote-debugging) atau simpan tangkapan layar aplikasi web dari http://localhost:3000 (menampilkan 3D Twin, Grafik LSTM + 95% CI, dan Konsol Sitrep AI).",
    file-target: "figure/dashboard-ai-live.png",
    tinggi: 6.2cm,
  ),
  caption: [Antarmuka web dashboard Next.js 14 dengan Digital Twin 3D, proyeksi LSTM, dan konsol Sitrep AI],
) <gbr-dashboard-live>

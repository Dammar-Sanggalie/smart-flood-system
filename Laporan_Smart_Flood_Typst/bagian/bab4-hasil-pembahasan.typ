#import "/template/components.typ": *
#import "/config/gambar.typ": *

= Hasil dan Pembahasan

== Realisasi Perangkat Keras & Validasi Rancangan 3-Sensor

Dasar perakitan perangkat keras telah dibuktikan secara fisik menggunakan papan ESP32 DevKit-C V4, sensor HC-SR04, modul LCD 16×2 I2C, lima unit LED indikator, serta buzzer piezoelektrik pada _breadboard_ ($400$ titik) di atas wadah uji referensi (@gbr-hardware-fisik). Arsitektur perluasan 3-sensor pada `esp32/smart_flood_esp32.ino` mempertahankan pin dasar `S1` (`GPIO 5/18`) dan menambahkan `S2` (`GPIO 19/23`) serta `S3` (`GPIO 16/17`) melalui jadwal round-robin TDMA `120 ms` tanpa konflik bus I2C ataupun pin *boot*.

#figure(
  image(fig-hardware, width: 74%),
  caption: [Realisasi awal perangkat keras fisik ESP32 + 1 sensor di meja uji yang dikembangkan menjadi array 3-sensor],
) <gbr-hardware-fisik>

== Matriks Pengujian Mesin Status Multi-Zona (FSM)

Matriks respons aktuator pada perangkat keras ESP32 3-sensor dievaluasi terhadap kondisi lintas zona (`S1` Hulu, `S2` Pelimpah, dan `S3` Dataran Hilir), menghasilkan pemetaan status keselamatan terpadu pada @tbl-fsm. Keberadaan sensor `S3` memastikan alarm darurat tetap menyala walaupun permukaan di hulu mulai berangsur turun sementara air genangan masih merendam dataran hilir.

#figure(
  {
    set text(size: 9.5pt)
    set table(inset: 4.5pt)
    tabel(
      (0.9fr, 1.35fr, 1fr, 1.15fr, 0.85fr),
      ("Status", "Syarat Ketinggian Multi-Zona", "Indikator LED", "Tampilan LCD 16×2", "Buzzer"),
      [SAFE (Aman)], [$h_1 < 50$ cm, $h_2 < 3$ cm, $h_3 < 5$ cm], [Hijau: AKTIF], [`1:XX 2:0 3:0 cm` (`AMAN`)], [Mati (_silent_)],
      [WARNING (Siaga)], [$50 <= h_1 < 80$ cm atau $h_2 >= 3$ cm], [Kuning: AKTIF], [Rotasi tinggi S1/S2/S3 (`SIAGA`)], [Mati (_silent_)],
      [DANGER (Bahaya)], [$h_1 >= 80$ cm atau $h_3 >= 5$ cm], [3 LED Merah lari ($100$ ms)], [Strobo blok `BAHAYA!` berkedip], [Konstan $1000$ Hz],
      [SENSOR ERROR], [Gema `S1` hilang / timeout], [3 LED Merah diam], [`ERR SENSOR S1!`], [Mati (_silent_)],
    )
  },
  caption: [Matriks keputusan status bahaya multi-zona pada firmware 3-sensor TDMA],
  kind: table,
) <tbl-fsm>

== Hasil Pelatihan Model LSTM & Perhitungan Hidraulika Spasial

Model jaringan saraf LSTM (`hidden=32, window=30, horizon=30`) yang dilatih dengan algoritma BPTT dan optimasi Adam pada $3.940$ sekuens hidrograf selesai dalam waktu $18,28$ detik dan menunjukkan konvergensi mulus (@gbr-lstm-loss). Hasil evaluasi kuantitatif pada $591$ data uji terpisah tersaji pada @tbl-eval-lstm serta divisualisasikan pada @gbr-lstm-eval.

#figure(
  image(fig-lstm-loss, width: 82%),
  caption: [Kurva penurunan RMSE pelatihan dan validasi model LSTM selama 80 epoch],
) <gbr-lstm-loss>

#figure(
  tabel(
    (1.5fr, 0.8fr, 0.8fr, 0.8fr, 1.3fr),
    ("Horizon Evaluasi Uji", "RMSE (cm)", "MAE (cm)", "R² Score", "Catatan Karakteristik"),
    [Horizon Dekat (*Step +8*)], [2,13], [1,52], [0,9895], [Presisi sangat tinggi untuk peringatan dini seketika],
    [Horizon Menengah (*Step +15*)], [3,75], [2,66], [0,9668], [Menopang penghitungan tren $d h slash d t$, ETTF & limpasan],
    [Horizon Jauh (*Step +30*)], [7,62], [5,23], [0,8622], [Variabilitas wajar jangka jauh, dikawal pita 95% CI],
    [*Keseluruhan (*All 30 Steps*) *], [*4,45*], [*2,73*], [*0,9537*], [*Cakupan empiris 95% PI = 94,67%*],
  ),
  caption: [Rekapitulasi metrik akurasi LSTM pada dataset uji terpisah (591 sekuens)],
  kind: table,
) <tbl-eval-lstm>

#figure(
  image(fig-lstm-eval, width: 90%),
  caption: [Evaluasi prediksi multi-horizon LSTM dengan interval kepercayaan 95% pada set uji],
) <gbr-lstm-eval>

Dalam integrasi hidraulika 3-sensor pada `backend/internal/calculation/hydraulic.go`, saat simulasi limpasan melewati ambang bibir tanggul ($H_"excess" = 5,0$ cm, lebar bidang datar $50$ cm, $S_0 = 0,008$, $n = 0,025$), persamaan pelimpah ambang lebar dan hukum Manning menghasilkan debit pelimpasan $q = 0,01905$ m²/s dengan ketebalan aliran datar kesetimbangan $y_"eq" approx 4,32$ cm serta kecepatan rambat luapan datar $v_"manning" approx 44,1$ cm/dtk ($0,44$ m/dtk). Ketika sensor `S2` mulai basah akibat gelombang yang terdeteksi berjeda $4$ detik dari pelimpasan `S1` (jarak $L_(12) = 40$ cm), fungsi `EstimateObservedCelerity()` mengukur celeritas empiris sebesar $10,0$ cm/dtk dan memfusikannya dengan estimasi Manning secara adaptif guna membatasi prediksi jarak jangkauan genangan (*runout extent*) sesuai kapasitas volume tersedia.

== Hasil Pengujian Otomatis Backend Go, Benchmark, dan Build Frontend

Seluruh pengujian paket kalkulasi air & hidraulika, modul kecerdasan buatan AI spasio-temporal (`LSTM + Manning + Sitrep`), *benchmark* latensi inferensi, serta kompilasi produksi antarmuka web Next.js 14 dilaksanakan setelah integrasi fitur 3-sensor selesai. Hasil nyata seluruh pengujian dirangkum pada @tbl-hasil-uji-sistem.

#figure(
  {
    set text(size: 9.5pt)
    set table(inset: 4.5pt)
    tabel(
      (1.15fr, 1.85fr, 1.2fr),
      ("Komponen / Paket Uji", "Skenario / Perintah Uji", "Hasil Pengujian Nyata"),
      [Kalkulasi Air & Hidraulika Go (`calculation`)], [`go test ./internal/calculation/... -v` ($13$ uji: 10 kalkulasi dasar + 3 uji pelimpah, Manning & default)], [*13/13 PASS* (waktu eksekusi $0,107$ s)],
      [Layanan AI & Spasial Go (`ai`)], [`go test ./internal/ai/... -v` \ (`TestLSTMModelLoadAndPredict`, \ `TestSitrepAndChatGrounded`, \ `TestSpatialWavefrontAndRunout`)], [*3/3 PASS* (validasi LSTM CI, celeritas `S1→S2`, runout, Sitrep & QA)],
      [Benchmark Inferensi LSTM + Spasial Go], [`go test -bench=BenchmarkLSTMInference` \ ($9.265$ iterasi pada prosesor Apple M1)], [*0,127 ms/op* ($127.203$ ns/op), 7.800× lebih cepat dari batas $1$ s],
      [Kompilasi Frontend Next.js 14], [`npm run build` (TypeScript strict check + Tailwind + React Three Fiber 3-Zona)], [*Compiled & Linted OK* (route `/` = $137$ kB, JS = $225$ kB)],
    )
  },
  caption: [Hasil pengujian unit otomatis, benchmark AI in-process, dan produksi build frontend setelah integrasi 3-sensor],
  kind: table,
) <tbl-hasil-uji-sistem>

Penambahan kalkulasi propagasi gelombang 3-sensor, korelasi silang celeritas, dan proyeksi runout per langkah hanya menambah beban inferensi sekitar $3$ mikrodetik dibandingkan LSTM tunggal ($0,124$ ms menjadi $0,127$ ms per siklus), sehingga sangat responsif untuk pembaruan SSE tiap $2$ detik.

== Integrasi Antarmuka Web Dashboard 3-Sensor Terpadu

Antarmuka dashboard `http://localhost:3000` kini menyajikan:
1. *Digital Twin 3D 3-Zona (`TankScene.tsx`)*: Memodelkan tangki hulu (`S1`) terhubung ke saluran pelimpah tengah (`S2`) dan lantai dataran pemukiman (`S3`) lengkap dengan air terjun pelimpah saat melampaui tanggul serta animasi penyebaran genangan horizontal.
2. *Panel Prediksi Kecepatan & Jarak Jangkauan (`SpatialRunoutPanel.tsx`)*: Menampilkan metrik kecepatan luapan datar (`cm/dtk` & `m/dtk`), jarak jangkauan genangan (*runout*), ETA ke sektor `S2` & `S3`, bilah progres propagasi `S1 → S2 → S3`, serta badge celeritas empiris terukur.
3. *Grafik Hidrograf 3-Sensor & Proyeksi (`WaterLevelChart.tsx`)*: Memplot kurva historis `S1` (biru), `S2` (teal), dan `S3` (jingga) berdampingan dengan kurva prediksi LSTM + pita 95% CI dan proyeksi dampak `S3`.
4. *Konsol GenAI Sitrep & Tanya Jawab (`AISitrepConsole.tsx`)*: Menyintesis laporan darurat BNPB/BPBD beserta jawaban taktis mengenai kecepatan aliran datar maupun estimasi jarak jangkauan banjir.

Status visual antarmuka terintegrasi ditunjukkan pada @gbr-dashboard-live (dapat diisi tangkapan layar browser `http://localhost:3000` secara langsung).

#figure(
  placeholder-gambar(
    label: "TANGKAPAN LAYAR ANTARMUKA WEB DASHBOARD 3-SENSOR TERPADU",
    petunjuk: "Aktifkan Chrome remote debugging (chrome://inspect/#remote-debugging) atau simpan tangkapan layar aplikasi web dari http://localhost:3000 ke file target di bawah.",
    file-target: "figure/dashboard-ai-live.png",
    tinggi: 6.0cm,
  ),
  caption: [Antarmuka web Next.js 14 menampilkan Digital Twin 3D 3-Zona, panel propagasi luapan, grafik LSTM, dan Sitrep AI],
) <gbr-dashboard-live>

// =====================================================================
// Artikel Ilmiah 2-Kolom (Format Jurnal Nasional SINTA / IEEE Ringkas)
// =====================================================================

#set document(
  title: "Prediksi Kecepatan Luapan Banjir Datar dan Jarak Genangan Berbasis Array 3-Sensor TDMA, Hidraulika Manning, dan LSTM In-Process",
  author: ("Fathan Orvala", "Kevin Dzaky Hendratama", "Dammar Sanggalie", "Aditya Putra Wicaksana"),
)

#set page(
  paper: "a4",
  margin: (top: 2cm, bottom: 2cm, left: 1.8cm, right: 1.8cm),
  numbering: "1",
  number-align: center,
)

#set text(font: "Times New Roman", size: 9.5pt, fill: black, lang: "id")
#set math.equation(numbering: "(1)")
#set par(justify: true, leading: 0.58em, spacing: 0.65em)
#set heading(numbering: "I.A.")
#show heading.where(level: 1): it => {
  v(0.5em)
  text(size: 10.5pt, weight: "bold")[#upper(it)]
  v(0.2em)
}
#show heading.where(level: 2): it => {
  v(0.35em)
  text(size: 9.5pt, weight: "bold", style: "italic")[#it]
  v(0.15em)
}
#set table(
  stroke: (x, y) => if y == 0 { (top: 1pt + black, bottom: 0.8pt + black) } else { (bottom: 0.5pt + luma(160)) },
  inset: 4pt,
)
#show figure.caption: it => {
  set text(size: 8.5pt)
  it
}

// Header Judul & Penulis (1-Kolom Penuh)
#align(center)[
  #text(size: 14pt, weight: "bold")[
    Prediksi Kecepatan Luapan Banjir Datar dan Jarak Genangan Berbasis Array 3-Sensor Spasio-Temporal TDMA, Hidraulika Manning, dan LSTM _In-Process_
  ]
  #v(0.5em)
  #text(size: 10pt)[
    Fathan Orvala, Kevin Dzaky Hendratama, Dammar Sanggalie, Aditya Putra Wicaksana, Azis Suroni
  ] \
  #text(size: 8.8pt, style: "italic", fill: luma(60))[
    Program Studi Teknik Informatika, Fakultas Teknik, Universitas Negeri Surabaya, Surabaya, Indonesia \
    Kelompok 3 TI 2024I · Dosen Pengampu: Azis Suroni, S.Kom., M.Kom.
  ]
]

#v(0.4em)
#line(length: 100%, stroke: 0.7pt + black)
#v(0.3em)

#grid(
  columns: (1fr, 1fr),
  gutter: 14pt,
  [
    *Abstrak* — Sistem pemantauan banjir berbasis _Internet of Things_ (IoT) berbiaya rendah umumnya hanya mengandalkan satu sensor ultrasonik di satu titik sehingga gagal memprediksi kecepatan perambatan banjir saat air melimpas ke bidang datar maupun memperkirakan jangkauan genangan hilir. Penelitian ini mengusulkan arsitektur *Physics-Informed Spatio-Temporal AI-IoT* yang memperluas satu papan ESP32 menjadi array tiga sensor ultrasonik HC-SR04 (`S1` Hulu, `S2` Pelimpah, `S3` Dataran Hilir) dengan penjadwalan _round-robin Time-Division Multiple Access_ (TDMA) `120 ms` bebas _crosstalk_. Sinyal hulu diproses model *Long Short-Term Memory* (LSTM) berparameter `hidden=32, window=30, horizon=30` yang disematkan langsung secara _in-process_ ke peladen bahasa Go (`//go:embed`) dan dipadukan dengan persamaan pelimpah ambang lebar, aliran seragam Manning, *Time-of-Flight* celeritas empiris `S1→S2`, serta *Sitrep Advisor* otomatis BNPB/BPBD. Pengujian pada $591$ data uji hidrograf menghasilkan RMSE = $4,45$ cm, MAE = $2,73$ cm, $R^2 = 0,9537$, serta cakupan interval kepercayaan 95% sebesar `94,67%`, sementara eksekusi inferensi gabungan LSTM dan hidraulika spasial di peladen Go hanya membutuhkan `0,127 ms` per siklus dan seluruh 16 pengujian unit otomatis lolos `100%`. \
    *Kata Kunci*: _Smart Flood, Array 3-Sensor, TDMA, LSTM In-Process, Hidraulika Manning, Runout Banjir._
  ],
  [
    *Abstract* — _Low-cost IoT flood early warning nodes typically employ a single static ultrasonic sensor, leaving downstream operators unable to quantify overland spillover velocity or inundation runout distance once water overtops an embankment. We present a cost-effective three-point spatio-temporal IoT-AI architecture built around one ESP32 microcontroller driving three HC-SR04 sensors (`S1` Upstream, `S2` Spillway Crest, `S3` Flat Floodplain) via `120 ms` round-robin TDMA anti-crosstalk scheduling. Upstream dynamics feed an in-process LSTM (`hidden=32, lookback=30, horizon=30`) embedded directly inside a Go microservice and fused with broad-crested weir physics, Manning kinematic sheet-flow velocity, cross-zone time-of-flight celerity estimation, and automated Indonesian disaster reporting. Evaluated on `591` held-out hydrographs, the LSTM attains overall RMSE = `4.45` cm ($R^2 = 0.9537$, 95% PI coverage `94.67%`). Combined LSTM and spatial runout inference completes in `0.127 ms` per telemetry cycle while passing all `16` backend unit tests alongside a real-time 3-zone Three.js digital twin._ \
    *Keywords*: _Flood Warning, 3-Sensor Array, TDMA, In-Process LSTM, Manning Runout, Digital Twin._
  ],
)

#v(0.3em)
#line(length: 100%, stroke: 0.7pt + black)
#v(0.5em)

// Konten 2-Kolom
#columns(2, gutter: 14pt)[
  = Pendahuluan

  Peringatan dini banjir perkotaan menuntut tidak hanya deteksi tinggi air lokal, tetapi juga perkiraan waktu tanggul mulai meluap (*Estimated Time to Flood* / ETTF) serta proyeksi seberapa cepat dan jauh aliran meluas di kawasan pemukiman datar. Pendekatan konvensional dengan satu sensor ultrasonik [2], [3] hanya memicu alarm reaktif setelah ambang kritis terlampaui tanpa mampu mengamati penjalaran gelombang secara horizontal.

  Meskipun jaringan saraf berulang *Long Short-Term Memory* (LSTM) [10] terbukti unggul memodelkan deret waktu hidrologi [11], sebagian besar implementasi bergantung pada layanan inferensi Python terpisah yang menambah latensi operasional. Di sisi lain, hukum hidraulika saluran terbuka klasik oleh Chow [13] menyediakan model fisika yang kuat namun belum banyak dihubungkan secara _real-time_ dengan array sensor IoT berbiaya murah. Kontribusi utama makalah ini meliputi: (1) perakitan 3 sensor HC-SR04 berbiaya rendah ($plus.minus$ Rp 254.000 total prototipe) pada satu mikrokontroler ESP32 menggunakan penjadwalan TDMA `120 ms` bebas gema silang; (2) penyematan LSTM langsung di Go terintegrasi dengan persamaan pelimpah ambang lebar, hukum Manning, dan korelasi silang `S1→S2` untuk memprediksi kecepatan luapan datar serta jarak *runout* banjir; dan (3) integrasi *Sitrep Advisor* BNPB serta Digital Twin 3D 3-Zona pada Next.js 14.

  = Metode dan Perancangan Sistem

  == Topologi Array 3-Sensor & Penjadwalan TDMA

  Ketiga sensor ultrasonik diletakkan berurutan sepanjang lintasan aliran (`GPIO 5/18`, `19/23`, dan `16/17`): `S1` mengukur elevasi reservoir hulu ($h_1$), `S2` dipasang sejauh $L_(12) = 40$ cm di saluran pelimpah tengah ($h_2$), dan `S3` pada dataran hilir sejauh $L_(23) = 50$ cm ($h_3$) sebagaimana diilustrasikan pada @gbr-art-skema dan bentuk fisik prototipe uji pada @gbr-art-proto. Penembakan sensor dilakukan bergantian satu kanal tiap `120 ms` (siklus `360 ms`) agar pantulan $40$ kHz pada udara meredam sempurna sebelum kanal berikutnya aktif.

  #figure(
    image("/figure/skema-3-sensor.png", width: 100%),
    caption: [Skema array 3-sensor TDMA spasio-temporal (`S1` → `S2` → `S3`)],
  ) <gbr-art-skema>

  #figure(
    image("/figure/prototipe-3sensor-lab.jpg", width: 100%),
    caption: [Rancangan prototipe rig uji laboratorium akrilik 3-zona dengan satu boks kendali ESP32],
  ) <gbr-art-proto>

  == Model AI LSTM & Hidraulika Luapan Datar Manning

  Model LSTM (`input=1, hidden=32, window=30, horizon=30`) dilatih menggunakan *Backpropagation Through Time* dan optimasi Adam ($80$ epoch) terhadap $3.940$ jendela hidrograf ($70%$ latih, $15%$ validasi, $15%$ uji), lalu diekspor sebagai berkas JSON tersemat di Go.

  Saat tinggi air $h_1$ melampaui bibir pelimpah $h_"crest"$ dengan tinggi tekan $H = max(0, h_1 - h_"crest") slash 100$ (m), debit spesifik pelimpah $q = 1.705 dot H^(3 slash 2)$ mengalir ke bidang datar berlebar $W$, kemiringan $S_0$, dan kekasaran Manning $n$, menghasilkan ketebalan aliran $y_"eq"$ dan kecepatan rambat datar $v_"manning"$ menurut @eq-art-manning:

  $ y_"eq" = (frac(q dot n, sqrt(S_0)))^(3 slash 5), quad v_"manning" = frac(1, n) dot y_"eq"^(2 slash 3) dot sqrt(S_0) $ <eq-art-manning>

  Jika gelombang air terukur melintas dari `S1` menuju `S2` pada selang $Delta t_(12)$ (*Time-of-Flight* atau *cross-correlation*), celeritas terukur $v_"obs" = frac(L_(12), Delta t_(12))$ difusikan menjadi $v_"efektif" = 0.6 dot v_"manning" + 0.4 dot v_"obs"$, sedangkan jangkauan banjir datar dibatasi keseimbangan volume surplus $V_"surplus"$:

  $ R_"spread" = min(v_"efektif" dot t_"aktif", quad frac(V_"surplus", W dot max(y_"eq", 0.005))) $ <eq-art-runout>

  = Hasil dan Pembahasan

  Evaluasi pada $591$ sekuens dataset uji menunjukkan akurasi peramalan tinggi pada jangka dekat hingga menengah (@tbl-art-lstm dan @gbr-art-eval) dengan cakupan pita kepercayaan 95% sebesar `94,67%`.

  #figure(
    table(
      columns: (1.2fr, 0.7fr, 0.7fr, 0.8fr),
      align: (x, y) => if y == 0 { center } else if x == 0 { left } else { right },
      [*Horizon*], [*RMSE*], [*MAE*], [*R²*],
      [Step +8], [2,13 cm], [1,52 cm], [0,9895],
      [Step +15], [3,75 cm], [2,66 cm], [0,9668],
      [Step +30], [7,62 cm], [5,23 cm], [0,8622],
      [*Keseluruhan*], [*4,45 cm*], [*2,73 cm*], [*0,9537*],
    ),
    caption: [Evaluasi akurasi prediksi LSTM pada 591 sekuens uji],
  ) <tbl-art-lstm>

  #figure(
    image("/figure/lstm-forecast-eval.png", width: 100%),
    caption: [Perbandingan prediksi LSTM + pita 95% CI terhadap data aktual],
  ) <gbr-art-eval>

  Pada simulasi uji limpasan standar ($H_"excess" = 5,0$ cm, $S_0 = 0,008$, $n = 0,025$, $W = 50$ cm), sistem menghasilkan $q = 0,01905$ m²/s, $y_"eq" approx 4,32$ cm, serta kecepatan luapan datar $v_"manning" approx 44,1$ cm/dtk. Pengujian otomatis backend Go menghasilkan `13/13 PASS` pada paket kalkulasi & hidraulika, `3/3 PASS` pada paket AI spasial & Sitrep, latensi benchmark `0,127 ms/op` (`127.203 ns/op` dari 9.265 iterasi), serta kompilasi antarmuka Next.js 14 tanpa galat (route `/` `137 kB`).

  = Kesimpulan

  Integrasi array 3-sensor TDMA, LSTM *in-process* Go, dan persamaan hidraulika Manning berhasil meningkatkan fungsi pemantau banjir statis menjadi sistem peringatan dini spasio-temporal yang mampu mengestimasi kecepatan luapan datar ($v_"efektif"$) dan jarak sebaran genangan ($R_"spread"$) dalam waktu komputasi sub-milidetik (`0,127 ms`) dengan biaya perangkat keras terjangkau.

  = Daftar Pustaka

  #set text(size: 8.2pt)
  #set par(leading: 0.48em, spacing: 0.42em)
  [1] Espressif Systems, _ESP32 Series Datasheet v4.4_, 2024. \
  [2] Cytron Technologies, _HC-SR04 Ultrasonic User's Manual_, 2021. \
  [3] A. Suroni, _Pemrograman Sistem Tertanam & IoT_, Unesa Press, 2024. \
  [6] A. Banks et al., _MQTT Version 5.0 OASIS Standard_, 2019. \
  [10] S. Hochreiter & J. Schmidhuber, "Long Short-Term Memory," _Neural Comput._, 1997. \
  [11] F. Kratzert et al., "Rainfall–runoff modelling using LSTM," _HESS_, 2018. \
  [12] J. Achiam et al., "GPT-4 Technical Report," _arXiv:2303.08774_, 2023. \
  [13] V. T. Chow, _Open-Channel Hydraulics_, McGraw-Hill, 1959.
]

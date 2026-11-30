// =====================================================================
// Artikel Ilmiah Lengkap 2-Kolom (Format Jurnal Nasional SINTA / IEEE)
// Target Panjang: 5–6 Halaman Padat Berstandar Akademik
// =====================================================================

#set document(
  title: "Prediksi Kecepatan Luapan Banjir Datar dan Jarak Genangan Berbasis Array 3-Sensor TDMA, Hidraulika Manning, dan LSTM In-Process",
  author: ("Fathan Orvala", "Kevin Dzaky Hendratama", "Dammar Sanggalie", "Aditya Putra Wicaksana"),
)

#set page(
  paper: "a4",
  margin: (top: 2.1cm, bottom: 2.1cm, left: 1.8cm, right: 1.8cm),
  numbering: "1",
  number-align: center,
)

#set text(font: "Times New Roman", size: 9.5pt, fill: black, lang: "id")
#set math.equation(numbering: "(1)")
#set par(justify: true, leading: 0.6em, spacing: 0.72em)
#set heading(numbering: "I.A.")
#show heading.where(level: 1): it => {
  v(0.55em)
  text(size: 10.5pt, weight: "bold")[#upper(it)]
  v(0.25em)
}
#show heading.where(level: 2): it => {
  v(0.35em)
  text(size: 9.5pt, weight: "bold", style: "italic")[#it]
  v(0.15em)
}
#set table(
  stroke: (x, y) => if y == 0 { (top: 1pt + black, bottom: 0.8pt + black) } else { (bottom: 0.45pt + luma(165)) },
  inset: 4.2pt,
)
#show figure.caption: it => {
  set text(size: 8.5pt)
  it
}

// Header Judul & Afiliasi
#align(center)[
  #text(size: 14.5pt, weight: "bold")[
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

#v(0.45em)
#line(length: 100%, stroke: 0.8pt + black)
#v(0.35em)

#grid(
  columns: (1fr, 1fr),
  gutter: 14pt,
  [
    *Abstrak* — Sistem peringatan dini banjir berbasis _Internet of Things_ (IoT) berbiaya murah umumnya masih bergantung pada satu sensor jarak ultrasonik statis di satu titik. Keterbatasan arsitektur satu titik membuat sistem hanya memicu alarm reaktif setelah muka air melampaui ambang batas, tanpa mengetahui seberapa cepat aliran melimpas pada bidang datar maupun memperkirakan sejauh apa jarak jangkauan genangan menuju kawasan hilir. Penelitian ini mengusulkan arsitektur *Physics-Informed Spatio-Temporal AI-IoT* lima tingkat yang menggabungkan satu papan mikrokontroler ESP32 dengan array tiga sensor ultrasonik HC-SR04 (`S1` Hulu, `S2` Pelimpah, dan `S3` Dataran Hilir) melalui skema penjadwalan _round-robin Time-Division Multiple Access_ (TDMA `60–150 ms`) dilengkapi pemulihan pin `ECHO` serta transpor ganda *HTTP POST* dan *MQTT* agar terbebas dari interferensi gema silang (_acoustic crosstalk_). Data diproses oleh model *Long Short-Term Memory* (LSTM) berarsitektur `hidden=32, window=30, horizon=30` yang disematkan langsung secara _in-process_ pada layanan mikro bahasa Go (`//go:embed`) untuk meramalkan tren muka air beserta interval kepercayaan 95% dan waktu luapan (*ETTF*). Lapisan analitik tersebut dipadukan dengan hukum pelimpah ambang lebar, kecepatan aliran Manning, *Time-of-Flight* celeritas empiris `S1→S2`, modul pelaporan situasi darurat berstandar BNPB (*Sitrep Advisor*), serta visualisasi Digital Twin 3D *Akuarium 3-Ruang* berbasis Next.js 14, *shadcn/ui*, dan React Three Fiber. Pengujian pada $591$ sekuens dataset uji hidrograf menghasilkan RMSE keseluruhan $4,45$ cm ($R^2 = 0,9537$, step `+8` $2,13$ cm) dengan cakupan empiris pita kepercayaan 95% sebesar `94,67%`. Sementara itu, inferensi AI di peladen Go mencatat latensi rata-rata `0,177 ms/op` (`177.082 ns/op` dari `13.257` iterasi) dan lolos seluruh `17` unit test backend serta build produksi frontend Next.js 14 tanpa galat. \
    *Kata Kunci*: _Smart Flood, Array 3-Sensor, TDMA, LSTM In-Process, Hidraulika Manning, Runout Banjir, Digital Twin 3D._
  ],
  [
    *Abstract* — _Low-cost Internet of Things (IoT) flood monitoring prototypes traditionally rely on a single stationary ultrasonic sensor, leaving downstream communities without quantitative estimates of overland spillover velocity or inundation runout distance once embankments are overtopped. This paper introduces a five-tier physics-informed spatio-temporal AI-IoT architecture driven by a single ESP32 microcontroller polling three HC-SR04 ultrasonic sensors (`S1` Upstream Reservoir, `S2` Spillway Crest, and `S3` Downstream Flat Floodplain) via `60–150 ms` round-robin Time-Division Multiple Access (TDMA) scheduling with `ECHO` lockup recovery and dual HTTP/MQTT transport to eliminate acoustic crosstalk. Water-level dynamics are forecasted across a 30-step multi-horizon window with 95% confidence bounds and Estimated Time to Flood (ETTF) using a Long Short-Term Memory (LSTM) network (`hidden=32`) embedded natively in-process inside a Go server (`//go:embed`). We couple LSTM outputs with broad-crested weir overflow mechanics, Manning kinematic sheet-flow velocity, cross-zone Time-of-Flight celerity estimation, automated BNPB/BPBD disaster situation reporting (Sitrep Advisor), and an interactive 3-chamber Three.js Digital Twin. Evaluated over `591` held-out hydrographs, the embedded LSTM achieves overall RMSE = `4.45` cm (`R^2 = 0.9537`, step `+8` `2.13` cm) and empirical 95% prediction-interval coverage of `94.67%`. Recurrent and spatial-runout inference completes in `0.177 ms/op` (`177,082 ns/op`), passing all `17` automated Go unit tests and Next.js 14 production compilation cleanly._ \
    *Keywords*: _Flood Warning, 3-Sensor Array, TDMA, In-Process LSTM, Manning Runout, 3D Digital Twin._
  ],
)

#v(0.4em)
#line(length: 100%, stroke: 0.8pt + black)
#v(0.55em)

// Isi 2-Kolom
#columns(2, gutter: 14pt)[
  = Pendahuluan

  Banjir luapan saluran drainase dan daerah aliran sungai (DAS) di kawasan perkotaan sering berkembang dari kondisi aman menuju kritis dalam hitungan menit saat curah hujan ekstrem melampaui kapasitas tampung saluran. Pencatatan elevasi secara manual menggunakan mistar ukur *peilskal* memiliki kelemahan serius berupa keterlambatan pelaporan, ketidaksinambungan pengamatan malam hari, dan risiko keselamatan petugas lapangan [3]. Adopsi perangkat keras *Internet of Things* (IoT) nir-sentuh berbasis sensor ultrasonik HC-SR04 [2] dan mikrokontroler Wi-Fi ESP32 [1] telah banyak dipakai sebagai solusi pemantauan otomatis [4].

  Walaupun demikian, kajian terhadap implementasi purwarupa pemantau banjir IoT berbiaya terjangkau mengungkapkan tiga keterbatasan struktural mendasar:
  1. *Keterbatasan Satu Titik Pengamatan*: Sistem konvensional hanya membaca kedalaman vertikal di satu lokasi hulu, sehingga gagal menjawab dua pertanyaan operasional terpenting bagi warga di bidang datar: *seberapa cepat banjir datar merambat setelah meluap dari tanggul* dan *sejauh apa jarak jangkauan genangan yang mungkin meluas*.
  2. *Sifat Reaktif dan Ketergantungan Inference Runtime Berat*: Peringatan lokal umumnya baru berbunyi setelah batas bahaya tercapai. Meskipun model *Long Short-Term Memory* (LSTM) [10], [11] unggul memprediksi tren non-linear, penyajiannya sering kali memisahkan layanan Python eksternal dari peladen inti (*IPC/HTTP hop*), menambah kompleksitas dan latensi.
  3. *Diseminasi Kebencanaan Terputus*: Operator masih harus menyalin angka sensor ke dalam format pelaporan kebencanaan secara manual saat kondisi genting.

  Makalah ini menyajikan rancang bangun lengkap *_Smart Flood Early Warning System_* generasi baru yang mengatasi seluruh kesenjangan di atas melalui empat kontribusi utama:
  - Perluasan piranti tepi ESP32 menjadi *Array 3-Sensor Spasio-Temporal (`S1, S2, S3`)* berbiaya total ±Rp 254.000 menggunakan jadwal *TDMA Round-Robin `60–150 ms`* bebas gema silang, pemulihan pin `ECHO` macet, serta kontrol aktuator *non-blocking* dengan jalur transpor *HTTP POST* & *MQTT*.
  - Penyematan model *Deep Learning* *LSTM _in-process_* di dalam biner Go (`//go:embed`) yang dikombinasikan dengan model fisika *pelimpah ambang lebar, aliran seragam Manning, _Time-of-Flight_ celeritas empiris `S1→S2`, dan konservasi volume massa*.
  - Modul *Sitrep Advisor* otomatis berstandar BNPB/BPBD (*rule-grounded NLG* & opsional LLM API) lengkap dengan draf broadcast WhatsApp warga dan asisten dialog taktis [12].
  - Integrasi antarmuka *Digital Twin 3D Akuarium 3-Ruang* (*shadcn/ui* & Next.js 14), hidrograf 3 sensor dengan pita kepercayaan 95%, panel propagasi datar, serta preset kalibrasi 1-klik (`30 cm` & `100 cm`).

  = Arsitektur Sistem dan Metode Perancangan

  == Arsitektur Lima Tingkat (Five-Tier AI-IoT)

  Sistem dibangun mengikuti arsitektur modular lima tingkat yang memisahkan akuisisi fisik dari pemrosesan analitik dan presentasi grafis, sebagaimana dirangkum pada @tbl-art-tiers.

  #figure(
    table(
      columns: (0.85fr, 1.55fr),
      align: (x, y) => if y == 0 { center } else { left },
      [*Tingkatan*], [*Fungsi & Komponen Utama*],
      [1. Persepsi Tepi], [ESP32 DevKit-C V4 + 3× HC-SR04 TDMA (`60–150 ms`), LCD 16×2 I2C, 5 LED indikator, buzzer $1000$ Hz.],
      [2. Jaringan], [HTTP REST POST (`/api/readings`) & MQTT (`broker.emqx.io:1883` / `test.mosquitto.org`) payload JSON dual-schema.],
      [3. Middleware Go], [Ingesti `sensor1-3Cm` & `distanceS1-3Cm`, validasi jarak, SQLite WAL (`active_sensor`), serta SSE (`/api/events`).],
      [4. AI & Hidraulika], [LSTM tersemat (`//go:embed`), Manning Runout, Cross-Correlation `S1→S2`, dan `SitrepGenerator`.],
      [5. Presentasi 3D], [Next.js 14 (*shadcn/ui*) + Three.js Akuarium 3-Ruang, Recharts Hidrograf + 95% CI, Preset `30/100 cm`, & Sitrep AI.],
    ),
    caption: [Ringkasan arsitektur modular lima tingkat pada Smart Flood 3-Sensor],
  ) <tbl-art-tiers>

  == Topologi Array 3-Sensor & Mekanisme Anti-Crosstalk TDMA

  Ketiga sensor ditempatkan pada posisi berurutan di sepanjang jalur pelimpasan air ($L_(12) = 40$ cm dan $L_(23) = 50$ cm pada rig lab, atau $20$ cm / $30$ cm pada maket meja uji $30$ cm), sebagaimana diilustrasikan pada @gbr-art-skema. Arsitektur ini juga mendukung pembacaan tiga wadah uji independen (`Wadah A, B, C`) menggunakan evaluasi puncak (*worst-case*) pada firmware MQTT berkecepatan tinggi.

  #figure(
    image("/figure/skema-3-sensor.png", width: 100%),
    caption: [Skema konseptual penempatan array 3-sensor (`S1` Hulu, `S2` Pelimpah, `S3` Dataran Hilir) beserta mekanisme slot TDMA],
  ) <gbr-art-skema>

  Pemetaan pin GPIO ESP32 (@tbl-art-gpio) menghindari pin *boot-strapping* (`GPIO 0/2/12/15`), pin *flash SPI*, serta pin `ADC2` yang dipakai Wi-Fi. Bus I2C dipertahankan pada `GPIO 21/22` sementara ketiga kanal sensor dipicu bergilir tiap `150 ms` pada mode HTTP atau `60 ms` pada mode MQTT cepat. Pada suhu ruang ($v_"suara" approx 343$ m/s), celah waktu `60–150 ms` setara lintasan suara $20,5"–"51,4$ meter sehingga seluruh gema sisa dari sensor sebelumnya meredam sempurna sebelum pulsa berikutnya dipicu.

  #figure(
    table(
      columns: (1fr, 0.9fr, 1.25fr),
      align: (x, y) => if y == 0 { center } else { left },
      [*Kanal / Modul*], [*Pin ESP32*], [*Peran & Slot TDMA*],
      [`S1` Hulu (A)], [`GPIO 5 / 18`], [Slot \#0 ($t = 0$ ms), input utama LSTM],
      [`S2` Pelimpah (B)], [`GPIO 19 / 23`], [Slot \#1 ($t = 60–150$ ms), celeritas `S1→S2`],
      [`S3` Hilir (C)], [`GPIO 16 / 17`], [Slot \#2 ($t = 120–300$ ms), validasi *runout*],
      [LCD I2C (`0x27`)], [`GPIO 21 / 22`], [Display jarak wadah A/B/C & status aktif],
      [5 LED + Buzzer], [`25, 26, 27, 33, 32 / 14`], [Strobo / LED merah per wadah & nada $1$ kHz],
    ),
    caption: [Pemetaan pin GPIO bebas konflik untuk kendali 3-sensor pada satu ESP32],
  ) <tbl-art-gpio>

  Bentuk rancangan mekanis rig uji laboratorium berbasis akrilik transparan dan konsep kemasan lapangan IP65 masing-masing ditampilkan pada @gbr-art-proto dan @gbr-art-ip65. Total biaya perakitan komponen berkisar ±Rp 254.000 (`docs/bom-wiring-3sensor.md`).

  #figure(
    image("/figure/prototipe-3sensor-lab.jpg", width: 100%),
    caption: [Rancangan prototipe rig uji laboratorium akrilik 3-zona lengkap dengan rel sensor `S1`, `S2`, `S3` dan boks kendali ESP32],
  ) <gbr-art-proto>

  #figure(
    image("/figure/prototipe-lapangan-ip65.jpg", width: 92%),
    caption: [Konsep kemasan lapangan kedap cuaca IP65 bertenaga surya untuk saluran drainase terbuka],
  ) <gbr-art-ip65>

  == Peramalan Deret Waktu Deep Learning LSTM & Estimasi ETTF

  Arsitektur jaringan saraf berulang LSTM [10] dibangun dengan dimensi tersembunyi `hidden=32`, jendela input historis $N=30$ langkah, dan proyeksi langsung $K=30$ langkah masa depan melalui gerbang lupa ($f_t$), gerbang masukan ($i_t$), kandidat memori ($tilde(C)_t$), serta gerbang keluaran ($o_t$):

  #block[
    #set text(size: 8.6pt)
    $ f_t = sigma(W_f x_t + U_f h_(t-1) + b_f), quad i_t = sigma(W_i x_t + U_i h_(t-1) + b_i) \
    tilde(C)_t = tanh(W_c x_t + U_c h_(t-1) + b_c), quad C_t = f_t dot C_(t-1) + i_t tilde(C)_t \
    o_t = sigma(W_o x_t + U_o h_(t-1) + b_o), quad h_t = o_t dot tanh(C_t) $ <eq-art-lstm>
  ]

  Skrip pelatihan Python/NumPy (`ai/train_lstm.py`) menggunakan algoritma *Backpropagation Through Time* (BPTT) dan optimasi Adam (`lr=0.008`, `batch=64`, `clip=5.0`) selama $80$ *epoch* terhadap $3.940$ jendela hidrograf sintetis multi-skenario (gelombang sinusoidal laboratorium, lonjakan banjir kilat logistik, serta kurva naik-datar-surut berderau $sigma=0,35$ cm), dibagi menjadi $70%$ latih ($2.758$), $15%$ validasi ($591$), dan $15%$ uji terpisah ($591$). Bobot terbaik beserta simpangan baku residu per horizon ($sigma_k$) diekspor ke JSON agar peladen Go langsung menghitung $hat(h)_(t+k) plus.minus 1,96 dot sigma_k$ dan estimasi waktu luapan (ETTF) tanpa proses eksternal.

  == Model Hidraulika Luapan Datar, Celeritas Empiris & Batas Jangkauan (Runout)

  Untuk menjawab pertanyaan inti *seberapa cepat air merambat di bidang datar dan sejauh mana jangkauannya*, peladen Go menghitung lima tahap beruntun pada tiap siklus pembacaan:
  1. *Debit Pelimpah Ambang Lebar*: Ketika elevasi hulu $h_1$ (atau prediksi puncak LSTM) melebihi bibir tanggul $h_"crest"$ sebesar $H = max(0, h_1 - h_"crest") slash 100$ (m), debit per satuan lebar bidang datar adalah $q = 1,705 dot H^(3 slash 2)$ ($"m"^2"/s"$) [13].
  2. *Kecepatan Aliran Seragam Manning*: Dengan lebar dataran efektif $W$, kemiringan dasar $S_0$, dan koefisien kekasaran Manning $n$, penyelesaian kesetimbangan $q = v dot y = frac(sqrt(S_0), n) dot y^(5 slash 3)$ menghasilkan ketebalan air kesetimbangan $y_"eq"$ dan kecepatan datar teoritis $v_"manning"$ (@eq-art-manning):

  $ y_"eq" = (frac(q dot n, sqrt(S_0)))^(3 slash 5), quad v_"manning" = frac(1, n) dot y_"eq"^(2 slash 3) dot sqrt(S_0) $ <eq-art-manning>

  3. *Fusi Celeritas Empiris `S1→S2`*: Apabila gelombang air terukur melintas dari `S1` menuju `S2` dengan selang waktu $Delta t_(12)$ (*Crest-to-S2 Time-of-Flight* maupun *lagged Pearson cross-correlation* dengan ambang $r >= 0,45$), kecepatan terukur $v_"obs" = frac(L_(12), Delta t_(12))$ difusikan menjadi $v_"efektif" = 0,6 dot v_"manning" + 0,4 dot v_"obs"$.
  4. *Batas Jarak Genangan Berdasarkan Konservasi Massa*: Jangkauan horisontal banjir datar ($R_"spread"$) dibatasi agar tidak melebihi volume surplus reservoir ditambah debit masuk selama jendela aktif (@eq-art-runout):

  $ R_"spread" = min(v_"efektif" dot t_"aktif", quad frac(V_"surplus", W dot max(y_"eq", 0.005))) $ <eq-art-runout>

  5. *ETA Pelaporan Lintas Zona*: Menghitung estimasi waktu kedatangan gelombang ke sektor pelimpah (`ETA S2` = $L_(12)/v_"efektif"$) dan kawasan hilir (`ETA S3` = $(L_(12)+L_(23))/v_"efektif"$) serta meneruskannya ke *Sitrep Advisor* BNPB/BPBD.

  = Hasil Pengujian dan Pembahasan

  == Konvergensi Pelatihan & Akurasi Prediksi LSTM

  Kurva pelatihan selama $80$ epoch selesai dalam $18,28$ detik pada prosesor Apple M1 (@gbr-art-loss) dan menunjukkan penurunan RMSE validasi stabil dari $18,37$ cm menjadi sekitar $4,70$ cm pada epoch akhir tanpa indikasi *overfitting*. Evaluasi pada $591$ sekuens dataset uji terpisah dirangkum pada @tbl-art-lstm serta perbandingan visual terhadap kurva lonjakan (*surge*) dan siklus osilasi ditampilkan pada @gbr-art-eval.

  #figure(
    image("/figure/lstm-training-loss.png", width: 100%),
    caption: [Kurva konvergensi RMSE pelatihan dan validasi model LSTM selama 80 epoch],
  ) <gbr-art-loss>

  #figure(
    table(
      columns: (1.3fr, 0.7fr, 0.7fr, 0.8fr),
      align: (x, y) => if y == 0 { center } else if x == 0 { left } else { right },
      [*Horizon Uji*], [*RMSE*], [*MAE*], [*R²*],
      [Horizon Dekat (+8)], [2,13 cm], [1,52 cm], [0,9895],
      [Horizon Menengah (+15)], [3,75 cm], [2,66 cm], [0,9668],
      [Horizon Jauh (+30)], [7,62 cm], [5,23 cm], [0,8622],
      [*Keseluruhan (30 Step)*], [*4,45 cm*], [*2,73 cm*], [*0,9537*],
    ),
    caption: [Rekapitulasi metrik akurasi LSTM pada 591 sekuens uji terpisah (cakupan 95% PI = 94,67%)],
  ) <tbl-art-lstm>

  #figure(
    image("/figure/lstm-forecast-eval.png", width: 100%),
    caption: [Evaluasi prediksi multi-horizon LSTM + pita kepercayaan 95% pada set uji lonjakan dan siklus dinamis],
  ) <gbr-art-eval>

  == Validasi Hidraulika Spasial, Benchmark Go & Build Antarmuka Web

  Pada skenario simulasi pelimpasan standar ($H_"excess" = 5,0$ cm, $W = 50$ cm, $S_0 = 0,008$, $n = 0,025$), model menghasilkan debit limpasan $q = 0,01905$ m²/s ($9,5$ L/dtk pada penampang $50$ cm), ketebalan selimut air datar $y_"eq" approx 4,32$ cm, dan kecepatan gelombang datar $v_"manning" approx 44,1$ cm/dtk. Saat diuji menggunakan gelombang buatan yang melintasi `S1→S2` dalam $4$ detik pada jarak $L_(12) = 40$ cm, estimator celeritas terintegrasi mencatat kecepatan empiris tepat $10,0$ cm/dtk.

  Rekapitulasi pengujian otomatis kode sumber backend Go (termasuk verifikasi dual-schema payload `sensor1-3Cm` & `activeSensor`), *benchmark* inferensi terpadu, serta kompilasi produksi frontend Next.js 14 ditampilkan pada @tbl-art-bench.

  #figure(
    {
      set text(size: 8.1pt)
      set table(inset: 3.5pt)
      table(
        columns: (1fr, 1.35fr, 1fr),
        align: (x, y) => if y == 0 { center } else { left },
        [*Modul Uji*], [*Skenario / Cakupan*], [*Hasil Pengujian*],
        [Kalkulasi & Hidraulika Go], [`10` uji tangki + `3` uji pelimpah & Manning], [*13/13 PASS* ($0,411$ s)],
        [Layanan AI & Spasial Go], [Uji LSTM CI, celeritas `S1→S2`, runout & Sitrep], [*3/3 PASS* ($0,235$ s)],
        [Ingesti Dual-Schema Go], [Payload 3-sensor, invalid, `activeSensor`, parsial], [*1/1 PASS* ($0,457$ s)],
        [Benchmark AI Terpadu], [`13.257` iterasi inferensi penuh (Apple M1)], [*0,177 ms/op* (`177.082 ns`)],
        [Build Frontend Next.js 14], [TypeScript, *shadcn/ui*, Akuarium 3-Ruang 3D], [*OK* (route `/` `150 kB`)],
      )
    },
    caption: [Hasil pengujian unit terintegrasi, benchmark inferensi Go, dan kompilasi antarmuka Next.js 14],
  ) <tbl-art-bench>

  == Verifikasi Perangkat Keras Fisik & Implementasi Dashboard 3-Ruang

  Purwarupa fisik ESP32 + HC-SR04 + 5 LED + LCD 16×2 I2C telah dirakit pada wadah pengujian meja (@gbr-art-hw) dengan jadwal TDMA *non-blocking*, mekanisme pemulihan pin `ECHO`, serta pilihan komunikasi HTTP POST LAN maupun MQTT `broker.emqx.io`. Pada lapisan antarmuka web (`http://localhost:3000`), operator memantau Digital Twin 3D *Akuarium 3-Ruang* (`TankScene.tsx`), panel propagasi `SpatialRunoutPanel.tsx`, preset kalibrasi 1-klik `TankConfigForm.tsx` (`30 cm` & `100 cm`), hidrograf `S1/S2/S3 + LSTM`, serta laporan BNPB pada `AISitrepConsole.tsx`.

  #figure(
    image("/figure/foto-hardware.jpg", width: 80%),
    caption: [Dokumentasi perakitan purwarupa fisik ESP32 pada wadah uji di meja praktikum],
  ) <gbr-art-hw>

  *Catatan Uji Kalibrasi Fisik Langsung*: Pengujian akurasi jarak terhadap mistar ukur pada wadah maket meja (`MAE_fisik` kanal `S1/S2/S3` serta latensi end-to-end ESP32 ke dashboard) diagendakan untuk dilengkapi tepat setelah sesi evaluasi demonstrasi kelas (`MAE = [ ... ]` cm; latensi telemetri = `[ ... ]` ms).

  = Kesimpulan

  Penelitian ini berhasil memformulasikan dan mengimplementasikan *Smart Flood Early Warning System berbasis Array 3-Sensor Spasio-Temporal (`S1` Hulu $->$ `S2` Pelimpah $->$ `S3` Dataran Hilir)* berbiaya ekonomis (±Rp 254.000) yang dikendalikan satu papan ESP32 melalui jadwal TDMA `60–150 ms` bebas *crosstalk* dan dual-transpor HTTP/MQTT. Penggabungan jaringan saraf berulang LSTM tersemat (`RMSE = 4,45` cm, $R^2 = 0,9537$, cakupan 95% PI = `94,67%`) dengan model fisika pelimpah ambang lebar, kecepatan aliran seragam Manning, dan *Time-of-Flight* celeritas empiris `S1→S2` memungkinkan sistem memproyeksikan *seberapa cepat banjir merambat di dataran* serta *sejauh apa jarak jangkauan genangan* dalam waktu eksekusi rata-rata *`0,177 ms/op`* pada peladen Go. Seluruh `17` pengujian unit otomatis backend Go serta kompilasi antarmuka Digital Twin 3D *shadcn/ui* Next.js 14 lolos `100%` tanpa galat.

  = Daftar Pustaka

  #set text(size: 8.2pt)
  #set par(leading: 0.48em, spacing: 0.42em)
  [1] Espressif Systems, _ESP32 Series Datasheet: 2.4 GHz Wi-Fi and Bluetooth SoC v4.4_, Shanghai: Espressif Systems, 2024. \
  [2] Cytron Technologies, _User's Manual: HC-SR04 Ultrasonic Sensor Module_, Penang: Cytron Technologies, 2021. \
  [3] A. Suroni, _Buku Ajar Pemrograman Sistem Tertanam dan Aplikasi Internet of Things_, Surabaya: Unesa University Press, 2024. \
  [4] K. Ashton, "That 'Internet of Things' Thing," _RFID Journal_, vol. 22, no. 7, pp. 97–114, 2009. \
  [5] R. Faludi, _Building Wireless Sensor Networks: with ZigBee, XBee, Arduino, and Processing_, Sebastopol: O'Reilly Media, 2011. \
  [6] A. Banks, E. Briggs, K. Borgendale, and R. Gupta, _MQTT Version 5.0 OASIS Standard_, OASIS Open, 2019. \
  [7] Vercel Inc., _Next.js App Router and React Server Components Documentation_, San Francisco: Vercel, 2024. \
  [8] R. Cabello et al., _Three.js JavaScript 3D Library Documentation_, 2024. \
  [10] S. Hochreiter and J. Schmidhuber, "Long Short-Term Memory," _Neural Computation_, vol. 9, no. 8, pp. 1735–1780, 1997. \
  [11] F. Kratzert, D. Klotz, C. Brenner, K. Schulz, and M. Herrnegger, "Rainfall–runoff modelling using Long Short-Term Memory (LSTM) networks," _Hydrology and Earth System Sciences_, vol. 22, no. 11, pp. 6005–6022, 2018. \
  [12] J. Achiam et al., "GPT-4 Technical Report," _arXiv preprint arXiv:2303.08774_, 2023. \
  [13] V. T. Chow, _Open-Channel Hydraulics_, New York: McGraw-Hill Book Company, 1959.
]

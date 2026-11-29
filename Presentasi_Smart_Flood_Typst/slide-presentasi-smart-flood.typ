// =====================================================================
// Slide Presentasi Tugas Akhir / UAS IoT (16:9, 13 Slide Formal)
// Kelompok 3 TI 2024I · Teknik Informatika · Universitas Negeri Surabaya
// =====================================================================

#set document(
  title: "Presentasi Proyek Smart Flood Early Warning System 3-Sensor AI-IoT",
  author: ("Fathan Orvala", "Kevin Dzaky Hendratama", "Dammar Sanggalie", "Aditya Putra Wicaksana"),
)

#let navy    = rgb("#0f172a")
#let slate   = rgb("#334155")
#let muted   = rgb("#64748b")
#let primary = rgb("#0369a1")
#let sky-bg  = rgb("#f0f9ff")
#let sky-bd  = rgb("#bae6fd")
#let teal    = rgb("#0f766e")
#let teal-bg = rgb("#f0fdfa")
#let teal-bd = rgb("#99f6e4")
#let amber   = rgb("#b45309")
#let amb-bg  = rgb("#fffbeb")
#let amb-bd  = rgb("#fde68a")
#let rose    = rgb("#be123c")
#let rose-bg = rgb("#fff1f2")
#let rose-bd = rgb("#fecdd3")
#let violet  = rgb("#6d28d9")
#let vio-bg  = rgb("#f5f3ff")
#let vio-bd  = rgb("#ddd6fe")
#let emerald = rgb("#047857")
#let em-bg   = rgb("#ecfdf5")
#let em-bd   = rgb("#a7f3d0")
#let bg-page = rgb("#f8fafc")

#set text(
  font: ("Avenir Next", "Helvetica Neue", "Arial"),
  size: 10.5pt,
  fill: navy,
  lang: "id",
  hyphenate: false,
)

#set par(leading: 0.62em, spacing: 0.55em)

#let card(title: none, title-col: navy, border-col: rgb("#cbd5e1"), fill-col: white, inset-val: 11pt, height-val: auto, body) = block(
  width: 100%,
  height: height-val,
  fill: fill-col,
  stroke: 0.9pt + border-col,
  radius: 6pt,
  inset: inset-val,
)[
  #if title != none [
    #text(size: 11pt, weight: "bold", fill: title-col)[#title]
    #v(3pt)
    #line(length: 100%, stroke: 0.5pt + border-col)
    #v(5pt)
  ]
  #body
]

#let kpi-box(val, lbl, sub: none, val-col: primary, bg-col: white, bd-col: rgb("#cbd5e1")) = block(
  width: 100%,
  fill: bg-col,
  stroke: 1pt + bd-col,
  radius: 6pt,
  inset: (x: 10pt, y: 9pt),
)[
  #align(center)[
    #text(size: 17pt, weight: "bold", fill: val-col)[#val] \
    #v(2pt)
    #text(size: 9pt, weight: "bold", fill: navy)[#lbl]
    #if sub != none [
      \ #text(size: 8pt, fill: muted)[#sub]
    ]
  ]
]

#let tag(txt, bg: sky-bg, bd: sky-bd, fg: primary) = box(
  fill: bg,
  stroke: 0.6pt + bd,
  radius: 3pt,
  inset: (x: 5pt, y: 2pt),
)[#text(size: 8pt, weight: "bold", fill: fg)[#txt]]

#let slide(judul, subjudul: none, num: "1 / 13", body) = {
  set page(
    paper: "presentation-16-9",
    margin: (top: 62pt, bottom: 28pt, left: 24pt, right: 24pt),
    fill: bg-page,
    header-ascent: 8pt,
    footer-descent: 6pt,
    header: block(width: 100%, fill: navy, inset: (x: 24pt, y: 10pt))[
      #grid(
        columns: (1fr, auto),
        align: horizon,
        [
          #text(size: 14.5pt, weight: "bold", fill: white)[#judul]
          #if subjudul != none [
            \ #v(1pt) #text(size: 9pt, fill: rgb("#93c5fd"))[#subjudul]
          ]
        ],
        [#image("/figure/logo-unesa.png", height: 26pt)]
      )
    ],
    footer: block(width: 100%, inset: (x: 24pt, y: 5pt))[
      #line(length: 100%, stroke: 0.5pt + rgb("#cbd5e1"))
      #v(3pt)
      #grid(
        columns: (1fr, auto),
        [#text(size: 8.2pt, fill: muted)[Proyek Tugas Akhir IoT · Kelompok 3 TI 2024I · Prodi S1 Teknik Informatika UNESA]],
        [#text(size: 8.5pt, weight: "bold", fill: primary)[Slide #num]],
      )
    ],
  )
  body
  pagebreak(weak: true)
}

// =====================================================================
// SLIDE 1: HALAMAN JUDUL (COVER FORMAL)
// =====================================================================
#page(paper: "presentation-16-9", margin: 0pt, fill: navy, header: none, footer: none)[
  #pad(x: 38pt, y: 30pt)[
    #grid(
      columns: (auto, 1fr, auto),
      gutter: 16pt,
      align: horizon,
      [#image("/figure/logo-unesa.png", height: 58pt)],
      [
        #text(size: 10.5pt, weight: "bold", fill: rgb("#38bdf8"))[PRESENTASI PROYEK AKHIR — MATA KULIAH INTERNET OF THINGS] \
        #text(size: 10pt, fill: rgb("#cbd5e1"))[Program Studi S1 Teknik Informatika · Fakultas Teknik · Universitas Negeri Surabaya · 2026]
      ],
      [
        #box(fill: rgb("#1e293b"), stroke: 0.8pt + rgb("#38bdf8"), radius: 5pt, inset: (x: 10pt, y: 6pt))[
          #text(size: 9pt, weight: "bold", fill: rgb("#e0f2fe"))[KELOMPOK 3 · TI 2024I]
        ]
      ]
    )

    #v(26pt)
    #text(size: 23pt, weight: "bold", fill: white)[
      SMART FLOOD EARLY WARNING SYSTEM
    ]
    #v(5pt)
    #text(size: 13pt, weight: "medium", fill: rgb("#7dd3fc"))[
      Rancang Bangun Sistem Peringatan Dini Banjir Berbasis Array 3-Sensor Spasio-Temporal TDMA, Model Hidraulika Manning, Deep Learning LSTM #emph[In-Process], Sitrep Advisor BNPB, dan Digital Twin 3D 3-Ruang
    ]

    #v(24pt)
    #line(length: 100%, stroke: 0.8pt + rgb("#334155"))
    #v(16pt)

    #grid(
      columns: (1.5fr, 1fr),
      gutter: 24pt,
      [
        #text(size: 9pt, weight: "bold", fill: rgb("#94a3b8"))[DISUSUN OLEH TIM PENELITI] \
        #v(6pt)
        #grid(
          columns: (auto, auto),
          column-gutter: 20pt,
          row-gutter: 6pt,
          [#text(size: 10.8pt, weight: "semibold", fill: white)[1. Fathan Orvala]], [#text(size: 10.8pt, fill: rgb("#94a3b8"))[25051204271]],
          [#text(size: 10.8pt, weight: "semibold", fill: white)[2. Kevin Dzaky Hendratama]], [#text(size: 10.8pt, fill: rgb("#94a3b8"))[25051204293]],
          [#text(size: 10.8pt, weight: "semibold", fill: white)[3. Dammar Sanggalie]], [#text(size: 10.8pt, fill: rgb("#94a3b8"))[25051204254]],
          [#text(size: 10.8pt, weight: "semibold", fill: white)[4. Aditya Putra Wicaksana]], [#text(size: 10.8pt, fill: rgb("#94a3b8"))[25051204384]],
        )
      ],
      [
        #block(width: 100%, fill: rgb("#1e293b"), stroke: 0.8pt + rgb("#334155"), radius: 6pt, inset: 13pt)[
          #text(size: 8.8pt, weight: "bold", fill: rgb("#94a3b8"))[DOSEN PENGAMPU] \
          #v(4pt)
          #text(size: 12.2pt, weight: "bold", fill: rgb("#38bdf8"))[Azis Suroni, S.Kom., M.Kom.] \
          #v(10pt)
          #text(size: 8.8pt, weight: "bold", fill: rgb("#94a3b8"))[TOPIK TELEMETRI MQTT] \
          #v(2pt)
          #text(size: 9pt, fill: rgb("#cbd5e1"))[`ti2024i/kelompok3/smartflood/data`]
        ]
      ]
    )
    #v(22pt)
    #align(center)[
      #box(fill: rgb("#0b1322"), stroke: 0.6pt + rgb("#334155"), radius: 4pt, inset: (x: 14pt, y: 6pt))[
        #text(size: 8.8pt, fill: rgb("#94a3b8"))[Hardware ESP32 3-Sensor TDMA  ·  Backend Go + LSTM Embedded  ·  Dashboard Next.js 14 3D Digital Twin]
      ]
    ]
  ]
]
#pagebreak()

// =====================================================================
// SLIDE 2: AGENDA & RINGKASAN EKSEKUTIF
// =====================================================================
#slide("Agenda Presentasi & Ringkasan Pencapaian Sistem", subjudul: "Gambaran menyeluruh dari perangkat keras hingga kecerdasan buatan & antarmuka 3D", num: "2 / 13")[
  #grid(
    columns: (1fr, 1fr, 1fr, 1fr),
    gutter: 10pt,
    kpi-box("3 Sensor", "Pada 1 ESP32", sub: "TDMA 60–150 ms bebas crosstalk", val-col: primary, bg-col: sky-bg, bd-col: sky-bd),
    kpi-box("0,9537", "Skor R² Uji LSTM", sub: "RMSE 4,45 cm · 95% PI: 94,67%", val-col: violet, bg-col: vio-bg, bd-col: vio-bd),
    kpi-box("0,177 ms", "Latensi AI Go", sub: "In-process //go:embed sub-ms", val-col: teal, bg-col: teal-bg, bd-col: teal-bd),
    kpi-box("17/17", "Uji Unit Backend", sub: "100% PASS + Build Next.js OK", val-col: emerald, bg-col: em-bg, bd-col: em-bd),
  )
  #v(12pt)
  #grid(
    columns: (1fr, 1fr),
    gutter: 14pt,
    [
      #card(title: "Alur Pembahasan Presentasi", height-val: 196pt)[
        1. *Masalah & Kebaruan*: Keterbatasan sistem 1-sensor dan konsep array 3-sensor spasio-temporal (`S1 → S2 → S3`).
        2. *Arsitektur & Hardware*: Topologi 5 tingkat, jadwal TDMA anti-crosstalk, dual-transpor *HTTP POST & MQTT*, dan BOM (±Rp 254 rb).
        3. *AI & Model Hidraulika*: Prediksi elevasi & ETTF via *LSTM* serta perhitungan *kecepatan luapan datar (Manning + TOF)* dan *jarak genangan*.
        4. *Implementasi Dashboard & Demo*: *Digital Twin 3D 3-Ruang* (*shadcn/ui*), kalibrasi 1-klik, *Sitrep BNPB*, & demo alat langsung.
      ]
    ],
    [
      #card(title: "Empat Jawaban Utama yang Dihasilkan Sistem", border-col: sky-bd, fill-col: sky-bg, height-val: 196pt)[
        Sistem banjir konvensional hanya menjawab *"berapa tinggi air di satu titik saat ini?"*. Proyek kami memperluasnya menjadi empat jawaban operasional:
        - *Kapan* air akan meluap? → *LSTM 30-step + ETTF (detik/menit)*.
        - *Seberapa cepat* banjir datar menjalar? → *Manning + TOF `S1→S2` (`cm/dtk`)*.
        - *Sejauh apa* genangan mengancam warga? → *Runout Konservasi Massa (`cm/m`)*.
        - *Apa tindakan taktis petugas?* → *Sitrep BNPB + Broadcast WhatsApp 1-klik*.
      ]
    ]
  )
]

// =====================================================================
// SLIDE 3: LATAR BELAKANG & PERBANDINGAN
// =====================================================================
#slide("Latar Belakang & Kesenjangan Sistem Konvensional", subjudul: "Mengapa penambahan sensor S2 dan S3 pada arsitektur prediktif sangat krusial", num: "3 / 13")[
  #grid(
    columns: (1fr, 1fr),
    gutter: 14pt,
    [
      #card(title: "Kelemahan Pemantau Banjir Lama (1-Sensor)", title-col: rose, border-col: rose-bd, fill-col: rose-bg, height-val: 222pt)[
        1. *Deteksi Reaktif di Satu Titik*: Alarm baru berbunyi sesudah muka air melewati batas bahaya lokal di hulu.
        2. *Buta terhadap Dinamika Bidang Datar*: Tidak mengetahui *seberapa cepat* gelombang banjir merambat maupun *sejauh apa* jangkauan genangan pasca-pelimpasan tanggul.
        3. *Tanpa Estimasi Waktu Tiba (ETA & ETTF)*: Sektor hilir tidak memperoleh waktu emas persiapan evakuasi (*lead time*).
        4. *Ketergantungan Runtime Berat & Pelaporan Manual*: Inferensi AI di Python terpisah sulit di-deploy, dan operator harus menulis laporan darurat dari nol.
      ]
    ],
    [
      #card(title: "Solusi Terpadu Smart Flood 3-Sensor", title-col: primary, border-col: sky-bd, fill-col: sky-bg, height-val: 222pt)[
        1. *Pantau 3 Titik pada 1 ESP32 (`S1, S2, S3`)*: Membaca hulu, pelimpah, dan dataran hilir—kompatibel untuk rantai aliran satu rig maupun 3 wadah uji independen.
        2. *Fusi AI + Fisika Hidraulika*: Jaringan saraf *LSTM in-process* Go berpadu dengan hukum pelimpah ambang lebar & persamaan Manning.
        3. *Ekonomis & Andal*: Penambahan 2× HC-SR04 hanya +Rp 30 rb dengan *TDMA anti-crosstalk*, pemulihan pin `ECHO` macet, & *dead-zone clamp*.
        4. *Siap Operasional Kebencanaan*: Panel propagasi banjir, Digital Twin 3D 3-Ruang, serta generator otomatis *Sitrep BNPB*.
      ]
    ]
  )
  #v(10pt)
  #card(fill-col: white, border-col: rgb("#cbd5e1"), inset-val: 9pt)[
    #tag("FOKUS INOVASI", bg: vio-bg, bd: vio-bd, fg: violet) *Transformasi Nilai:* Mengubah modul ultrasonik murah menjadi sistem peringatan dini *prediktif* dan *spasio-temporal* yang dapat langsung diuji pada wadah demo skala meja maupun dikembangkan ke saluran drainase nyata.
  ]
]

// =====================================================================
// SLIDE 4: ARSITEKTUR 5 TINGKAT
// =====================================================================
#slide("Arsitektur Sistem 5 Tingkat (End-to-End Pipeline)", subjudul: "Integrasi terstruktur dari lapisan sensor fisik ESP32 hingga antarmuka web real-time", num: "4 / 13")[
  #v(2pt)
  #grid(
    columns: (1fr, auto, 1fr, auto, 1fr, auto, 1fr, auto, 1fr),
    gutter: 5pt,
    align: horizon,
    card(title: "1. Persepsi Tepi", title-col: primary, border-col: sky-bd, inset-val: 8pt, height-val: 118pt)[
      • ESP32 DevKit-C V4 \
      • 3× HC-SR04 (TDMA) \
      • LCD 16×2 I2C (`0x27`) \
      • 5 LED + Buzzer $1$ kHz
    ],
    [#text(size: 14pt, weight: "bold", fill: primary)[→]],
    card(title: "2. Jaringan IoT", title-col: teal, border-col: teal-bd, inset-val: 8pt, height-val: 118pt)[
      • *HTTP POST* LAN (`2 s`) \
      • *MQTT* `broker.emqx.io` (`300 ms`) \
      • JSON Dual-Schema (`sensor1-3Cm`)
    ],
    [#text(size: 14pt, weight: "bold", fill: teal)[→]],
    card(title: "3. Middleware Go", title-col: navy, inset-val: 8pt, height-val: 118pt)[
      • Normalisasi & validasi 3 zona \
      • SQLite WAL + migrasi `active_sensor` \
      • Stream *SSE* real-time
    ],
    [#text(size: 14pt, weight: "bold", fill: violet)[→]],
    card(title: "4. AI & Hidraulika", title-col: violet, border-col: vio-bd, inset-val: 8pt, height-val: 118pt)[
      • *LSTM* `//go:embed` (`0,177 ms`) \
      • Manning & TOF `S1→S2` \
      • *Sitrep Advisor* BNPB
    ],
    [#text(size: 14pt, weight: "bold", fill: amber)[→]],
    card(title: "5. Dashboard Web", title-col: amber, border-col: amb-bd, inset-val: 8pt, height-val: 118pt)[
      • Next.js 14 + *shadcn/ui* \
      • *3D 3-Ruang* Three.js \
      • Hidrograf + Preset `30/100 cm`
    ],
  )
  #v(10pt)
  #grid(
    columns: (1fr, 1fr),
    gutter: 12pt,
    card(title: "Keunggulan Ingesti Dual-Schema (service.go)", title-col: primary, border-col: sky-bd, fill-col: sky-bg, inset-val: 9pt)[
      Server Go menerima payload fisik *`sensor1Cm..sensor3Cm` + `activeSensor`* maupun *`distanceS1Cm..distanceS3Cm`*, serta tetap aman bila baru 1–2 sensor terhubung (*partial hookup*).
    ],
    card(title: "Fleksibilitas Transpor & Mode Operasional", title-col: emerald, border-col: em-bd, fill-col: em-bg, inset-val: 9pt)[
      Tersedia 3 jalur operasional siap pakai: *Demo Sintetis 3-Zona* (`DEMO_MODE=true`), *HTTP POST Lokal* (`smart_flood_esp32.ino`), serta *MQTT Cloud Real-Time* (`smart_flood_esp32_mqtt.ino`).
    ],
  )
]

// =====================================================================
// SLIDE 5: TOPOLOGI ARRAY 3-SENSOR
// =====================================================================
#slide("Inovasi Inti: Topologi Array 3-Sensor Spasio-Temporal", subjudul: "Satu mikrokontroler mengukur dinamika air lintas tiga zona berurutan maupun tiga wadah uji", num: "5 / 13")[
  #align(center)[#image("/figure/skema-3-sensor.png", width: 83%)]
  #v(4pt)
  #grid(
    columns: (1fr, 1fr, 1fr),
    gutter: 10pt,
    card(border-col: sky-bd, inset-val: 8pt)[
      #tag("ZONA 1 / WADAH A") *S1 Hulu (`GPIO 5 / 18`)* \
      Mengukur elevasi reservoir utama $h_1$, laju $d h slash d t$, serta menjadi input utama peramalan LSTM & ETTF.
    ],
    card(border-col: teal-bd, inset-val: 8pt)[
      #tag("ZONA 2 / WADAH B", bg: teal-bg, bd: teal-bd, fg: teal) *S2 Pelimpah (`GPIO 19 / 23`)* \
      Mendeteksi limpasan melewati tanggul dan mengukur kecepatan gelombang nyata ($v_"obs" = L_(12) slash Delta t_(12)$).
    ],
    card(border-col: amb-bd, inset-val: 8pt)[
      #tag("ZONA 3 / WADAH C", bg: amb-bg, bd: amb-bd, fg: amber) *S3 Hilir (`GPIO 16 / 17`)* \
      Memverifikasi jarak jangkauan banjir datar (*runout*) serta memicu alarm bahaya lintas-ruang (*worst-case*).
    ],
  )
]

// =====================================================================
// SLIDE 6: HARDWARE TDMA, RELIABILITAS & BOM
// =====================================================================
#slide("Perancangan Perangkat Keras TDMA, Reliabilitas & BOM", subjudul: "Firmware ganda (HTTP POST & MQTT), anti-crosstalk akustik, dan proteksi error sensor", num: "6 / 13")[
  #grid(
    columns: (1.28fr, 0.92fr),
    gutter: 12pt,
    [
      #card(title: "Jadwal TDMA & Peta Pin Bebas Konflik ESP32", inset-val: 10pt, height-val: 266pt)[
        Ketiga HC-SR04 dipicu bergantian (`150 ms` pada mode HTTP / `60 ms` pada mode MQTT) agar pantulan $40" kHz"$ meredam ($> 20"–"51" m"$) dan terbebas dari *crosstalk*.
        #v(6pt)
        #set text(size: 9pt)
        #table(
          columns: (1.05fr, 0.85fr, 1.45fr),
          inset: 5pt,
          [*Modul Hardware*], [*GPIO ESP32*], [*Fitur Keandalan Firmware*],
          [Ultrasonik `S1 / S2 / S3`], [`5/18, 19/23, 16/17`], [Pulih *stuck `ECHO`*; *clamp* `< 2 cm → 2 cm`],
          [LCD 16×2 I2C (`0x27`)], [`21 (SDA) / 22 (SCL)`], [Tampil jarak A/B/C & pemicu aktif],
          [5 LED (H, K, 3× Merah)], [`25, 26, 27, 33, 32`], [Strobo / indikator merah per wadah A–B–C],
          [Buzzer Piezo], [`GPIO 14`], [PWM $1000" Hz"$ aktif seketika saat Bahaya],
          [Wi-Fi HTTP / MQTT], [`8080` / `emqx:1883`], [Reconnect *non-blocking*; HTTP timeout `3 s`],
        )
      ]
    ],
    [
      #card(title: "Estimasi Biaya Prototipe (BOM)", inset-val: 10pt, height-val: 266pt)[
        #set text(size: 9.5pt)
        #table(
          columns: (1.6fr, 0.8fr),
          stroke: (x, y) => if y == 0 { (bottom: 0.7pt + slate) } else { (bottom: 0.35pt + rgb("#e2e8f0")) },
          inset: 4.5pt,
          [*Komponen*], [*Estimasi*],
          [1× ESP32 DevKit-C V4], [Rp 55.000],
          [3× HC-SR04 Ultrasonik], [Rp 45.000],
          [1× LCD 16×2 + I2C], [Rp 28.000],
          [5 LED, Buzzer, Res, Kabel], [Rp 36.000],
          [Wadah Uji 3-Zona Akrilik], [Rp 65.000],
          [Kabel & Adaptor 5V 2A], [Rp 25.000],
        )
        #v(8pt)
        #block(width: 100%, fill: sky-bg, stroke: 0.8pt + sky-bd, radius: 5pt, inset: 8pt)[
          #align(center)[
            #text(size: 10.5pt, weight: "bold", fill: primary)[Total Biaya Perakitan: ±Rp 254.000] \
            #text(size: 8.3pt, fill: slate)[(+2 sensor hanya +Rp 30.000 dibanding prototipe 1 sensor)]
          ]
        ]
      ]
    ]
  )
]

// =====================================================================
// SLIDE 7: REALISASI FISIK & KONSEP LAPANGAN
// =====================================================================
#slide("Realisasi Alat Uji Fisik & Rancangan Pengembangan IP65", subjudul: "Bukti perakitan perangkat keras tim, konsep rig akrilik 3-zona, dan stasiun lapangan", num: "7 / 13")[
  #grid(
    columns: (1fr, 1fr, 1fr),
    gutter: 12pt,
    [
      #card(title: "1. Uji Fisik Meja Tim", inset-val: 8pt)[
        #align(center)[#image("/figure/foto-hardware.jpg", width: 100%, height: 185pt, fit: "cover")]
        #v(5pt)
        #text(size: 9pt)[Purwarupa nyata menggunakan wadah uji fisik, ESP32, sensor ultrasonik, dan LCD 16×2 I2C menyala.]
      ]
    ],
    [
      #card(title: "2. Konsep Rig Lab 3-Zona", inset-val: 8pt)[
        #align(center)[#image("/figure/prototipe-3sensor-lab.jpg", width: 100%, height: 185pt, fit: "cover")]
        #v(5pt)
        #text(size: 9pt)[Model rig akrilik berrel aluminium (`S1` tangki hulu, `S2` pelimpah, `S3` dataran pemukiman) & boks kendali.]
      ]
    ],
    [
      #card(title: "3. Konsep Stasiun Lapangan IP65", inset-val: 8pt)[
        #align(center)[#image("/figure/prototipe-lapangan-ip65.jpg", width: 100%, height: 185pt, fit: "cover")]
        #v(5pt)
        #text(size: 9pt)[Pengembangan kanal drainase terbuka dengan boks kedap air IP65, panel surya, & sensor `JSN-SR04T`.]
      ]
    ]
  )
]

// =====================================================================
// SLIDE 8: HIDRAULIKA LUAPAN DATAR & RUNOUT
// =====================================================================
#slide("Model Fisika: Kecepatan Luapan Datar & Jarak Genangan", subjudul: "Menjawab seberapa cepat dan jauh air menyebar pada bidang datar pasca-pelimpasan", num: "8 / 13")[
  #grid(
    columns: (1fr, 1fr),
    gutter: 14pt,
    [
      #card(title: "Tahap 1 & 2: Debit Pelimpah & Kecepatan Manning", border-col: teal-bd, inset-val: 10pt, height-val: 215pt)[
        Ketika tinggi muka air $h_1$ melampaui bibir tanggul $h_"crest"$ ($H = max(0, h_1 - h_"crest")/100$): \
        #v(4pt)
        *1. Pelimpah Ambang Lebar (Debit Satuan):*
        $ q = C_d sqrt(g) dot H^(3 slash 2) approx 1,705 dot H^(3 slash 2) quad ["m"^2"/dtk"] $
        *2. Keseimbangan Aliran Seragam Manning:*
        $ y_"eq" = (frac(q dot n, sqrt(S_0)))^(3 slash 5), quad v_"manning" = frac(1, n) dot y_"eq"^(2 slash 3) dot sqrt(S_0) $
        #block(width: 100%, fill: teal-bg, radius: 4pt, inset: 7pt)[
          *Contoh Uji Lab* ($H=5" cm", n=0,025, S_0=0,008$): \
          $q = 0,01905" m"^2"/dtk"$ · $y_"eq" approx 4,32" cm"$ · *$v_"manning" approx 44,1" cm/dtk"$*
        ]
      ]
    ],
    [
      #card(title: "Tahap 3: Fusi Celeritas & Batas Runout Konservasi Massa", border-col: sky-bd, inset-val: 10pt, height-val: 215pt)[
        *3. Fusi Kecepatan Empiris (`S1 → S2`):* \
        Sensor pelimpah `S2` mengukur kecepatan gelombang nyata via *Time-of-Flight & cross-correlation* ($r >= 0,45$):
        $ v_"obs" = frac(L_(12), Delta t_(12)), quad v_"efektif" = 0,6 dot v_"manning" + 0,4 dot v_"obs" $
        *4. Jarak Jangkauan Genangan Maksimum (`Runout`):*
        $ R_"spread" = min(v_"efektif" dot t_"aktif", quad frac(V_"surplus", W dot max(y_"eq", 0.005))) $
        #block(width: 100%, fill: sky-bg, radius: 4pt, inset: 7pt)[
          *Keluaran ke Operator:* Kecepatan (`cm/dtk`), jarak genangan (`cm/m`), *ETA S2* & *ETA S3*, & validasi di `S3`.
        ]
      ]
    ]
  )
  #v(8pt)
  #card(fill-col: white, border-col: rgb("#cbd5e1"), inset-val: 8pt)[
    #tag("IMPLEMENTASI NYATA", bg: teal-bg, bd: teal-bd, fg: teal) Seluruh persamaan fisika dijalankan di `backend/internal/calculation/hydraulic.go` & `backend/internal/ai/spatial.go` sehingga jarak `L12`, `L23`, lebar dataran `W`, kemiringan `S0`, serta kekasaran `Manning n` dapat disesuaikan dinamis lewat web dashboard.
  ]
]

// =====================================================================
// SLIDE 9: DEEP LEARNING LSTM IN-PROCESS
// =====================================================================
#slide("Kecerdasan Buatan: LSTM In-Process & Estimasi Waktu Luap", subjudul: "Dilatih BPTT + Adam pada 3.940 hidrograf & disematkan langsung ke biner Go (//go:embed)", num: "9 / 13")[
  #grid(
    columns: (0.95fr, 1.15fr),
    gutter: 12pt,
    [
      #align(center)[#image("/figure/lstm-training-loss.png", width: 97%)]
      #v(4pt)
      #card(border-col: vio-bd, fill-col: vio-bg, inset-val: 8pt)[
        #set text(size: 8.8pt)
        #table(
          columns: (1.25fr, 0.7fr, 0.7fr, 0.75fr),
          inset: 3.2pt,
          [*Horizon (591 Data Uji)*], [*RMSE*], [*MAE*], [*R²*],
          [Dekat (Step +8)], [2,13 cm], [1,52 cm], [0,9895],
          [Menengah (Step +15)], [3,75 cm], [2,66 cm], [0,9668],
          [Jauh (Step +30)], [7,62 cm], [5,23 cm], [0,8622],
          [*Keseluruhan (30 Step)*], [*4,45 cm*], [*2,73 cm*], [*0,9537*],
        )
        #v(2pt)
        *Cakupan Empiris 95% CI:* `94,67%` · *Arsitektur:* `hidden=32, window=30`
      ]
    ],
    [
      #align(center)[#image("/figure/lstm-forecast-eval.png", width: 100%)]
      #v(4pt)
      #card(title: "Mengapa Disematkan In-Process di Go (//go:embed)?", title-col: primary, border-col: sky-bd, fill-col: sky-bg, inset-val: 8pt)[
        #text(size: 8.8pt)[
          1. *ETTF & Pita 95% CI Seketika*: Proyeksi 30 langkah ke depan memprediksi kapan tanggul terlampaui (`< 0,2 ms`). \
          2. *Zero Python Dependency Saat Demo*: Cukup jalankan `./run.sh` — bobot JSON LSTM termuat di memori server Go tanpa Docker/Flask/PyTorch terpisah.
        ]
      ]
    ]
  )
]

// =====================================================================
// SLIDE 10: DASHBOARD WEB SHADCN UI & 3D 3-CHAMBER TWIN
// =====================================================================
#slide("Antarmuka Dashboard Modern (Next.js 14 + Digital Twin 3D)", subjudul: "Redesain shadcn/ui dengan 3 tab intuitif, akuarium 3-ruang A/B/C, dan kalibrasi instan", num: "10 / 13")[
  #grid(
    columns: (1fr, 1fr),
    gutter: 12pt,
    [
      #card(title: "Tab 1 — Ringkasan & Digital Twin 3D (Wadah A, B, C)", border-col: sky-bd, inset-val: 9pt, height-val: 162pt)[
        • *Executive Hero Status*: Banner status langsung (`AMAN / SIAGA / BAHAYA`), metrik pengisi, & peringatan kritis. \
        • *Akuarium 3-Ruang (`TankScene.tsx`)*: Sekat akrilik transparan, dasar kerikil (*gravel*), efek kilau kaustik, gelombang dinamis, & penanda sensor aktif (`S1/S2/S3 ●`). \
        • *Panel Propagasi Luapan (`SpatialRunoutPanel`)*: Kecepatan datar `cm/dtk`, `Obs S1→S2`, jarak *runout*, & ETA.
      ]
    ],
    [
      #card(title: "Tab 2 (AI & Sitrep) + Tab 3 (Hardware & Preset)", border-col: teal-bd, inset-val: 9pt, height-val: 162pt)[
        • *Grafik Hidrograf + LSTM (`Tab 2`)*: Kurva aktual `S1, S2, S3` + garis proyeksi LSTM & pita `95% CI` + Sitrep BNPB. \
        • *Dual-Mode Pairing (`Tab 3`)*: Salin langsung URL `HTTP POST` maupun kredensial MQTT `broker.emqx.io` + Switch Demo/Live. \
        • *2 Preset Kalibrasi 1-Klik (`TankConfigForm`)*: *Maket Daratan (`30 cm` · Siaga `20/15 cm`)* & *Rig Lab (`100 cm`)*.
      ]
    ]
  )
  #v(8pt)
  #card(title: "Peta Alur Komponen UI Dashboard Real-Time (SSE 2 Detik · http://localhost:3000)", fill-col: rgb("#f1f5f9"), border-col: rgb("#cbd5e1"), inset-val: 8pt)[
    #grid(
      columns: (1fr, auto, 1fr, auto, 1fr, auto, 1fr),
      gutter: 5pt,
      align: center + horizon,
      block(fill: white, stroke: 0.7pt + sky-bd, radius: 4pt, inset: 6pt)[*Hero Status* \ Badge `AMAN/SIAGA/BAHAYA`],
      [#text(weight: "bold", fill: primary)[→]],
      block(fill: white, stroke: 0.7pt + teal-bd, radius: 4pt, inset: 6pt)[*3D Aquarium A | B | C* \ Sekat & Gelombang Live],
      [#text(weight: "bold", fill: primary)[→]],
      block(fill: white, stroke: 0.7pt + vio-bd, radius: 4pt, inset: 6pt)[*LSTM + Runout Panel* \ ETTF, `cm/dtk` & ETA],
      [#text(weight: "bold", fill: primary)[→]],
      block(fill: white, stroke: 0.7pt + amb-bd, radius: 4pt, inset: 6pt)[*Sitrep + Preset Alat* \ Broadcast WA & `30/100 cm`],
    )
  ]
]

// =====================================================================
// SLIDE 11: SITREP ADVISOR BNPB
// =====================================================================
#slide("Otomasi Laporan Darurat (Sitrep Advisor) & Asisten Taktis", subjudul: "Mengubah data telemetri mentah menjadi panduan SOP kebencanaan siap kirim dalam < 1 ms", num: "11 / 13")[
  #grid(
    columns: (1.12fr, 0.88fr),
    gutter: 14pt,
    [
      #card(title: "Mekanisme Sitrep Engine (backend/internal/ai/sitrep.go)", height-val: 188pt)[
        1. *Grounded Data Binding*: Mengambil nilai terukur `S1/S2/S3`, laju kenaikan $d h slash d t$, sisa *ETTF*, kecepatan rambat $v_"efektif"$, dan jarak *runout*.
        2. *Zero-Hallucination NLG (`BNPB-Sitrep-NLG-v1`)*: Mesin aturan deterministik memastikan *nol kesalahan angka* meski berjalan 100% *offline* tanpa API berbayar.
        3. *Peningkatan Opsional LLM*: Mendukung kunci `SMARTFLOOD_LLM_API_KEY` (kompatibel OpenAI) untuk narasi lanjutan.
        4. *Siap Diseminasi*: Satu klik tombol *Salin* menghasilkan draf *WhatsApp Broadcast* terstruktur.
      ]
    ],
    [
      #card(title: "Contoh Pertanyaan Asisten Taktis AI", title-col: violet, border-col: vio-bd, fill-col: vio-bg, height-val: 188pt)[
        • _"Seberapa cepat luapan datar & sejauh apa jaraknya?"_ \
        • _"Kapan perkiraan air meluap (ETTF)?"_ \
        • _"Berapa sisa kapasitas reservoir saat ini?"_ \
        • _"Apa rekomendasi SOP mitigasi pada level ini?"_ \
        • _"Bagaimana performa akurasi model LSTM?"_ \
        #v(4pt)
        #text(size: 8.5pt, fill: slate)[Menjawab instan memakai angka telemetri & hidraulika terkini.]
      ]
    ]
  )
  #v(8pt)
  #card(fill-col: em-bg, border-col: em-bd, inset-val: 8pt)[
    #tag("CONTOH KELUARAN WHATSAPP BROADCAST OTOMATIS", bg: white, bd: em-bd, fg: emerald) \
    #v(2pt)
    #text(size: 8.8pt, fill: slate)[
      `[PERINGATAN DINI SMARTFLOOD] Status: SIAGA | Hulu A: 18,5 cm · Laju naik: +4,2 cm/mnt · Perkiraan melimpas: ±3 mnt | Kecepatan datar estimasi: 31,4 cm/dtk. Warga hilir dimohon siaga dan pantau akses saluran.`
    ]
  ]
]

// =====================================================================
// SLIDE 12: VERIFIKASI SISTEM & RENCANA DEMO LANGSUNG
// =====================================================================
#slide("Hasil Pengujian Verifikasi Sistem & Agenda Demo", subjudul: "Seluruh pengujian backend Go dan kompilasi antarmuka web lolos 100% tanpa galat", num: "12 / 13")[
  #card(title: "Rekapitulasi Uji Unit, Benchmark Performa AI & Build Produksi", inset-val: 9pt)[
    #set text(size: 9.2pt)
    #table(
      columns: (1.15fr, 1.55fr, 1.05fr),
      inset: 5pt,
      [*Komponen Pengujian*], [*Perintah & Cakupan Verifikasi*], [*Hasil Terukur Nyata*],
      [Kalkulasi & Hidraulika (`calculation`)], [`go test -count=1 ./internal/calculation/...` (10 uji air + 3 uji pelimpah & Manning)], [*13 / 13 PASS* (`0,411 s`)],
      [AI LSTM & Spasial (`ai`)], [`go test -count=1 ./internal/ai/...` (LSTM 95% CI, celeritas `S1→S2`, runout, Sitrep & chat)], [*3 / 3 PASS* (`0,235 s`)],
      [Ingesti Multi-Sensor (`service`)], [`go test -count=1 ./internal/service/...` (skema `distanceS1-3Cm`, `sensor1-3Cm` & parsial)], [*1 / 1 PASS* (5 skenario)],
      [Benchmark Inferensi Go], [`go test -bench=BenchmarkLSTMInference -benchtime=2s ./internal/ai` (Apple M1)], [*0,177 ms/op* (`13.257` ops)],
      [Kompilasi Frontend Next.js 14], [`npm run build` (TypeScript strict, shadcn/ui, React Three Fiber 3-Ruang, Recharts)], [*OK* (`/` `150 kB`, JS `249 kB`)],
    )
  ]
  #v(8pt)
  #card(title: "Agenda Validasi Demo Langsung Saat Presentasi ke Dosen", title-col: primary, border-col: sky-bd, fill-col: sky-bg, inset-val: 9pt)[
    #grid(
      columns: (1fr, 1fr, 1fr),
      gutter: 12pt,
      [*1. Akurasi Sensor vs Mistar* \ Membandingkan tinggi target / air pada wadah A, B, C terhadap Serial Monitor ESP32 & dashboard.],
      [*2. Respon Aktuator & Dual-Link* \ Menguji transisi Hijau → Kuning → Merah + Buzzer & pembaruan real-time HTTP/MQTT ke 3D Twin.],
      [*3. Evaluasi & Masukan Dosen* \ Mencatat saran pengujian dari Bapak Dosen ke kolom khusus Bab IV Laporan Akhir.],
    )
  ]
]

// =====================================================================
// SLIDE 13: KESIMPULAN & PENUTUP
// =====================================================================
#page(paper: "presentation-16-9", margin: 0pt, fill: navy, header: none, footer: none)[
  #pad(x: 38pt, y: 30pt)[
    #text(size: 10pt, weight: "bold", fill: rgb("#38bdf8"))[PENUTUP & SESI DEMONSTRASI]
    #v(4pt)
    #text(size: 21pt, weight: "bold", fill: white)[Kesimpulan Utama Proyek]
    #v(14pt)

    #grid(
      columns: (1fr, 1fr, 1fr),
      gutter: 12pt,
      block(width: 100%, height: 92pt, fill: rgb("#1e293b"), stroke: 0.8pt + rgb("#38bdf8"), radius: 6pt, inset: 11pt)[
        #text(size: 10.5pt, weight: "bold", fill: rgb("#38bdf8"))[1. Praktis & Terjangkau] \
        #v(4pt)
        #text(size: 9.5pt, fill: rgb("#e2e8f0"))[Satu ESP32 mengendalikan 3× HC-SR04 secara TDMA bebas *crosstalk* dengan biaya ±Rp 254 rb & dukungan HTTP/MQTT.]
      ],
      block(width: 100%, height: 92pt, fill: rgb("#1e293b"), stroke: 0.8pt + rgb("#2dd4bf"), radius: 6pt, inset: 11pt)[
        #text(size: 10.5pt, weight: "bold", fill: rgb("#2dd4bf"))[2. Prediktif + Berbasis Fisika] \
        #v(4pt)
        #text(size: 9.5pt, fill: rgb("#e2e8f0"))[LSTM *in-process* (`R² = 0,9537`) + Manning Runout menghitung kecepatan & jarak genangan dalam `0,177 ms`.]
      ],
      block(width: 100%, height: 92pt, fill: rgb("#1e293b"), stroke: 0.8pt + rgb("#c084fc"), radius: 6pt, inset: 11pt)[
        #text(size: 10.5pt, weight: "bold", fill: rgb("#c084fc"))[3. Siap Operasional & Teruji] \
        #v(4pt)
        #text(size: 9.5pt, fill: rgb("#e2e8f0"))[Dashboard 3-Ruang *shadcn/ui*, Sitrep BNPB, `17/17` Go tests PASS, & siap demo live saat ini.]
      ],
    )

    #v(26pt)
    #align(center)[
      #text(size: 24pt, weight: "bold", fill: white)[TERIMA KASIH] \
      #v(5pt)
      #text(size: 12pt, fill: rgb("#7dd3fc"))[Mohon arahan, masukan, serta pertanyaan dari Bapak Dosen dan rekan-rekan sekalian.] \
      #v(14pt)
      #block(fill: rgb("#0b1322"), stroke: 1pt + rgb("#38bdf8"), radius: 6pt, inset: (x: 18pt, y: 10pt))[
        #text(size: 9.8pt, fill: white)[
          *Jalankan Demo Live*: `./run.sh` → Dashboard `http://localhost:3000` · Backend Go `:8080` · MQTT `broker.emqx.io`
        ]
      ]
    ]
  ]
]

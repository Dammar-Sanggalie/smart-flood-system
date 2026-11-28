// =====================================================================
// Slide Presentasi Sidang / Demo Proyek IoT (16:9, 12 Slide)
// =====================================================================

#set document(
  title: "Presentasi Proyek Smart Flood 3-Sensor AI-IoT",
  author: ("Fathan Orvala", "Kevin Dzaky Hendratama", "Dammar Sanggalie", "Aditya Putra Wicaksana"),
)

#set page(
  paper: "presentation-16-9",
  margin: (top: 0pt, bottom: 0pt, left: 0pt, right: 0pt),
  fill: rgb("#f8fafc"),
)

#set text(font: "Times New Roman", size: 12.5pt, fill: rgb("#0f172a"), lang: "id")

#let primary = rgb("#0369a1")
#let navy = rgb("#0f172a")
#let accent = rgb("#7c3aed")

#let card(title: none, border-col: rgb("#e2e8f0"), fill-col: white, body) = block(
  width: 100%,
  fill: fill-col,
  stroke: 1pt + border-col,
  radius: 7pt,
  inset: 10pt,
)[
  #if title != none [
    #text(size: 11.5pt, weight: "bold", fill: navy)[#title]
    #v(4pt)
  ]
  #body
]

#let slide(judul, subjudul: none, num: "1 / 12", body) = {
  box(width: 100%, height: 100%)[
    // Top Header Bar
    #block(width: 100%, fill: navy, inset: (x: 24pt, y: 12pt))[
      #grid(
        columns: (1fr, auto),
        align: horizon,
        [
          #text(size: 16pt, weight: "bold", fill: white)[#judul]
          #if subjudul != none [
            \ #text(size: 10pt, fill: rgb("#93c5fd"))[#subjudul]
          ]
        ],
        [#image("/figure/logo-unesa.png", height: 28pt)]
      )
    ]
    // Content area
    #pad(x: 24pt, y: 12pt)[#body]
    // Footer fixed bottom
    #place(bottom + left, dx: 24pt, dy: -8pt)[
      #text(size: 9pt, fill: rgb("#64748b"))[Kelompok 3 TI 2024I · Universitas Negeri Surabaya · Smart Flood 3-Sensor AI-IoT]
    ]
    #place(bottom + right, dx: -24pt, dy: -8pt)[
      #text(size: 9.5pt, weight: "bold", fill: primary)[Slide #num]
    ]
  ]
  pagebreak(weak: true)
}

// ── SLIDE 1: COVER ──────────────────────────────────────────────────────
#box(width: 100%, height: 100%, fill: navy)[
  #pad(x: 36pt, y: 30pt)[
    #grid(
      columns: (auto, 1fr),
      gutter: 16pt,
      align: horizon,
      [#image("/figure/logo-unesa.png", height: 64pt)],
      [
        #text(size: 11pt, weight: "bold", fill: rgb("#38bdf8"))[PROYEK PENELITIAN & REKAYASA INTERNET OF THINGS (2026)] \
        #text(size: 10.5pt, fill: rgb("#cbd5e1"))[S1 Teknik Informatika · Fakultas Teknik · Universitas Negeri Surabaya]
      ]
    )
    #v(24pt)
    #text(size: 24pt, weight: "bold", fill: white)[
      SMART FLOOD EARLY WARNING SYSTEM
    ] \
    #v(4pt)
    #text(size: 14pt, fill: rgb("#7dd3fc"))[
      Array 3-Sensor Spasio-Temporal TDMA, Model Hidraulika Manning, Deep Learning LSTM #emph[In-Process], Sitrep Advisor BNPB & 3D Digital Twin
    ]
    #v(22pt)
    #line(length: 100%, stroke: 0.8pt + rgb("#334155"))
    #v(14pt)
    #grid(
      columns: (1.5fr, 1fr),
      gutter: 20pt,
      [
        #text(size: 10.5pt, weight: "bold", fill: rgb("#94a3b8"))[TIM KELOMPOK 3 TI 2024I] \
        #v(4pt)
        #text(size: 11.5pt, fill: white)[
          • Fathan Orvala (25051204271) \
          • Kevin Dzaky Hendratama (25051204293) \
          • Dammar Sanggalie (25051204254) \
          • Aditya Putra Wicaksana (25051204384)
        ]
      ],
      [
        #text(size: 10.5pt, weight: "bold", fill: rgb("#94a3b8"))[DOSEN PENGAMPU] \
        #v(4pt)
        #text(size: 12pt, weight: "bold", fill: rgb("#38bdf8"))[Azis Suroni, S.Kom., M.Kom.]
      ]
    )
  ]
]
#pagebreak()

// ── SLIDE 2: LATAR BELAKANG ─────────────────────────────────────────────
#slide("Latar Belakang & Kesenjangan Sistem Konvensional", subjudul: "Mengapa sistem 1-sensor konvensional tidak cukup?", num: "2 / 12")[
  #grid(
    columns: (1fr, 1fr),
    gutter: 16pt,
    [
      #card(title: "Keterbatasan Pemantau Banjir Lama", border-col: rgb("#fecdd3"), fill-col: rgb("#fff1f2"))[
        1. *Cuma Reaktif di 1 Titik*: Alarm baru berbunyi sesudah air melampaui batas bahaya lokal.
        2. *Buta terhadap Luapan Datar*: Tidak tahu *seberapa cepat* gelombang banjir mengalir setelah melewati tanggul maupun *sejauh apa jarak* genangannya menjalar di daratan.
        3. *Tanpa Estimasi Waktu (ETTF)*: Tidak memproyeksikan tren ke depan.
        4. *Laporan Kebencanaan Manual*: Operator harus menyusun imbauan darurat dari nol.
      ]
    ],
    [
      #card(title: "Solusi Terpadu Smart Flood 3-Sensor", border-col: rgb("#bae6fd"), fill-col: rgb("#f0f9ff"))[
        1. *Array 3 Lokasi (`S1 → S2 → S3`)*: Membaca ketinggian hulu, limpasan pelimpah, serta dampak di dataran hilir secara serentak pada 1 ESP32.
        2. *AI Prediktif + Hidraulika*: Menggabungkan *LSTM _in-process_* Go dan hukum *Manning + Cross-Correlation*.
        3. *Kompak & Siap Demo*: Biaya tambah hanya 2 sensor (~Rp 30 rb) pada satu papan ESP32.
        4. *Otomasi BNPB/BPBD*: Laporan *Sitrep* & broadcast warga 1-klik.
      ]
    ]
  )
]

// ── SLIDE 3: ARSITEKTUR & SKEMA 3-SENSOR ────────────────────────────────
#slide("Inovasi Inti: Arsitektur Array 3-Sensor Spasio-Temporal", subjudul: "Satu mikrokontroler ESP32 mengukur gelombang dari hulu ke dataran hilir", num: "3 / 12")[
  #align(center)[#image("/figure/skema-3-sensor.png", width: 88%)]
  #v(6pt)
  #grid(
    columns: (1fr, 1fr, 1fr),
    gutter: 10pt,
    card(border-col: rgb("#bae6fd"))[*S1 Hulu (`GPIO 5/18`)* \ Elevasi utama $h_1$, tren $d h slash d t$, dan pemicu model LSTM + ETTF.],
    card(border-col: rgb("#99f6e4"))[*S2 Pelimpah (`GPIO 19/23`)* \ Deteksi limpasan melewati tanggul ($70%$) & kecepatan rambat terukur $v_"obs"$.],
    card(border-col: rgb("#fed7aa"))[*S3 Hilir (`GPIO 16/17`)* \ Verifikasi jarak genangan datar (*runout*) & prioritas alarm bahaya.],
  )
]

// ── SLIDE 4: HARDWARE TDMA & BOM ────────────────────────────────────────
#slide("Rancangan Perangkat Keras TDMA Anti-Crosstalk & BOM", subjudul: "Efisien, bebas tabrakan sinyal 40 kHz, dan mudah dirakit mahasiswa", num: "4 / 12")[
  #grid(
    columns: (1.2fr, 1fr),
    gutter: 14pt,
    [
      #card(title: "Mekanisme TDMA Round-Robin (120 ms)")[
        Ketiga HC-SR04 ditembakkan bergantian tiap `120 ms` (siklus `360 ms`). Jeda `120 ms` memberi ruang redam akustik $> 41$ meter sehingga nol _crosstalk_.
        #v(6pt)
        #table(
          columns: (1fr, 0.9fr, 0.9fr),
          inset: 4pt,
          [*Modul*], [*Pin ESP32*], [*TDMA*],
          [HC-SR04 S1], [`5 / 18`], [`t = 0 ms`],
          [HC-SR04 S2], [`19 / 23`], [`t = 120 ms`],
          [HC-SR04 S3], [`16 / 17`], [`t = 240 ms`],
          [LCD 16x2 I2C], [`21 / 22`], [`Wire 100kHz`],
          [5 LED & Buzzer], [`25..32 / 14`], [`FSM 100ms`],
        )
      ]
    ],
    [
      #card(title: "Estimasi Biaya Prototipe (BOM)")[
        • 1× ESP32 DevKit-C V4 : Rp 55.000 \
        • 3× HC-SR04 Ultrasonik : Rp 45.000 \
        • 1× LCD 16x2 I2C : Rp 28.000 \
        • LED, Buzzer, Res, Kabel : Rp 36.000 \
        • Wadah Akrilik 3-Zona : Rp 65.000 \
        • Kabel & Adaptor 5V : Rp 25.000 \
        #line(length: 100%, stroke: 0.6pt + rgb("#cbd5e1"))
        #v(3pt)
        *Total Paket Lengkap: ~Rp 254.000*
      ]
    ]
  )
]

// ── SLIDE 5: VISUAL PROTOTIPE LAB & LAPANGAN ────────────────────────────
#slide("Purwarupa Fisik Laboratorium & Konsep Lapangan IP65", subjudul: "Dari rig akrilik meja uji kuliah hingga pos pantau tahan cuaca", num: "5 / 12")[
  #grid(
    columns: (1.05fr, 0.95fr),
    gutter: 14pt,
    [
      #card(title: "Prototipe Lab Akrilik 3-Sensor")[
        #align(center)[#image("/figure/prototipe-3sensor-lab.jpg", width: 98%)]
        Tangki utama (S1), saluran pelimpah (S2), tray pemukiman (S3), & boks ESP32.
      ]
    ],
    [
      #card(title: "Konsep Lapangan IP65 & Realisasi Fisik")[
        #align(center)[
          #grid(
            columns: (1fr, 1fr),
            gutter: 6pt,
            [#image("/figure/foto-hardware.jpg", width: 100%)],
            [#image("/figure/prototipe-lapangan-ip65.jpg", width: 100%)],
          )
        ]
        #v(4pt)
        Kiri: uji fisik breadboard 400 titik; Kanan: skema IP65 + panel surya.
      ]
    ]
  )
]

// ── SLIDE 6: HIDRAULIKA LUAPAN DATAR ────────────────────────────────────
#slide("Model Fisika: Kecepatan Luapan Datar & Jarak Genangan", subjudul: "Kombinasi Pelimpah Ambang Lebar, Manning & Time-of-Flight S1 → S2", num: "6 / 12")[
  #grid(
    columns: (1fr, 1fr),
    gutter: 14pt,
    [
      #card(title: "1. Debit Limpasan & Kecepatan Manning")[
        Saat $h_1$ melampaui tanggul ($H = max(0, h_1 - h_"crest")/100$): \
        • *Debit pelimpah*: $q = 1.705 dot H^(3 slash 2)$ \
        • *Kecepatan aliran datar (Manning)*: \
          $y_"eq" = (frac(q dot n, sqrt(S_0)))^(3 slash 5), quad v_"manning" = frac(1, n) y_"eq"^(2 slash 3) sqrt(S_0)$ \
        • Contoh uji ($H=5$ cm, $n=0,025, S_0=0,008$): \
          $y_"eq" approx 4,32$ cm, *$v_"manning" approx 44,1$ cm/dtk*.
      ]
    ],
    [
      #card(title: "2. Fusi Celeritas & Batas Runout")[
        • *Kecepatan Terukur `S1→S2`*: $v_"obs" = frac(L_(12), Delta t_(12))$ (*TOF & cross-corr*). \
        • *Fusi Efektif*: $v_"efektif" = 0,6 v_"manning" + 0,4 v_"obs"$ \
        • *Batas Jarak Genangan (Konservasi Massa)*: \
          $R_"spread" = min(v_"efektif" t_"aktif", quad frac(V_"surplus", W dot max(y_"eq", 0.005)))$ \
        • Langsung menyajikan *ETA tiba di S2 & S3*.
      ]
    ]
  )
]

// ── SLIDE 7: DEEP LEARNING LSTM ─────────────────────────────────────────
#slide("Kecerdasan Buatan: Deep Learning LSTM Multi-Horizon", subjudul: "Dilatih dengan NumPy BPTT + Adam (3.940 sekuens) & disematkan in-process di Go", num: "7 / 12")[
  #grid(
    columns: (1fr, 1.15fr),
    gutter: 12pt,
    [
      #align(center)[#image("/figure/lstm-training-loss.png", width: 98%)]
      #v(4pt)
      #card()[
        • *Overall Uji (591 sekuens)*: RMSE = *4,45 cm*, MAE = *2,73 cm*, $R^2 =$ *0,9537* \
        • *Cakupan 95% CI Empiris*: *94,67%* \
        • *Step +8*: RMSE *2,13 cm* ($R^2 = 0,9895$)
      ]
    ],
    [
      #align(center)[#image("/figure/lstm-forecast-eval.png", width: 100%)]
    ]
  )
]

// ── SLIDE 8: HASIL UJI BACKEND GO & BUILD FRONTEND ──────────────────────
#slide("Kinerja Komputasi In-Process Go & Hasil Pengujian Sistem", subjudul: "Nol runtime Python eksternal — seluruh inferensi berjalan sub-milidetik", num: "8 / 12")[
  #card(title: "Rekapitulasi Pengujian Nyata Setelah Integrasi 3-Sensor")[
    #table(
      columns: (1.2fr, 1.5fr, 1.1fr),
      inset: 6pt,
      [*Komponen Uji*], [*Cakupan / Perintah Uji*], [*Hasil Nyata*],
      [Kalkulasi & Hidraulika (`calculation`)], [`go test ./internal/calculation/...` (10 water math + 3 pelimpah/Manning)], [*13/13 PASS* (`0,107 s`)],
      [Layanan AI & Spasial (`ai`)], [`go test ./internal/ai/...` (LSTM CI, `S1→S2` celerity, runout & Sitrep)], [*3/3 PASS*],
      [Benchmark Inferensi Terpadu], [`go test -bench=BenchmarkLSTMInference` (`9.265` iterasi, Apple M1)], [*0,127 ms/op* (`127.203 ns/op`)],
      [Kompilasi Frontend Next.js 14], [`npm run build` (TypeScript strict check + React Three Fiber 3-Zona)], [*OK* (`/` = `137 kB`, JS `225 kB`)],
    )
  ]
]

// ── SLIDE 9: DASHBOARD WEB 3-ZONA ───────────────────────────────────────
#slide("Antarmuka Dashboard Web Terpadu (Next.js 14 & Three.js)", subjudul: "Sinkronisasi waktu-nyata via Server-Sent Events (SSE) setiap 2 detik", num: "9 / 12")[
  #grid(
    columns: (1fr, 1fr),
    gutter: 14pt,
    [
      #card(title: "1. Digital Twin 3D 3-Zona (`TankScene.tsx`)")[
        • Memodelkan Tangki Hulu (`S1`), saluran pelimpah (`S2`), hingga lantai dataran pemukiman (`S3`). \
        • Gelombang air dan genangan horizontal memanjang dinamis sesuai jarak *runout*.
      ]
      #v(8pt)
      #card(title: "2. Grafik Hidrograf & LSTM (`WaterLevelChart.tsx`)")[
        • Menampilkan garis aktual `S1` (biru), `S2` (teal), `S3` (jingga) + proyeksi `LSTM` & pita kepercayaan 95%.
      ]
    ],
    [
      #card(title: "3. Panel Propagasi Datar (`SpatialRunoutPanel.tsx`)")[
        • Menampilkan langsung *Kecepatan Luapan (`cm/dtk`)*, *Jarak Jangkauan (`cm`/`m`)*, *Obs `S1→S2`*, serta status & *ETA ke S2/S3*.
      ]
      #v(8pt)
      #card(title: "4. Kalibrasi Geometri & Hidraulika (`TankConfigForm.tsx`)")[
        • Operator dapat mengubah jarak `L12`, `L23`, bibir tanggul `%`, slope $S_0$, & Manning $n$ kapan saja.
      ]
    ]
  )
]

// ── SLIDE 10: SITREP ADVISOR BNPB ───────────────────────────────────────
#slide("Otomasi Laporan Situasi BNPB/BPBD & Tanya Jawab Taktis", subjudul: "Dari data sensor mentah menjadi SOP evakuasi dan pesan siaran warga dalam < 1 ms", num: "10 / 12")[
  #grid(
    columns: (1.1fr, 0.9fr),
    gutter: 14pt,
    [
      #card(title: "Alur Kerja Sitrep Advisor (`sitrep.go`)")[
        1. Mengambil kondisi `S1/S2/S3`, laju $d h slash d t$, ETTF, kecepatan luapan datar, dan jarak jangkauan genangan.
        2. *Rule-Grounded Engine* (`BNPB-Sitrep-NLG-v1`) memastikan *nol halusinasi angka*.
        3. Opsional diperkaya API LLM bila `SMARTFLOOD_LLM_API_KEY` diisi.
        4. Menghasilkan draf *WhatsApp Broadcast* siap salin 1-klik.
      ]
    ],
    [
      #card(title: "Contoh Pertanyaan Asisten Taktis AI", border-col: rgb("#ddd6fe"), fill-col: rgb("#f5f3ff"))[
        • _"Seberapa cepat luapan datar & sejauh apa jaraknya?"_ \
        • _"Kapan perkiraan air meluap (ETTF)?"_ \
        • _"Berapa sisa kapasitas reservoir?"_ \
        • _"Apa rekomendasi SOP saat ini?"_ \
        • _"Bagaimana akurasi model LSTM?"_
      ]
    ]
  )
]

// ── SLIDE 11: NILAI TAMBAH & KONTRIBUSI ─────────────────────────────────
#slide("Nilai Tambah & Kebaruan Untuk Penilaian Kuliah IoT", subjudul: "Menjawab tantangan teknis secara terukur, murah, dan masuk akal", num: "11 / 12")[
  #grid(
    columns: (1fr, 1fr, 1fr),
    gutter: 12pt,
    card(title: "Mudah Dirakit (Practical)")[
      Hanya 1 ESP32 + 3× HC-SR04 pada wadah akrilik bertingkat seharga ~Rp 254 rb dengan panduan wiring & kalibrasi lengkap.
    ],
    card(title: "Kebaruan Kuat (Novelty)")[
      Mengubah node ultrasonik tunggal menjadi sensor propagasi spasio-temporal dengan fusi Deep Learning LSTM + Hidraulika Manning.
    ],
    card(title: "Luaran Lengkap (Ready)")[
      Proposal, Laporan 5 Bab, Artikel 2-Kolom IEEE/SINTA, Poster A2, Skrip Video Demo, plus Kode Teruji `100%`.
    ]
  )
]

// ── SLIDE 12: PENUTUP & DEMO ────────────────────────────────────────────
#box(width: 100%, height: 100%, fill: navy)[
  #align(center + horizon)[
    #text(size: 26pt, weight: "bold", fill: white)[TERIMA KASIH] \
    #v(10pt)
    #text(size: 14pt, fill: rgb("#38bdf8"))[Sesi Demonstrasi Live & Tanya Jawab] \
    #v(16pt)
    #block(fill: rgb("#1e293b"), stroke: 1pt + rgb("#38bdf8"), radius: 8pt, inset: 14pt)[
      #text(size: 12pt, fill: white)[
        Dashboard Live: *`http://localhost:3000`* · Backend AI API: *`http://localhost:8080/api/forecast`* \
        Repositori Cabang: *`fathan-orvala`* (`SmartFloodSystem`)
      ]
    ]
  ]
]

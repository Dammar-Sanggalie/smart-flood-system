// =====================================================================
// Poster Riset Akademik Ukuran A2 Portrait (Siap Cetak Expo / Pameran IoT)
// =====================================================================

#set document(
  title: "Poster Riset Smart Flood 3-Sensor AI-IoT",
  author: ("Fathan Orvala", "Kevin Dzaky Hendratama", "Dammar Sanggalie", "Aditya Putra Wicaksana"),
)

#set page(
  paper: "a2",
  margin: (top: 1.5cm, bottom: 1.5cm, left: 1.5cm, right: 1.5cm),
  fill: rgb("#f8fafc"),
)

#set text(font: "Times New Roman", size: 12.5pt, fill: rgb("#0f172a"), lang: "id")
#set par(justify: true, leading: 0.58em)

#let navy = rgb("#0f172a")
#let sky = rgb("#0369a1")
#let pcard(heading-txt, border: rgb("#cbd5e1"), head-bg: rgb("#0f172a"), body) = block(
  width: 100%,
  fill: white,
  stroke: 1.2pt + border,
  radius: 8pt,
  clip: true,
)[
  #block(width: 100%, fill: head-bg, inset: (x: 14pt, y: 9pt))[
    #text(size: 14.5pt, weight: "bold", fill: white)[#heading-txt]
  ]
  #pad(14pt)[#body]
]

// Banner Header A2
#block(width: 100%, fill: navy, radius: 10pt, inset: 22pt)[
  #grid(
    columns: (auto, 1fr, auto),
    gutter: 18pt,
    align: horizon,
    [#image("/figure/logo-unesa.png", height: 95pt)],
    [
      #text(size: 13pt, weight: "bold", fill: rgb("#38bdf8"))[PROYEK PENELITIAN INTERNET OF THINGS · KELOMPOK 3 TI 2024I · UNESA] \
      #v(4pt)
      #text(size: 25pt, weight: "bold", fill: white)[
        SMART FLOOD 3-SENSOR AI-IOT: PREDIKSI KECEPATAN LUAPAN DATAR, JARAK GENANGAN & DIGITAL TWIN 3D
      ] \
      #v(6pt)
      #text(size: 13pt, fill: rgb("#e2e8f0"))[
        *Tim*: Fathan Orvala (25051204271) · Kevin Dzaky H. (25051204293) · Dammar Sanggalie (25051204254) · Aditya Putra W. (25051204384) \
        *Pembimbing*: Azis Suroni, S.Kom., M.Kom. · Teknik Informatika, Universitas Negeri Surabaya
      ]
    ],
    [
      #block(fill: rgb("#1e293b"), stroke: 1pt + rgb("#38bdf8"), radius: 6pt, inset: 10pt)[
        #align(center)[
          #text(size: 12pt, weight: "bold", fill: rgb("#38bdf8"))[PERFORMA AI GO] \
          #text(size: 22pt, weight: "bold", fill: white)[0,177 ms] \
          #text(size: 11pt, fill: rgb("#cbd5e1"))[R² = 0,9537 · 17/17 PASS]
        ]
      ]
    ]
  )
]

#v(14pt)

// Isi 3 Kolom Seimbang
#grid(
  columns: (1fr, 1fr, 1fr),
  gutter: 14pt,
  // KOLOM 1: MASALAH + ARSITEKTUR 3-SENSOR + PROTOTIPE
  [
    #pcard("1. Latar Belakang & Kebaruan", head-bg: sky)[
      Pemantau banjir IoT konvensional memakai *1 sensor* di satu titik sehingga hanya memicu alarm terlambat (*reaktif*) tanpa mengetahui *seberapa cepat banjir merambat datar* ataupun *sejauh apa genangan menyebar*.
      #v(6pt)
      *Inovasi Utama Sistem*:
      - *3 Sensor Ultrasonik HC-SR04* berurutan (`S1 Hulu → S2 Pelimpah → S3 Hilir`) pada *1 ESP32* (±Rp 254 rb).
      - Penjadwalan *TDMA `60–150 ms`* bebas konflik gema $40" kHz"$.
      - Fusi *LSTM *in-process* Go + Hukum Manning + Time-of-Flight* tanpa runtime Python.
    ]
    #v(12pt)
    #pcard("2. Topologi 3-Lokasi & Rig Uji Akrilik")[
      #align(center)[#image("/figure/skema-3-sensor.png", width: 100%)]
      #v(6pt)
      #align(center)[#image("/figure/prototipe-3sensor-lab.jpg", width: 100%)]
      #v(4pt)
      #text(size: 11pt)[
        *Pin GPIO Bebas Konflik*: `S1 (5/18)` · `S2 (19/23)` · `S3 (16/17)` · `LCD I2C (21/22)` · `LED (25,26,27,33,32)` · `Buzzer (14)`.
      ]
    ]
  ],
  // KOLOM 2: MODEL FISIKA MANNING & DEEP LEARNING LSTM
  [
    #pcard("3. Hidraulika Luapan Datar & Runout", head-bg: rgb("#0f766e"))[
      Saat muka air hulu `S1` melampaui tanggul ($H = max(0, h_1 - h_"crest")/100$):
      - *Debit pelimpah ambang lebar*: $q = 1.705 dot H^(3 slash 2)$ ($"m"^2"/dtk"$)
      - *Kecepatan aliran seragam Manning*:
        $ y_"eq" = (frac(q dot n, sqrt(S_0)))^(3 slash 5), quad v_"manning" = frac(1, n) dot y_"eq"^(2 slash 3) dot sqrt(S_0) $
      - *Celeritas Empiris Terukur (`S1→S2`)*: $v_"obs" = frac(L_(12), Delta t_(12))$, difusikan dengan model Manning menjadi $v_"efektif" = 0.6 v_"manning" + 0.4 v_"obs"$.
      - *Batas Jarak Genangan (`Runout`)*:
        $ R_"spread" = min(v_"efektif" t_"aktif", quad frac(V_"surplus", W dot max(y_"eq", 0.005))) $
    ]
    #v(12pt)
    #pcard("4. Evaluasi Deep Learning LSTM (591 Data Uji)")[
      #align(center)[#image("/figure/lstm-training-loss.png", width: 100%)]
      #v(6pt)
      #align(center)[#image("/figure/lstm-forecast-eval.png", width: 100%)]
      #v(6pt)
      #table(
        columns: (1.2fr, 0.8fr, 0.8fr, 0.8fr),
        inset: 4.5pt,
        [*Horizon*], [*RMSE*], [*MAE*], [*R²*],
        [Step +8], [2,13 cm], [1,52 cm], [0,9895],
        [Step +15], [3,75 cm], [2,66 cm], [0,9668],
        [Step +30], [7,62 cm], [5,23 cm], [0,8622],
        [*Keseluruhan*], [*4,45 cm*], [*2,73 cm*], [*0,9537*],
      )
    ]
  ],
  // KOLOM 3: HASIL BENCHMARK + DASHBOARD + IP65 + KESIMPULAN
  [
    #pcard("5. Hasil Uji Otomatis & Benchmark Go", head-bg: rgb("#6d28d9"))[
      #table(
        columns: (1.1fr, 1.3fr),
        inset: 5pt,
        [*Paket Uji*], [*Hasil Verifikasi Nyata*],
        [`calculation` (Go)], [*13/13 PASS* ($0,411$ s)],
        [`ai` & Spasial (Go)], [*3/3 PASS* ($0,235$ s)],
        [`service` Multi-Sensor], [*1/1 PASS* (5 skenario JSON)],
        [Benchmark AI], [*0,177 ms/op* (`13.257` ops)],
        [Frontend Build], [*Next.js 14 OK* (`150 kB` route `/`)],
      )
    ]
    #v(12pt)
    #pcard("6. Dashboard 3-Zona & Kemasan Lapangan")[
      - *Digital Twin 3D 3-Zona*: Menampilkan tangki hulu, air terjun pelimpah, serta sebaran banjir menuju rumah hilir (`S3`).
      - *Panel Propagasi Datar*: Angka langsung kecepatan (`cm/dtk`), jarak sebaran (`cm`/`m`), dan ETA `S2`/`S3`.
      - *Sitrep Advisor BNPB*: Generator laporan darurat otomatis + pesan WhatsApp siap salin.
      #v(6pt)
      #align(center)[#image("/figure/prototipe-lapangan-ip65.jpg", width: 95%)]
    ]
    #v(12pt)
    #pcard("7. Kesimpulan", head-bg: navy)[
      Sistem *Smart Flood 3-Sensor* membuktikan bahwa penambahan 2 sensor ultrasonik pada satu ESP32 berjadwal TDMA, dipadukan dengan LSTM *in-process* Go dan hukum Manning, mampu memperkirakan *kecepatan rambat* dan *jarak jangkauan banjir datar* dalam `0,177 ms` dengan biaya sangat ekonomis.
    ]
  ]
)

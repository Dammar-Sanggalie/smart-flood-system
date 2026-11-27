// =====================================================================
// Template komponen bantuan untuk Laporan Penelitian IoT
// =====================================================================

#let th(x) = strong(x)

// Komponen tabel formal bergaris standar akademik
#let tabel(kolom, kepala, ..baris) = table(
  columns: kolom,
  align: (x, y) => if y == 0 { center + horizon } else { left + horizon },
  table.header(..kepala.map(th)),
  ..baris,
)

// Placeholder rapi apabila tangkapan layar live browser belum dimasukkan
#let placeholder-gambar(
  label: "DOKUMENTASI ANTARMUKA LIVE",
  petunjuk: "Aktifkan Chrome remote debugging atau simpan tangkapan layar dashboard dari http://localhost:3000 pada path target.",
  file-target: "figure/dashboard-ai-live.png",
  tinggi: 6.5cm,
) = block(
  width: 100%,
  height: tinggi,
  stroke: (dash: "dashed", thickness: 1.1pt, paint: luma(110)),
  fill: luma(252),
  radius: 6pt,
  inset: 12pt,
)[
  #set align(center + horizon)
  #set par(first-line-indent: 0pt, justify: false, leading: 0.6em)
  #text(weight: "bold", size: 10.5pt, fill: luma(30))[#label] \
  #v(5pt)
  #text(size: 9pt, fill: luma(80))[#petunjuk] \
  #v(8pt)
  #rect(
    stroke: 0.5pt + luma(160),
    fill: luma(255),
    radius: 3pt,
    inset: (x: 8pt, y: 4pt),
  )[
    #text(font: ("Courier New", "Menlo", "Courier"), size: 8.5pt, weight: "bold", fill: rgb("#0369a1"))[File target: #file-target]
  ]
]

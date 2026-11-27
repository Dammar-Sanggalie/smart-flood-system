// =====================================================================
// Master File Laporan Penelitian Akhir — Smart Flood Early Warning System
// Format Standar Laporan Penelitian 5 Bab Universitas Negeri Surabaya (UNESA)
// =====================================================================

#import "/template/style.typ": laporan
#import "/config/identitas.typ": judul-lengkap, anggota

#show: laporan.with(
  judul: judul-lengkap,
  penulis: anggota.map(m => m.nama),
)

// ---------------------------------------------------------------------
// 1. BAGIAN AWAL (Sampul, Daftar Isi, Daftar Gambar, Daftar Tabel)
// ---------------------------------------------------------------------
#include "/bagian/00-cover.typ"

#pagebreak()
#set page(numbering: "i")
#counter(page).update(1)
#include "/bagian/01-daftar-isi.typ"

// ---------------------------------------------------------------------
// 2. BAGIAN UTAMA (BAB I s.d. BAB V)
// ---------------------------------------------------------------------
#pagebreak()
#set page(
  numbering: "1",
  header: none,
)
#counter(page).update(1)

#include "/bagian/bab1-pendahuluan.typ"
#include "/bagian/bab2-tinjauan-pustaka.typ"
#include "/bagian/bab3-metodologi.typ"
#include "/bagian/bab4-hasil-pembahasan.typ"
#include "/bagian/bab5-penutup.typ"

// ---------------------------------------------------------------------
// 3. BAGIAN AKHIR (Daftar Pustaka & Lampiran)
// ---------------------------------------------------------------------
#pagebreak()
#include "/bagian/daftar-pustaka.typ"

#pagebreak()
#include "/bagian/lampiran.typ"

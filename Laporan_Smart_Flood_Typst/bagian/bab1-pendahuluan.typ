#import "/template/components.typ": *

= Pendahuluan

== Latar Belakang

Banjir merupakan bencana hidrometeorologis tahunan yang paling sering melanda kawasan perkotaan dan Daerah Aliran Sungai (DAS) di Indonesia. Tingginya intensitas curah hujan ekstrem, laju sedimentasi saluran drainase, serta berkurangnya daerah resapan sering kali memicu kenaikan tinggi muka air dan pelimpasan (_overtopping_) tanggul secara drastis dalam rentang waktu singkat. Keterlambatan mengetahui kapan tanggul mulai meluap serta seberapa cepat dan jauh air akan menjalar di bidang datar menjadi faktor utama tingginya kerugian harta benda warga di sektor hilir.

Pada praktiknya, pemantauan ketinggian air pada saluran drainase maupun pintu air masih banyak bergantung pada pencatatan mistar ukur peilskal manual [3], sementara sistem IoT pemula umumnya hanya mengandalkan *satu* titik sensor ultrasonik [2]. Pendekatan satu sensor memiliki tiga keterbatasan mendasar:
1. *Tidak Dapat Mengukur Dinamika Luapan Datar*: Satu sensor vertikal di hulu hanya mengetahui kedalaman lokal, tetapi tidak dapat mengukur kecepatan rambat aliran horizontal maupun mengestimasi sejauh apa genangan akan meluas setelah melewati bibir tanggul di bidang datar.
2. *Bersifat Reaktif Tanpa Proyeksi Waktu*: Peringatan dini baru terpicu ketika air menyentuh batas bahaya tanpa estimasi waktu luapan (_Estimated Time to Flood_ / ETTF) berbasis _Deep Learning_ deret waktu [11].
3. *Belum Terverifikasi Lintas Zona & Diseminasi Manual*: Tanpa sensor pelimpah dan hilir, sistem tidak dapat memvalidasi kedatangan gelombang air di kawasan pemukiman terdampak maupun menyusun laporan siaga darurat secara otomatis.

Penelitian ini mengembangkan *_Smart Flood Early Warning System_* generasi baru berbasis *Array 3-Sensor Spasio-Temporal* (`S1` Hulu → `S2` Pelimpah → `S3` Dataran Hilir) yang dikendalikan satu mikrokontroler ESP32 [1] menggunakan penjadwalan *Time-Division Multiple Access* (TDMA) bebas _crosstalk_, dipadukan dengan peladen bahasa Go berlatensi rendah, mesin peramalan *LSTM* _in-process_, model hidraulika aliran terbuka *Manning* + pelimpah ambang lebar [13], *Sitrep Advisor* berstandar BNPB/BPBD, serta kembar digital *3D 3-Zona* berbasis Next.js 14 dan React Three Fiber.

== Rumusan Masalah

Berdasarkan latar belakang yang diuraikan, rumusan masalah dalam penelitian ini meliputi:
1. Bagaimana merancang prototipe perangkat keras *3-sensor ultrasonik HC-SR04* di tiga lokasi berurutan (*Hulu, Pelimpah, Dataran Hilir*) pada satu papan ESP32 menggunakan skema TDMA *round-robin* agar bebas gangguan gema silang (_acoustic crosstalk_) dan tetap berjalan _non-blocking_?
2. Bagaimana memformulasikan perpaduan model _Deep Learning_ *LSTM* dan persamaan hidrolika *Manning* + *Cross-Correlation / Time-of-Flight* pada peladen Go untuk memprediksi tinggi air masa depan ($d h slash d t$, ETTF), kecepatan rambat luapan datar ($v_"datar"$), dan jarak jangkauan genangan ($R_"spread"$)?
3. Bagaimana mengintegrasikan modul *Sitrep Advisor* dan asisten dialog AI yang mampu menjawab kondisi per zona beserta rekomendasi SOP evakuasi kebencanaan dalam Bahasa Indonesia?
4. Bagaimana memvisualisasikan dinamika tangki hulu, aliran pelimpah, dan penjalaran genangan di dataran hilir secara waktu-nyata pada antarmuka web *Digital Twin 3D 3-Zona*?

== Batasan Masalah

Agar perancangan dan pengujian terukur, ruang lingkup penelitian dibatasi oleh ketentuan berikut:
1. Wadah uji prototipe skala laboratorium menggunakan rig akrilik 3 kompartemen terintegrasi: tangki utama `S1` ($100 times 50 times 100$ cm, bibir tanggul bawaan $70%$), saluran pelimpah tengah `S2` (jarak $L_(12) = 40$ cm), dan tray dataran hilir `S3` (jarak $L_(23) = 50$ cm, lebar efektif $50$ cm, kemiringan datar $S_0 = 0,008$, kekasaran Manning $n = 0,025$).
2. Seluruh parameter geometri dan jarak antar lokasi ($L_(12), L_(23), S_0, n$) dapat dikonfigurasi dinamis via dashboard `/api/config` sehingga algoritma otomatis beradaptasi dari skala uji lab ke skala sungai/kanal lapangan.
3. Pelatihan model LSTM dilaksanakan pada $3.940$ sekuens hidrograf ($N = 30$ langkah historis menuju $K = 30$ langkah masa depan) dan dijalankan _in-process_ di Go tanpa ketergantungan _runtime_ eksternal.
4. Pengujian fungsional aktuator tepi, unit test kalkulasi air & hidrolika, benchmark AI Go, serta kompilasi produksi frontend dilaksanakan secara langsung terhadap kode sumber terpadu.

== Tujuan Penelitian

Tujuan penelitian ini adalah merancang, membangun, dan menguji purwarupa sistem deteksi dan prediksi banjir 3-sensor berfitur analitik hidraulika + AI lengkap dengan luaran:
1. Firmware ESP32 _non-blocking_ 3-kanal TDMA (`120 ms` per kanal) dengan indikator lokal adaptif lintas zona (5 LED, LCD 16×2, buzzer $1000$ Hz) serta transmisi JSON komprehensif.
2. Peladen mikro Go berkinerja tinggi dengan skema SQLite WAL termigrasi multi-sensor, kalkulasi pelimpah ambang lebar & kecepatan Manning, estimator celeritas empiris `S1→S2`, dan inferensi LSTM _in-process_.
3. Visualisasi Digital Twin 3D 3-zona interaktif, hidrograf multi-sensor (`S1`, `S2`, `S3` + LSTM `95% CI`), panel prediksi kecepatan & jarak jangkauan banjir datar, serta konsol *Sitrep Advisor*.

== Manfaat Penelitian

1. *Kontribusi Ilmiah (Novelty)*: Menghadirkan pendekatan *Physics-Informed Spatio-Temporal AI-IoT* yang murah—hanya menambah dua modul ultrasonik HC-SR04 pada satu ESP32 namun mampu menjawab pertanyaan krusial kebencanaan: *seberapa cepat banjir datar merambat* dan *sejauh mana jarak genangannya*.
2. *Kemudahan Replikasi & Ekonomis*: Seluruh perangkat keras 3-sensor menggunakan komponen komersial berbiaya total sekitar Rp 254.000 dengan rancangan mekanis akrilik 3 zona yang mudah dirakit untuk keperluan praktikum maupun prototipe penelitian.
3. *Dukungan Mitigasi Nyata*: Memberikan peringatan bertingkat berbasis ETA kedatangan gelombang di titik tengah (`S2`) dan pemukiman hilir (`S3`) disertai pesan siaran darurat BNPB/BPBD siap salin.

#import "/template/components.typ": *

= Tinjauan Pustaka dan Landasan Teori

== Penelitian Terdahulu

Perkembangan instrumen peringatan dini banjir berbasis _Internet of Things_ (IoT) telah menggeser pengamatan manual menuju telemetri otomatis jarak jauh [4]. Sensor ultrasonik HC-SR04 [2] dipilih secara luas karena mampu mengukur tinggi permukaan air secara akustik tanpa kontak fisik [3], dipadukan dengan mikrokontroler Wi-Fi ESP32 [1] untuk mengirim telemetri menuju server menggunakan HTTP REST maupun protokol *publish/subscribe* MQTT [5], [6].

Meskipun demikian, implementasi sistem IoT satu-sensor umumnya hanya berhenti pada deteksi ketinggian statis di satu titik. Studi pemodelan hidrologi modern oleh Kratzert et al. [11] menunjukkan keunggulan jaringan saraf *Long Short-Term Memory* (LSTM) [10] dalam meramalkan tren muka air non-linear, sementara teori aliran saluran terbuka klasik oleh Chow [13] merumuskan relasi kekasaran permukaan (*Manning's roughness*) terhadap kecepatan aliran pada bidang datar maupun pelimpah tanggul. Penggabungan kedua paradigma tersebut bersama agen pelaporan kebencanaan otomatis (*Sitrep Advisor*) [12] dalam satu sistem perangkat keras 3 titik berbiaya rendah masih sangat jarang diterapkan. Posisi kebaruan penelitian ini dibandingkan literatur dirangkum pada @tbl-penelitian-terdahulu.

#figure(
  {
    set text(size: 9.5pt)
    set table(inset: 4.5pt)
    tabel(
      (1.15fr, 1.3fr, 1.75fr, 1.9fr),
      ("Referensi", "Platform & Sensor", "Metode & Arsitektur", "Pembeda & Posisi Kebaruan"),
      [Suroni (2024) [3]], [1× HC-SR04 + Mikrokontroler], [Akuisisi ultrasonik _non-blocking_, LCD lokal & protokol IoT], [Pemantauan 1 titik tanpa prediksi LSTM, hidraulika spasial, maupun Digital Twin 3D],
      [Banks et al. (2019) [6]], [Broker MQTT v5.0], [Komunikasi _publish/subscribe_ berbobot ringan], [Fokus transpor telemetri, tidak menghitung kecepatan propagasi aliran banjir],
      [Kratzert et al. (2018) [11]], [Komputasi Hidrologi Luring], [Pemodelan deret waktu _Deep Learning_ LSTM], [Berjalan luring di server riset, belum terhubung langsung ke array sensor tepi],
      [Chow (1959) [13]], [Persamaan Hidrolika Terbuka], [Hukum aliran seragam Manning & pelimpah ambang lebar], [Teori deterministik klasik; belum dipadukan real-time dengan pembacaan sensor TDMA & AI],
      [*Penelitian Ini (2026)*], [*ESP32 + Array 3× HC-SR04*], [*TDMA + HTTP/MQTT + LSTM Go + Manning + 3D 3-Ruang*], [*Mengukur & memprediksi kecepatan luapan datar, jarak runout banjir, ETTF, dan Sitrep otomatis*],
    )
  },
  caption: [Perbandingan studi terdahulu dan posisi kebaruan array 3-sensor spasio-temporal],
  kind: table,
) <tbl-penelitian-terdahulu>

== Landasan Teori

=== Akuisisi Akustik Multi-Sensor & Penjadwalan TDMA Anti-Crosstalk
Setiap modul HC-SR04 mengukur jarak udara ($d$) antara transduser dan permukaan cairan menggunakan pulsa $40$ kHz [2]:

$ d = frac(t_"echo", 58.0) quad ["cm"] $ <eq-jarak>

Ketinggian air aktual pada zona ke-$m in {1, 2, 3}$ ($h_m$) dengan tinggi pemasangan sensor $T_("ref",m)$ dirumuskan pada @eq-tinggi, sedangkan persentase kapasitas dan volume tangki hulu $S_1$ dihitung menurut @eq-volume:

$ h_m = cases(
  T_("ref",m) & "jika" d_m <= 2.0 "cm (zona buta)",
  0 & "jika" (T_("ref",m) - d_m) < 0,
  D_("tangki") & "jika" (T_("ref",m) - d_m) > D_("tangki"),
  T_("ref",m) - d_m & "lainnya."
) $ <eq-tinggi>

$ P_("isi") = frac(h_1, D_("tangki")) times 100%, quad V_("liter") = frac(P times L times h_1, 1000) $ <eq-volume>

Karena ketiga sensor memancarkan frekuensi ultrasonik identik ($40$ kHz), pemicuan serempak menyebabkan gema dari `S1` memicu kesalahan baca pada `S2` atau `S3` (_acoustic crosstalk_). Solusi yang diterapkan adalah penjadwalan *TDMA Round-Robin* dengan jeda antar slot $Delta t_"TDMA" = 150$ ms pada mode HTTP POST (siklus penuh $450$ ms) atau mode cepat $60$ ms pada mode MQTT (siklus penuh $180$ ms). Pada kecepatan suara ruang $343$ m/s, celah $60"–"150$ ms setara lintasan akustik $20,5"–"51,4$ meter sehingga seluruh gema parasit teredam tuntas sebelum sensor berikutnya dipicu. Di samping itu, mekanisme *anti-stuck* mendeteksi apabila pin `ECHO` terkunci logika `HIGH` lalu me-reset pin ke `OUTPUT LOW` selama $5"–"10" "mu"s"$ sebelum pengukuran berikutnya.

=== Peramalan Deret Waktu Deep Learning LSTM & ETTF
Arsitektur jaringan saraf berulang *Long Short-Term Memory* (LSTM) [10] memproses jendela historis elevasi hulu $h_1$ sepanjang $N=30$ langkah untuk menghasilkan proyeksi $K=30$ langkah masa depan melalui gerbang lupa ($f_t$), gerbang masukan ($i_t$), kandidat memori ($tilde(C)_t$), dan gerbang keluaran ($o_t$) sesuai @eq-lstm:

$ f_t = sigma(W_f x_t + U_f h_(t-1) + b_f), quad i_t = sigma(W_i x_t + U_i h_(t-1) + b_i) \
tilde(C)_t = tanh(W_c x_t + U_c h_(t-1) + b_c), quad C_t = f_t dot C_(t-1) + i_t dot tilde(C)_t \
o_t = sigma(W_o x_t + U_o h_(t-1) + b_o), quad h_t = o_t dot tanh(C_t) $ <eq-lstm>

Dari laju kenaikan jangka pendek $d h_1 slash d t$ (regresi linear) dan lintasan proyeksi $hat(y)$, waktu menuju ambang bahaya (_Estimated Time to Flood_ / ETTF) ditentukan oleh @eq-ettf:

$ "ETTF" = cases(
  0 & "jika" h_t >= h_("kritis"),
  t_("lintas") & "jika kurva LSTM memotong " h_("kritis"),
  frac(h_("kritis") - h_t, d h_1 slash d t) & "jika " d h_1 slash d t > 1.5 " cm/mnt & belum memotong",
  infinity & "jika kondisi stabil atau surut."
) $ <eq-ettf>

=== Hidraulika Pelimpah, Kecepatan Luapan Datar (Manning), dan Jarak Genangan
Ketika muka air di zona hulu (`S1`) melampaui tinggi bibir tanggul pelimpah $h_"crest"$ dengan tinggi tekan berlebih $H_"excess" = max(0, h_1 - h_"crest")$ (dalam meter: $H = H_"excess" slash 100$), debit persatuan lebar ($q$, m²/s) yang melimpas ke bidang datar dihitung menggunakan persamaan pelimpah ambang lebar [13]:

$ q = C_d sqrt(g) dot H^(3 slash 2) approx 1.705 dot H^(3 slash 2) $ <eq-weir>

Pada dataran hilir berlebar efektif $W$, kemiringan dasar datar $S_0$, dan koefisien kekasaran Manning $n$, keseimbangan aliran seragam kinematik $q = v dot y = frac(sqrt(S_0), n) dot y^(5 slash 3)$ memberikan ketebalan selimut air kesetimbangan $y_"eq"$ dan *kecepatan rambat aliran datar teoritis* $v_"manning"$:

$ y_"eq" = (frac(q dot n, sqrt(S_0)))^(3 slash 5), quad v_"manning" = frac(1, n) dot y_"eq"^(2 slash 3) dot sqrt(S_0) $ <eq-manning>

Selanjutnya, keberadaan sensor `S2` pada jarak terkalibrasi $L_(12)$ memungkinkan verifikasi lapangan secara langsung melalui *Estimator Celeritas Empiris* ($v_"obs"$) yang menggabungkan waktu tempuh puncak pelimpasan (*Time-of-Flight*: $Delta t_(12) = t_("S2 basah") - t_("S1 crest")$) serta korelasi silang tertinggal (*lagged cross-correlation*):

$ v_"obs" = frac(L_(12), Delta t_(12)), quad v_"efektif" = cases(
  0.6 dot v_"manning" + 0.4 dot v_"obs" & "jika S1" -> "S2 aktif",
  v_"manning" & "jika pra-limpasan."
) $ <eq-celerity>

Akhirnya, jarak jangkauan genangan banjir di dataran ($R_"spread"$) dibatasi oleh dua hukum fisika—perjalanan kinematik ($R_"kin" = v_"efektif" dot t_"aktif"$) dan konservasi massa volume surplus tangki + debit masuk ($V_"surplus"$)—sehingga air tidak mungkin diprediksi menyebar melampaui volume fisik yang tersedia:

$ R_"spread" = min(v_"efektif" dot t_"aktif", quad frac(V_"surplus", W dot max(y_"eq", 0.005))) $ <eq-runout>

=== Agen Sitrep Advisor & Kembar Digital 3D Multi-Ruang
Modul *Sitrep Advisor* [12] memetakan tingkat bahaya multi-zona (`S1, S2, S3`), kecepatan luapan $v_"efektif"$, jarak runout $R_"spread"$, serta ETA kedatangan ke `S2` dan `S3` ke dalam format laporan kebencanaan BNPB/BPBD secara _rule-grounded_ maupun API LLM opsional. Di sisi klien, aplikasi Next.js 14 [7] dengan sistem komponen *shadcn/ui* dan Three.js [8] memvisualisasikan akuarium 3-ruang bersekat akrilik lengkap dengan substrat dasar, efek kaustik, dan riak permukaan dinamis (@eq-riak-3d) untuk ketiga wadah (`Wadah A / S1`, `Wadah B / S2`, `Wadah C / S3`).

$ z(x, y, t) = A(t) dot [sin(22 r - 3.4 t) + 0.45 cos(16 x + 2.5 t) \
  + 0.45 sin(18 y - 2.0 t)] $ <eq-riak-3d>

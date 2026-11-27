#import "/template/components.typ": *

= Tinjauan Pustaka dan Landasan Teori

== Penelitian Terdahulu

Sistem pemantauan dan peringatan dini banjir terus berevolusi dari pencatatan visual manual menuju arsitektur _Internet of Things_ (IoT) dan komputasi cerdas [4]. Generasi awal instrumen otomatis menggunakan sakelar pelampung mekanik atau elektroda konduktivitas air, namun rentan mengalami kegagalan mekanis, korosi, dan penyumbatan sedimen lumpur. Pemanfaatan sensor ultrasonik HC-SR04 [2] mengatasi keterbatasan kontak fisik tersebut karena pengukuran jarak dilakukan secara akustik tanpa menyentuh permukaan cairan [3].

Pada fase pengembangan berikutnya, integrasi mikrokontroler Wi-Fi seperti ESP32 [1] memungkinkan data telemetri dikirimkan secara berkala ke peladen awan melalui protokol HTTP REST atau MQTT [5], [6]. Namun demikian, sistem IoT standar masih bersifat reaktif: peringatan bahaya baru aktif ketika muka air sudah melewati ambang batas fisik, sementara antarmuka pengguna hanya menampilkan tabel angka atau grafik dua dimensi statis [7]. Di sisi analitika hidrologi, Kratzert et al. [11] membuktikan bahwa jaringan saraf tiruan _Long Short-Term Memory_ (LSTM) [10] unggul dalam memodelkan dinamika aliran air deret waktu dibanding regresi linear konvensional, meskipun pada kajian tersebut belum dipadukan dengan telemetri sensor tepi secara waktu-nyata. Di ranah kecerdasan generatif, penggunaan model bahasa besar (*Large Language Model* / LLM) [12] membuka peluang otomasi laporan situasi darurat terstruktur bagi operator posko bencana.

Komparasi pendekatan sistem pada literatur dan posisi kebaruan penelitian ini disajikan pada @tbl-penelitian-terdahulu.

#figure(
  tabel(
    (1.2fr, 1.3fr, 1.8fr, 2fr),
    ("Referensi", "Platform & Sensor", "Metode & Arsitektur", "Cakupan & Pembeda Utama"),
    [Suroni (2024) [3]], [Mikrokontroler & HC-SR04], [Akuisisi ultrasonik nir-sentuh, display lokal LCD, dan protokol IoT], [Fokus pada fondasi sistem tertanam dan akuisisi IoT tanpa modul peramalan LSTM atau kembar digital 3D],
    [Banks et al. (2019) [6]], [Arsitektur Publish/Subscribe], [Protokol pertukaran pesan telemetri MQTT v5.0 berbobot ringan], [Menyediakan jalur komunikasi efisien tetapi belum menyertakan mesin analitik prediktif dan pelaporan otomatis],
    [Kratzert et al. (2018) [11]], [Komputasi Server Hidrologi], [Pemodelan _rainfall-runoff_ deret waktu berbasis _Deep Learning_ LSTM], [Pemodelan historis luring (_offline_), belum terhubung langsung ke sensor IoT fisik maupun antarmuka 3D waktu-nyata],
    [Penelitian Ini (2026)], [ESP32 DevKit-C V4 + HC-SR04 + Server Go], [Arsitektur 5-Tingkat: Tepi _Non-Blocking_, LSTM _in-process_, Sitrep Advisor, & 3D Twin], [Menyatukan akuisisi fisik nir-sentuh, peramalan LSTM multi-horizon + ETTF, laporan darurat BNPB otomatis, dan kembar digital 3D],
  ),
  caption: [Perbandingan studi terdahulu dan kontribusi penelitian ini],
  kind: table,
) <tbl-penelitian-terdahulu>

== Landasan Teori

=== Prinsip Pengukuran Akustik Ultrasonik (Time-of-Flight)
Transduser HC-SR04 mengukur jarak permukaan cairan secara nir-sentuh menggunakan prinsip waktu rambat pantulan gelombang suara (_time-of-flight_) pada frekuensi $40$ kHz [2]. Mikrokontroler mengirim pulsa pemicu logika tinggi selama $10$ $mu$s pada pin `TRIG`, lalu mengukur durasi pulsa pantulan gema ($t$ dalam mikrodetik) yang kembali pada pin `ECHO`. Dengan kecepatan rambat suara di udara sekitar $343$ m/s pada suhu ruang, jarak sensor ke permukaan air dihitung melalui @eq-jarak:

$ d = frac(t, 58.0) quad ["cm"] $ <eq-jarak>

Ketinggian air aktual ($h_("air")$) di dalam wadah referensi dengan ketinggian pemasangan sensor terhadap dasar wadah ($T_("ref") = 100.0$ cm) dan kedalaman tangki ($D_("tangki")$) dirumuskan pada @eq-tinggi:

$ h_("air") = cases(
  T_("ref") & "jika" d <= 2.0 "cm (zona buta ultrasonik)",
  0 & "jika" (T_("ref") - d) < 0,
  D_("tangki") & "jika" (T_("ref") - d) > D_("tangki"),
  T_("ref") - d & "lainnya."
) $ <eq-tinggi>

Pada sisi peladen Go, besaran kapasitas persentase terisi ($P_("isi")$) dan volume air dalam satuan liter ($V_("liter")$) untuk tangki berdimensi panjang $P$, lebar $L$, dan kedalaman $D_("tangki")$ dihitung menurut @eq-volume:

$ P_("isi") = frac(h_("air"), D_("tangki")) times 100%, quad V_("liter") = frac(P times L times h_("air"), 1000) $ <eq-volume>

=== Arsitektur Eksekusi Non-Blocking pada ESP32
Mikrokontroler ESP32 DevKit-C V4 dilengkapi prosesor Dual-Core Xtensa 32-bit LX6 berkecepatan $240$ MHz, SRAM $520$ KB, serta modul Wi-Fi $2,4$ GHz IEEE 802.11 b/g/n terintegrasi [1]. Penggunaan fungsi penunda eksekusi `delay()` dapat membekukan siklus program utama sehingga pembacaan sensor, respons buzzer, dan animasi visual terhenti saat transmisi jaringan berlangsung. Dengan penjadwalan waktu berbasis penghitung milidetik `millis()`, beberapa tugas independen dapat dieksekusi secara bersamaan (_cooperative non-blocking multitasking_) [3], menjaga kelancaran mesin status bahaya (_Finite State Machine_ / FSM) di lokasi maupun kestabilan pengiriman telemetri.

=== Protokol Komunikasi Telemetri (HTTP REST, MQTT, SSE, dan JSON)
Perangkat tertanam menggunakan pustaka `ArduinoJson` [9] untuk menyerialisasikan data sensor ke format JSON berbobot ringan. Pengiriman telemetri mendukung saluran HTTP REST POST langsung menuju peladen backend Go maupun kanal broker MQTT [6]. Selanjutnya, peladen menyalurkan pembaruan data ke peramban web melalui protokol _Server-Sent Events_ (SSE) satu arah pada saluran koneksi HTTP persisten, sehingga peramban langsung menerima pembaruan tanpa melakukan permintaan _polling_ berulang.

=== Deep Learning Deret Waktu (Long Short-Term Memory / LSTM)
Arsitektur jaringan saraf tiruan berulang *Long Short-Term Memory* (LSTM) [10] dirancang untuk menangkap ketergantungan sekuensial jangka panjang tanpa mengalami degradasi gradien (_vanishing gradient_). Setiap sel LSTM mengatur pembaruan memori melalui gerbang lupa ($f_t$), gerbang masukan ($i_t$), kandidat status sel ($tilde(C)_t$), dan gerbang keluaran ($o_t$) sesuai @eq-lstm:

$ f_t = sigma(W_f x_t + U_f h_(t-1) + b_f), quad i_t = sigma(W_i x_t + U_i h_(t-1) + b_i) \
tilde(C)_t = tanh(W_c x_t + U_c h_(t-1) + b_c), quad C_t = f_t dot C_(t-1) + i_t dot tilde(C)_t \
o_t = sigma(W_o x_t + U_o h_(t-1) + b_o), quad h_t = o_t dot tanh(C_t) $ <eq-lstm>

Dari vektor keadaan terakhir $h_T$, lapisan proyeksi linear $hat(y) = W_y h_T + b_y$ memprediksi lintasan ketinggian air multi-horizon sebanyak $K = 30$ langkah waktu masa depan. Laju perubahan ketinggian air ($d h slash d t$) dihitung melalui regresi linear terhadap sampel terkini dalam satuan cm/menit, sedangkan estimasi waktu menuju ambang kritis bahaya $h_("kritis")$ (_Estimated Time to Flood_ / ETTF) ditentukan oleh @eq-ettf:

$ "ETTF" = cases(
  0 & "jika" h_t >= h_("kritis"),
  t_("lintas") & "jika kurva LSTM memotong " h_("kritis"),
  frac(h_("kritis") - h_t, d h slash d t) & "jika " d h slash d t > 1.5 " cm/mnt & belum memotong",
  infinity & "jika kondisi stabil atau surut."
) $ <eq-ettf>

Akurasi peramalan dievaluasi dengan metrik *Root Mean Squared Error* (RMSE), *Mean Absolute Error* (MAE), dan koefisien determinasi ($R^2$), sedangkan ketidakpastian diukur melalui interval kepercayaan $95%$ ($hat(h)_(t+k) plus.minus 1.96 dot sigma_k$) yang dikalibrasi dari simpangan baku residu himpunan validasi.

=== Agen Pelaporan Situasi Otomatis (Sitrep Advisor) & Kembar Digital 3D
Untuk mendukung pengambilan keputusan cepat, modul *Sitrep Advisor* menyintesis data telemetri aktual, laju naik $d h slash d t$, serta ETTF menjadi laporan situasi berstandar kebencanaan BNPB/BPBD dalam Bahasa Indonesia melalui rekayasa templat berlandaskan fakta (_rule-grounded NLG_) maupun integrasi opsional _Large Language Model_ (LLM) [12].

Di sisi visualisasi antarmuka web berbasis Next.js 14 [7] dan React Three Fiber / Three.js [8], wadah uji dimodelkan sebagai ruang kaca optik berbentuk balok persegi panjang transparan (*box reservoir chamber*) berisi fluida volumetrik biru laut (`#0284c7`) dengan riak ombak permukaan dinamis yang dihitung pada setiap *frame* melalui @eq-riak-3d:

$ z(x, y, t) = A(t) dot [sin(22 r - 3.4 t) + 0.45 cos(16 x + 2.5 t) \
  + 0.45 sin(18 y - 2.0 t)] $ <eq-riak-3d>

dengan $A(t)$ melambangkan energi gelombang dinamis yang melonjak saat tinggi air berubah cepat dan meluruh perlahan saat permukaan air kembali tenang.

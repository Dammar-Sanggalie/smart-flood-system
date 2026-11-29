#import "/template/components.typ": *
#import "/config/gambar.typ": *

= Hasil dan Pembahasan

== Realisasi Perangkat Keras & Validasi Rancangan 3-Sensor

Dasar perakitan perangkat keras telah diuji secara fisik oleh tim menggunakan papan ESP32 DevKit-C V4, sensor ultrasonik HC-SR04, modul LCD 16×2 I2C, lima LED indikator, serta buzzer piezoelektrik di atas wadah uji fisik di meja praktikum (@gbr-hardware-fisik). Arsitektur perluasan 3-sensor mempertahankan pin dasar `S1/A` (`GPIO 5/18`) dan menambahkan `S2/B` (`GPIO 19/23`) serta `S3/C` (`GPIO 16/17`) melalui penjadwalan *round-robin* TDMA `60–150 ms` tanpa konflik bus I2C ataupun pin *boot*, serta dilengkapi mekanisme pemulihan pin `ECHO` yang terkunci logika `HIGH` dan *clamping* zona buta (`< 2,0 cm`).

#figure(
  image(fig-hardware, width: 76%),
  caption: [Dokumentasi realisasi fisik purwarupa ESP32 + LCD 16×2 I2C + wadah uji oleh tim peneliti],
) <gbr-hardware-fisik>

== Matriks Pengujian Mesin Status Multi-Zona (FSM)

Matriks respons aktuator pada perangkat keras ESP32 3-sensor dirancang agar selaras dengan preset kalibrasi dashboard (*Maket Meja 30 cm* maupun *Rig Lab 100 cm*), sebagaimana dirangkum pada @tbl-fsm. Evaluasi status menerapkan prinsip *worst-case* lintas zona sehingga apabila permukaan di sektor hilir (`S3/C`) sudah tergenang atau jarak udara di salah satu wadah memendek di bawah batas bahaya, sirine buzzer $1000$ Hz dan LED Merah segera menyala.

#figure(
  {
    set text(size: 9.2pt)
    set table(inset: 4.5pt)
    tabel(
      (0.85fr, 1.45fr, 1.0fr, 1.15fr, 0.8fr),
      ("Status", "Kondisi Multi-Zona (Maket 30 cm / Lab 100 cm)", "Indikator LED", "Tampilan LCD 16×2", "Buzzer"),
      [SAFE (Aman)], [Jarak semua sensor `> 20 cm` (`> 15 cm` MQTT) / $h_1 < 50$ cm], [Hijau: AKTIF], [`A:.. B:.. C:..` (`AMAN`)], [Mati (_silent_)],
      [WARNING (Siaga)], [Jarak terdekat `15–20 cm` (`10–15 cm` MQTT) atau `S2` basah], [Kuning: AKTIF], [Info sensor terdekat (`SIAGA`)], [Mati (_silent_)],
      [DANGER (Bahaya)], [Jarak `<= 15 cm` (`<= 10 cm` MQTT) atau `S3` tergenang], [LED Merah A/B/C / Strobo `100 ms`], [`BAHAYA!` berkedip], [Konstan $1000$ Hz],
      [ERROR / TIMEOUT], [Gema seluruh kanal hilang (`pulseIn == 0`) pada mode HTTP], [3 LED Merah diam], [`ERR SENSOR!`], [Mati (_silent_)],
    )
  },
  caption: [Matriks keputusan status bahaya multi-zona pada firmware ESP32 HTTP & MQTT],
  kind: table,
) <tbl-fsm>

== Hasil Pelatihan Model LSTM & Perhitungan Hidraulika Spasial

Model jaringan saraf LSTM (`hidden=32, window=30, horizon=30`) yang dilatih dengan algoritma BPTT dan optimasi Adam pada $3.940$ sekuens hidrograf selesai dalam waktu $18,28$ detik dan menunjukkan konvergensi mulus (@gbr-lstm-loss). Hasil evaluasi kuantitatif pada $591$ data uji terpisah tersaji pada @tbl-eval-lstm serta divisualisasikan pada @gbr-lstm-eval.

#figure(
  image(fig-lstm-loss, width: 82%),
  caption: [Kurva penurunan RMSE pelatihan dan validasi model LSTM selama 80 epoch],
) <gbr-lstm-loss>

#figure(
  tabel(
    (1.5fr, 0.8fr, 0.8fr, 0.8fr, 1.3fr),
    ("Horizon Evaluasi Uji", "RMSE (cm)", "MAE (cm)", "R² Score", "Catatan Karakteristik"),
    [Horizon Dekat (*Step +8*)], [2,13], [1,52], [0,9895], [Presisi sangat tinggi untuk peringatan dini seketika],
    [Horizon Menengah (*Step +15*)], [3,75], [2,66], [0,9668], [Menopang penghitungan tren $d h slash d t$, ETTF & limpasan],
    [Horizon Jauh (*Step +30*)], [7,62], [5,23], [0,8622], [Variabilitas wajar jangka jauh, dikawal pita 95% CI],
    [*Keseluruhan (*All 30 Steps*) *], [*4,45*], [*2,73*], [*0,9537*], [*Cakupan empiris 95% PI = 94,67%*],
  ),
  caption: [Rekapitulasi metrik akurasi LSTM pada dataset uji terpisah (591 sekuens)],
  kind: table,
) <tbl-eval-lstm>

#figure(
  image(fig-lstm-eval, width: 90%),
  caption: [Evaluasi prediksi multi-horizon LSTM dengan interval kepercayaan 95% pada set uji],
) <gbr-lstm-eval>

Dalam integrasi hidraulika 3-sensor pada `backend/internal/calculation/hydraulic.go`, saat simulasi limpasan melewati ambang bibir tanggul ($H_"excess" = 5,0$ cm, lebar bidang datar $50$ cm, $S_0 = 0,008$, $n = 0,025$), persamaan pelimpah ambang lebar dan hukum Manning menghasilkan debit pelimpasan $q = 0,01905$ m²/s dengan ketebalan aliran datar kesetimbangan $y_"eq" approx 4,32$ cm serta kecepatan rambat luapan datar $v_"manning" approx 44,1$ cm/dtk ($0,44$ m/dtk). Ketika sensor `S2` mulai basah akibat gelombang yang terdeteksi berjeda $4$ detik dari pelimpasan `S1` (jarak $L_(12) = 40$ cm), fungsi `EstimateObservedCelerity()` mengukur celeritas empiris sebesar $10,0$ cm/dtk dan memfusikannya dengan estimasi Manning guna membatasi prediksi jarak jangkauan genangan (*runout extent*).

== Hasil Pengujian Otomatis Backend Go, Benchmark, dan Build Frontend

Seluruh pengujian paket kalkulasi air & hidraulika, layanan ingesti multi-sensor dual-schema (`distanceS1-3Cm` & `sensor1-3Cm` + `activeSensor`), modul AI spasio-temporal (`LSTM + Manning + Sitrep`), *benchmark* latensi inferensi, serta kompilasi produksi antarmuka web Next.js 14 telah dieksekusi langsung pasca-integrasi akhir. Hasil nyata seluruh pengujian dirangkum pada @tbl-hasil-uji-sistem.

#figure(
  {
    set text(size: 9.3pt)
    set table(inset: 4.5pt)
    tabel(
      (1.15fr, 1.85fr, 1.2fr),
      ("Komponen / Paket Uji", "Skenario / Cakupan Perintah Uji", "Hasil Pengujian Nyata"),
      [Kalkulasi & Hidraulika Go (`calculation`)], [`go test -count=1 ./internal/calculation/...` ($13$ uji: 10 kalkulasi tangki + 3 uji pelimpah, Manning & normalisasi)], [*13/13 PASS* ($0,411$ s)],
      [Layanan AI & Spasial Go (`ai`)], [`go test -count=1 ./internal/ai/...` (uji LSTM 95% CI, celeritas `S1→S2`, runout, Sitrep & chat)], [*3/3 PASS* ($0,235$ s)],
      [Ingesti Multi-Sensor (`service`)], [`go test -count=1 ./internal/service/...` (uji ingesti 3-sensor, invalid, skema `activeSensor` 30 cm, & parsial S2)], [*1/1 PASS* ($0,457$ s, 5 skenario)],
      [Benchmark Inferensi LSTM + Spasial Go], [`go test -bench=BenchmarkLSTMInference -benchtime=2s ./internal/ai` ($13.257$ iterasi pada prosesor Apple M1)], [*0,177 ms/op* ($177.082$ ns/op), sangat responsif untuk siklus 0,3–2 dtk],
      [Kompilasi Frontend Next.js 14], [`npm run build` (TypeScript strict check, komponen *shadcn/ui*, Recharts & React Three Fiber 3-Ruang)], [*Compiled & Linted OK* (route `/` = $150$ kB, First Load JS = $249$ kB)],
    )
  },
  caption: [Hasil pengujian unit otomatis terintegrasi, benchmark AI in-process, dan produksi build frontend terbaru],
  kind: table,
) <tbl-hasil-uji-sistem>

== Implementasi Antarmuka Web Dashboard Modern (shadcn/ui & Digital Twin 3-Ruang)

Antarmuka dashboard `http://localhost:3000` kini dirombak memakai sistem desain *shadcn/ui* bertipografi *Poppins* yang terbagi ke dalam tiga tab ringkas agar operator cepat mengambil keputusan:
1. *Tab Ringkasan & Digital Twin 3D 3-Ruang (`TankScene.tsx`)*: Menampilkan *Executive Hero Status Banner*, kartu metrik 3 sensor dengan penanda pemicu aktif (`activeSensor`), serta *Akuarium 3-Ruang* (Wadah A, Wadah B, Wadah C) lengkap dengan sekat akrilik transparan, dasar substrat kerikil, efek kaustik air, dan gelombang dinamis.
2. *Tab Prediksi AI & Sitrep (`WaterLevelChart.tsx` & `AISitrepConsole.tsx`)*: Memplot hidrograf historis `S1`, `S2`, dan `S3` bersama proyeksi LSTM 30 langkah + pita kepercayaan 95%, serta generator *Sitrep Advisor* berstandar BNPB/BPBD lengkap dengan tanya jawab dialog taktis dan salin *broadcast* WhatsApp.
3. *Tab Koneksi Alat & Kalibrasi (`HardwareConnectionPanel.tsx` & `TankConfigForm.tsx`)*: Menyajikan kartu penyandingan instan *HTTP POST LAN* & *MQTT (`broker.emqx.io`)*, tombol pengalih mode *Demo ↔ Live ESP32*, serta *2 Preset Kalibrasi 1-Klik* (*Maket Daratan 30 cm* dan *Rig Lab 100 cm*) agar ambang bahaya di web cocok seketika dengan program ESP32.

== Dokumentasi Pengujian Live Presentasi & Catatan Evaluasi Dosen (Diisi Pasca-Presentasi)

Sub-bab ini sengaja disediakan sebagai lembar pencatatan resmi atas demonstrasi alat secara langsung, tangkapan layar antarmuka saat demo terhubung hardware, serta masukan evaluasi dari Bapak Dosen pengampu saat presentasi proyek akhir dilaksanakan.

=== Rekapitulasi Uji Akurasi Sensor Fisik Saat Demonstrasi

#figure(
  {
    set text(size: 9.2pt)
    set table(inset: 5pt)
    tabel(
      (1.0fr, 1.0fr, 1.0fr, 0.9fr, 1.3fr),
      ("Kanal / Wadah", "Jarak Mistar Nyata (cm)", "Bacaan ESP32 / Dashboard (cm)", "Galat |Δd| (cm)", "Respons LED / Buzzer / Status Web"),
      [Sensor `S1` (Wadah A)], [[ ... cm ]], [[ ... cm ]], [[ ... cm ]], [[ AMAN / SIAGA / BAHAYA ]],
      [Sensor `S2` (Wadah B)], [[ ... cm ]], [[ ... cm ]], [[ ... cm ]], [[ AMAN / SIAGA / BAHAYA ]],
      [Sensor `S3` (Wadah C)], [[ ... cm ]], [[ ... cm ]], [[ ... cm ]], [[ AMAN / SIAGA / BAHAYA ]],
    )
  },
  caption: [Tabel pencatatan hasil uji kalibrasi fisik perangkat keras saat demonstrasi langsung (diisi usai presentasi)],
  kind: table,
) <tbl-uji-demo-live>

=== Dokumentasi Tangkapan Layar Dashboard & Foto Demo Kelas

#figure(
  placeholder-gambar(
    label: "SLOT DOKUMENTASI FOTO DEMO HARDWARE & DASHBOARD 3-RUANG SAAT PRESENTASI",
    petunjuk: "Tempelkan foto demonstrasi langsung perangkat keras bersama Bapak Dosen/tim atau tangkapan layar dashboard live http://localhost:3000 saat menerima paket ESP32.",
    file-target: "figure/dashboard-ai-live.png",
    tinggi: 5.8cm,
  ),
  caption: [Dokumentasi sesi demonstrasi langsung alat 3-sensor terhubung ke dashboard web saat presentasi kelas],
) <gbr-dashboard-live>

=== Catatan Evaluasi, Pertanyaan & Saran Perbaikan Dosen Pengampu

#figure(
  {
    set text(size: 9.2pt)
    set table(inset: 5.5pt)
    tabel(
      (0.45fr, 1.85fr, 1.85fr, 0.85fr),
      ("No.", "Masukan / Pertanyaan Dosen Pengampu (Saat Presentasi)", "Tindak Lanjut Perbaikan / Jawaban Tim", "Status"),
      [1], [[ Catat butir evaluasi / pertanyaan ke-1 dari Bapak Dosen ]], [[ Rencana atau hasil penyesuaian teknis ]], [[ ... ]],
      [2], [[ Catat butir evaluasi / pertanyaan ke-2 dari Bapak Dosen ]], [[ Rencana atau hasil penyesuaian teknis ]], [[ ... ]],
      [3], [[ Catat saran pengembangan lanjutan atau revisi dokumen ]], [[ Rencana atau hasil penyesuaian teknis ]], [[ ... ]],
    )
  },
  caption: [Lembar pencatatan masukan, evaluasi, dan tindak lanjut revisi pasca-presentasi kepada Bapak Dosen],
  kind: table,
) <tbl-evaluasi-dosen>

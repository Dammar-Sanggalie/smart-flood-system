#import "/template/components.typ": *

= Pendahuluan

== Latar Belakang

Banjir merupakan bencana hidrometeorologis tahunan yang paling sering melanda kawasan perkotaan dan Daerah Aliran Sungai (DAS) di Indonesia. Tingginya intensitas curah hujan ekstrem, laju sedimentasi saluran drainase, serta berkurangnya daerah resapan sering kali memicu kenaikan tinggi muka air secara drastis dalam rentang waktu singkat. Keterlambatan penyampaian informasi kenaikan elevasi air menuju ambang kritis menjadi penyebab utama tingginya kerugian harta benda dan risiko keselamatan jiwa.

Pada praktiknya, pemantauan ketinggian air pada saluran drainase, pintu air, maupun wadah retensi lokal masih banyak bergantung pada pembacaan visual manual menggunakan mistar ukur peilskal [3]. Metode manual tersebut bersifat diskret, memiliki latensi pelaporan yang lambat, rentan terhadap kesalahan baca (_human error_) pada malam hari atau saat hujan deras, serta membahayakan keselamatan petugas pengamat lapangan.

Pemanfaatan teknologi _Internet of Things_ (IoT) berbasis mikrokontroler ESP32 [1] dan sensor ultrasonik HC-SR04 [2] memungkinkan pengukuran elevasi air secara nir-sentuh, berkelanjutan, dan presisi tanpa risiko korosi elektroda. Namun, telaah terhadap sistem pemantauan banjir IoT generasi sebelumnya memperlihatkan tiga keterbatasan mendasar:
1. *Bersifat Murni Reaktif*: Peringatan dini baru terpicu ketika elevasi air sudah melewati ambang bahaya fisik, sehingga menyisakan waktu evakuasi (_evacuation lead time_) yang sangat sempit.
2. *Tidak Ada Analitik Prediktif Taktis*: Mayoritas dashboard hanya menyajikan data mentah atau grafik historis tanpa kemampuan menghitung laju perubahan ketinggian air ($d h slash d t$) maupun estimasi waktu sebelum wadah meluap (_Estimated Time to Flood_ / ETTF).
3. *Diseminasi Kebencanaan Masih Manual*: Operator tetap harus menyusun laporan situasi bencana secara manual sebelum dapat menyebarkan instruksi kesiapsiagaan ke masyarakat.

Penelitian ini merancang dan mengimplementasikan *_Smart Flood Early Warning System_* terpadu yang menggabungkan komputasi tepi _non-blocking_ ESP32, server peladen bahasa Go berlatensi rendah, mesin peramalan deret waktu _Deep Learning Long Short-Term Memory_ (LSTM) secara _in-process_, modul pelaporan situasi cerdas berbasis aturan kebencanaan BNPB/BPBD (*Sitrep Advisor*), serta visualisasi *3D Digital Twin* berbasis Next.js 14 dan React Three Fiber.

== Rumusan Masalah

Berdasarkan latar belakang yang diuraikan, rumusan masalah dalam penelitian ini adalah:
1. Bagaimana merancang prototipe perangkat keras IoT berbasis ESP32 dan sensor ultrasonik HC-SR04 yang mampu mengukur ketinggian air secara nir-sentuh serta mengeksekusi aktuator peringatan dini lokal secara _non-blocking_ tanpa _freezing_?
2. Bagaimana membangun arsitektur _backend_ Go yang mengakuisisi data telemetri jalur ganda (HTTP REST POST dan MQTT), menyimpannya ke basis data SQLite, serta menyalurkannya secara _real-time_ via _Server-Sent Events_ (SSE)?
3. Bagaimana melatih dan menyematkan model jaringan saraf tiruan _Long Short-Term Memory_ (LSTM) ke dalam peladen Go untuk memproyeksikan elevasi air multi-langkah dengan interval kepercayaan 95%, menghitung laju naik ($d h slash d t$), serta mengestimasi waktu luapan (ETTF)?
4. Bagaimana merancang modul *Sitrep Advisor* dan asisten dialog taktis yang menyintesis data sensor dan proyeksi LSTM menjadi laporan situasi kebencanaan resmi siap sebar dalam Bahasa Indonesia?
5. Bagaimana mengintegrasikan hasil akuisisi fisik, visualisasi kembar digital 3D interaktif, grafik proyeksi hidrograf LSTM, dan konsol AI dalam satu aplikasi web modern berbasis Next.js 14?

== Batasan Masalah

Agar pengujian dan implementasi tetap terfokus, penelitian ini dibatasi oleh ketentuan berikut:
1. Wadah uji prototipe laboratorium menggunakan model tangki referensi dengan kedalaman efektif $100$ cm ($100 times 50 times 100$ cm, kapasitas $500$ liter) dan sensor ultrasonik HC-SR04 berjangkauan efektif $2$–$400$ cm.
2. Ambang batas klasifikasi status keselamatan pada perangkat keras ditetapkan: *SAFE* ($h < 50$ cm), *WARNING* ($50 <= h < 80$ cm), dan *DANGER* ($h >= 80$ cm); sedangkan pada peladen backend dapat dikonfigurasi dinamis melalui API (bawaan siaga $60%$ dan bahaya $80%$).
3. Pelatihan model LSTM dilakukan pada skenario hidrograf terkurasi berjumlah $3.940$ sekuens jendela waktu ($N = 30$ langkah historis menuju $K = 30$ langkah proyeksi masa depan).
4. Modul *Sitrep Advisor* mengutamakan mesin NLG terstruktur berstandar BNPB/BPBD berbasis fakta telemetri tanpa halusinasi (*rule-grounded*) dengan dukungan opsional integrasi API model bahasa besar (_LLM_) melalui variabel lingkungan.

== Tujuan Penelitian

Tujuan penelitian ini adalah merekayasa, mengimplementasikan, dan mengevaluasi secara empiris sistem deteksi dan peringatan dini banjir cerdas terpadu, dengan sasaran spesifik:
1. Menghasilkan purwarupa fisik ESP32 DevKit-C V4 dengan sensor HC-SR04, penampil LCD 16×2 I2C, rangkaian 5 LED indikator, dan buzzer piezoelektrik $1000$ Hz dengan eksekusi _non-blocking_ `millis()`.
2. Mengimplementasikan server mikro bahasa Go berkinerja tinggi lengkap dengan persistensi SQLite, saluran HTTP/MQTT, dan _streaming_ SSE.
3. Mengembangkan, melatih, dan mengevaluasi akurasi model LSTM (*RMSE*, *MAE*, $R^2$, serta cakupan empiris 95% _prediction interval_) beserta kecepatannya saat dijalankan langsung secara _in-process_ di Go.
4. Menyediakan antarmuka web dashboard Next.js 14 yang memadukan kembar digital 3D reservoir fluida, grafik proyeksi hidrograf LSTM, generator laporan cepat BNPB (*Sitrep*), dan asisten tanya-jawab interaktif.

== Manfaat Penelitian

Penelitian ini diharapkan memberikan kontribusi dalam tiga aspek utama:
1. *Akademis*: Menyajikan implementasi nyata arsitektur AI-IoT yang efisien, di mana bobot model _Deep Learning_ LSTM hasil pelatihan BPTT dijalankan langsung di dalam biner Go tanpa ketergantungan layanan komputasi eksternal yang berat.
2. *Praktis*: Menyediakan perangkat pemantau dan sistem pendukung keputusan (_decision support system_) berlatensi rendah bagi pengelola pintu air dan petugas kebencanaan guna memantau tren luapan sebelum banjir terjadi.
3. *Sosial*: Memperluas waktu persiapan evakuasi warga melalui peringatan suara/visual langsung di lokasi serta pesan siaran cepat yang jelas dan terstruktur.

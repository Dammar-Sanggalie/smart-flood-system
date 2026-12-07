/**
 * Script untuk membuat File Presentasi PowerPoint (.pptx)
 * Proyek Smart Flood Early Warning System (Kelompok 3 TI 2024I UNESA)
 * Format 16:9 Widescreen, 14 Slide Komprehensif Berstandar Akademik & Sidang.
 */

const pptxgen = require('pptxgenjs');
const path = require('path');
const fs = require('fs');

async function generatePresentation() {
  const pptx = new pptxgen();
  pptx.layout = 'LAYOUT_16x9'; // 10 x 5.625 inches
  pptx.author = 'Kelompok 3 TI 2024I UNESA';
  pptx.company = 'Universitas Negeri Surabaya';
  pptx.title = 'Presentasi Smart Flood Early Warning System 3-Sensor AI-IoT';

  // Path Gambar
  const figDir = path.resolve(__dirname, '../Presentasi_Smart_Flood_Typst/figure');
  const logoUnesa = path.join(figDir, 'logo-unesa.png');
  const skema3Sensor = path.join(figDir, 'skema-3-sensor.png');
  const fotoHardware = path.join(figDir, 'foto-hardware.jpg');
  const prototipeLab = path.join(figDir, 'prototipe-3sensor-lab.jpg');
  const prototipeLap = path.join(figDir, 'prototipe-lapangan-ip65.jpg');
  const lstmLoss = path.join(figDir, 'lstm-training-loss.png');
  const lstmEval = path.join(figDir, 'lstm-forecast-eval.png');
  const twinUi = path.join(figDir, 'dashboard-3d-kembar-digital.jpg');

  // Skema Warna
  const C = {
    navy: '0f172a',
    navyDark: '090d16',
    slate: '334155',
    muted: '64748b',
    border: 'cbd5e1',
    bgPage: 'f8fafc',
    white: 'ffffff',
    sky: '0284c7',
    skyBg: 'f0f9ff',
    skyBd: 'bae6fd',
    skyText: '0369a1',
    teal: '0f766e',
    tealBg: 'f0fdfa',
    tealBd: '99f6e4',
    amber: 'b45309',
    amberBg: 'fffbeb',
    amberBd: 'fde68a',
    rose: 'be123c',
    roseBg: 'fff1f2',
    roseBd: 'fecdd3',
    violet: '6d28d9',
    vioBg: 'f5f3ff',
    vioBd: 'ddd6fe',
    emerald: '047857',
    emBg: 'ecfdf5',
    emBd: 'a7f3d0'
  };

  const TOTAL_SLIDES = 14;

  // Helper Header & Footer
  function applyStandardHeader(slide, title, subtitle, slideNum) {
    slide.background = { color: C.bgPage };

    // Header Navy Bar
    slide.addShape(pptx.ShapeType.rect, {
      x: 0, y: 0, w: 10, h: 0.82,
      fill: { color: C.navy },
      line: { type: 'none' }
    });

    // Accent line below header
    slide.addShape(pptx.ShapeType.rect, {
      x: 0, y: 0.82, w: 10, h: 0.04,
      fill: { color: C.sky },
      line: { type: 'none' }
    });

    // Header Title
    slide.addText(title, {
      x: 0.4, y: 0.1, w: 8.5, h: 0.38,
      fontSize: 15, bold: true, color: C.white, fontFace: 'Calibri'
    });

    // Header Subtitle
    if (subtitle) {
      slide.addText(subtitle, {
        x: 0.4, y: 0.46, w: 8.5, h: 0.28,
        fontSize: 9.5, color: '93c5fd', fontFace: 'Calibri'
      });
    }

    // Logo Unesa
    if (fs.existsSync(logoUnesa)) {
      slide.addImage({
        path: logoUnesa,
        x: 9.15, y: 0.1, w: 0.62, h: 0.62
      });
    }

    // Footer divider line
    slide.addShape(pptx.ShapeType.line, {
      x: 0.4, y: 5.24, w: 9.2, h: 0,
      line: { color: C.border, width: 0.8 }
    });

    // Footer Text Left
    slide.addText('Proyek Tugas Akhir IoT · Kelompok 3 TI 2024I · S1 Teknik Informatika UNESA', {
      x: 0.4, y: 5.28, w: 7.0, h: 0.25,
      fontSize: 8.5, color: C.muted, fontFace: 'Calibri'
    });

    // Footer Text Right
    slide.addText(`Slide ${slideNum} / ${TOTAL_SLIDES}`, {
      x: 8.0, y: 5.28, w: 1.6, h: 0.25,
      fontSize: 9, bold: true, color: C.skyText, align: 'right', fontFace: 'Calibri'
    });
  }

  // Helper Card Box
  function addCard(slide, { x, y, w, h, title, titleColor = C.navy, bgColor = C.white, borderColor = C.border, pad = 0.1 }) {
    slide.addShape(pptx.ShapeType.roundRect, {
      x, y, w, h, rectRadius: 0.08,
      fill: { color: bgColor },
      line: { color: borderColor, width: 0.8 }
    });

    if (title) {
      slide.addText(title, {
        x: x + pad, y: y + pad, w: w - (pad * 2), h: 0.28,
        fontSize: 10.5, bold: true, color: titleColor, fontFace: 'Calibri'
      });
      slide.addShape(pptx.ShapeType.line, {
        x: x + pad, y: y + pad + 0.3, w: w - (pad * 2), h: 0,
        line: { color: borderColor, width: 0.6 }
      });
    }
  }

  // =========================================================================
  // SLIDE 1: COVER SLIDE
  // =========================================================================
  {
    const slide = pptx.addSlide();
    slide.background = { color: C.navy };

    // Header Logos & Department Info
    if (fs.existsSync(logoUnesa)) {
      slide.addImage({
        path: logoUnesa,
        x: 0.5, y: 0.4, w: 1.0, h: 1.0
      });
    }

    slide.addText('PRESENTASI PROYEK AKHIR — MATA KULIAH INTERNET OF THINGS', {
      x: 1.7, y: 0.45, w: 6.5, h: 0.3,
      fontSize: 11, bold: true, color: '38bdf8', fontFace: 'Calibri'
    });

    slide.addText('Program Studi S1 Teknik Informatika · Fakultas Teknik · Universitas Negeri Surabaya · 2026', {
      x: 1.7, y: 0.75, w: 6.5, h: 0.25,
      fontSize: 9.5, color: 'cbd5e1', fontFace: 'Calibri'
    });

    // Badge Kelas
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 8.2, y: 0.45, w: 1.3, h: 0.45, rectRadius: 0.05,
      fill: { color: '1e293b' },
      line: { color: '38bdf8', width: 1 }
    });
    slide.addText('KELOMPOK 3\nTI 2024I', {
      x: 8.2, y: 0.45, w: 1.3, h: 0.45,
      fontSize: 8.5, bold: true, color: 'e0f2fe', align: 'center', fontFace: 'Calibri'
    });

    // Divider
    slide.addShape(pptx.ShapeType.line, {
      x: 0.5, y: 1.6, w: 9.0, h: 0,
      line: { color: '334155', width: 1 }
    });

    // Main Title
    slide.addText('SMART FLOOD EARLY WARNING SYSTEM', {
      x: 0.5, y: 1.75, w: 9.0, h: 0.6,
      fontSize: 24, bold: true, color: C.white, fontFace: 'Calibri'
    });

    // Subtitle
    slide.addText('Sistem Peringatan Dini Banjir Berbasis Array 3-Sensor Spasio-Temporal TDMA, Model Hidraulika Manning, Prediksi Luapan Daratan Real-Time & Kembar Digital 3D (3 Pos Desa)', {
      x: 0.5, y: 2.35, w: 9.0, h: 0.55,
      fontSize: 12, color: '7dd3fc', fontFace: 'Calibri'
    });

    // Bottom Box - Author Team & Lecturer
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 0.5, y: 3.15, w: 5.5, h: 1.85, rectRadius: 0.08,
      fill: { color: '1e293b' },
      line: { color: '334155', width: 0.8 }
    });

    slide.addText('TIM PENELITI (MAHASISWA):', {
      x: 0.7, y: 3.25, w: 5.1, h: 0.25,
      fontSize: 9.5, bold: true, color: '94a3b8', fontFace: 'Calibri'
    });

    const authors = [
      { name: '1. Fathan Orvala', nim: 'NIM. 25051204271' },
      { name: '2. Kevin Dzaky Hendratama', nim: 'NIM. 25051204293' },
      { name: '3. Dammar Sanggalie', nim: 'NIM. 25051204254' },
      { name: '4. Aditya Putra Wicaksana', nim: 'NIM. 25051204384' },
    ];

    authors.forEach((a, idx) => {
      const rowY = 3.55 + (idx * 0.32);
      slide.addText(a.name, {
        x: 0.7, y: rowY, w: 3.0, h: 0.25,
        fontSize: 10, bold: true, color: C.white, fontFace: 'Calibri'
      });
      slide.addText(a.nim, {
        x: 3.7, y: rowY, w: 2.0, h: 0.25,
        fontSize: 9.5, color: '94a3b8', fontFace: 'Calibri'
      });
    });

    // Lecturer & Telemetry Card
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 6.2, y: 3.15, w: 3.3, h: 1.85, rectRadius: 0.08,
      fill: { color: '1e293b' },
      line: { color: '334155', width: 0.8 }
    });

    slide.addText('DOSEN PENGAMPU:', {
      x: 6.4, y: 3.25, w: 2.9, h: 0.22,
      fontSize: 9, bold: true, color: '94a3b8', fontFace: 'Calibri'
    });
    slide.addText('Azis Suroni, S.Kom., M.Kom.', {
      x: 6.4, y: 3.48, w: 2.9, h: 0.3,
      fontSize: 11.5, bold: true, color: '38bdf8', fontFace: 'Calibri'
    });

    slide.addText('TOPIK TELEMETRI MQTT (EMQX):', {
      x: 6.4, y: 3.9, w: 2.9, h: 0.22,
      fontSize: 8.5, bold: true, color: '94a3b8', fontFace: 'Calibri'
    });
    slide.addText('ti2024i/kelompok3/smartflood/data', {
      x: 6.4, y: 4.12, w: 2.9, h: 0.25,
      fontSize: 8.5, color: 'cbd5e1', fontFace: 'Courier New'
    });
    slide.addText('Server Broker: broker.emqx.io:1883', {
      x: 6.4, y: 4.38, w: 2.9, h: 0.22,
      fontSize: 8, color: '94a3b8', fontFace: 'Calibri'
    });

    // Bottom Badge
    slide.addText('Hardware ESP32 3-Sensor TDMA · Go & Node API · Next.js 14 3D Digital Twin · LSTM AI Embedded', {
      x: 0.5, y: 5.15, w: 9.0, h: 0.3,
      fontSize: 8.5, color: '94a3b8', align: 'center', fontFace: 'Calibri'
    });
  }

  // =========================================================================
  // SLIDE 2: AGENDA & RINGKASAN EKSEKUTIF
  // =========================================================================
  {
    const slide = pptx.addSlide();
    applyStandardHeader(slide, 'Ringkasan Eksekutif & Capaian Proyek', 'Gambaran menyeluruh dari arsitektur perangkat keras hingga model kecerdasan buatan & 3D Twin', 2);

    // 4 KPI Cards
    const kpis = [
      { val: '3 Sensor', lbl: 'Array TDMA ESP32', sub: '60–150 ms anti-crosstalk', color: C.skyText, bg: C.skyBg, bd: C.skyBd },
      { val: '≤ 20 cm', lbl: 'Ambang Batas Bahaya', sub: 'Air sejajar daratan desa', color: C.rose, bg: C.roseBg, bd: C.roseBd },
      { val: '0,9537', lbl: 'Skor R² AI LSTM', sub: 'RMSE 4,45 cm (30-step)', color: C.violet, bg: C.vioBg, bd: C.vioBd },
      { val: 'Real-Time', lbl: 'Estimasi Tiba di Desa', sub: 'Skala 1 km = 100 cm maket', color: C.emerald, bg: C.emBg, bd: C.emBd },
    ];

    kpis.forEach((k, idx) => {
      const kX = 0.4 + (idx * 2.35);
      slide.addShape(pptx.ShapeType.roundRect, {
        x: kX, y: 1.0, w: 2.15, h: 1.0, rectRadius: 0.08,
        fill: { color: k.bg },
        line: { color: k.bd, width: 1 }
      });
      slide.addText(k.val, {
        x: kX, y: 1.08, w: 2.15, h: 0.35,
        fontSize: 16, bold: true, color: k.color, align: 'center', fontFace: 'Calibri'
      });
      slide.addText(k.lbl, {
        x: kX, y: 1.45, w: 2.15, h: 0.25,
        fontSize: 9.5, bold: true, color: C.navy, align: 'center', fontFace: 'Calibri'
      });
      slide.addText(k.sub, {
        x: kX, y: 1.68, w: 2.15, h: 0.22,
        fontSize: 8, color: C.muted, align: 'center', fontFace: 'Calibri'
      });
    });

    // 2 Kolom Konten
    addCard(slide, { x: 0.4, y: 2.15, w: 4.45, h: 2.95, title: 'Alur Pembahasan Presentasi', titleColor: C.navy });
    const alurItems = [
      { num: '1', title: 'Latar Belakang & Urgensi:', desc: 'Keterbatasan sensor tunggal dan perlunya pemantauan 3 pos sungai antar-desa dalam satu kecamatan.' },
      { num: '2', title: 'Arsitektur & Hardware:', desc: 'ESP32 TDMA non-blocking, skema dual-link MQTT/HTTP, dan Bill of Materials hemat biaya (±Rp 254 rb).' },
      { num: '3', title: 'Model Fisika & Hidraulika:', desc: 'Ambang batas baru (≤20 cm Bahaya), laju kenaikan air, dan estimasi waktu tiba luapan di pemukiman (1 km = 100 cm).' },
      { num: '4', title: 'AI LSTM & Dashboard 3D:', desc: 'Prediksi elevasi 30-step, Kembar Digital 3D (Pos A/B/C), dan Sitrep SOP BNPB otomatis 1-klik broadcast.' },
    ];

    alurItems.forEach((it, idx) => {
      const aY = 2.65 + (idx * 0.58);
      slide.addText(it.num + '.', {
        x: 0.55, y: aY, w: 0.25, h: 0.25,
        fontSize: 9.5, bold: true, color: C.skyText, fontFace: 'Calibri'
      });
      slide.addText([
        { text: it.title + ' ', options: { bold: true, color: C.navy } },
        { text: it.desc, options: { color: C.slate } }
      ], {
        x: 0.82, y: aY, w: 3.85, h: 0.52,
        fontSize: 8.5, fontFace: 'Calibri', margin: 0
      });
    });

    // Kolom Kanan: 4 Pertanyaan Kunci Operasional
    addCard(slide, { x: 5.15, y: 2.15, w: 4.45, h: 2.95, title: 'Empat Jawaban Operasional Sistem', titleColor: C.skyText, bgColor: C.skyBg, borderColor: C.skyBd });
    const pertanyaan = [
      { q: '1. Kapan air akan meluap ke daratan?', a: 'Dihitung via ETTF (Estimated Time to Flood) berdasarkan sisa jarak ke bibir tanggul (20 cm) dan laju kenaikan air.' },
      { q: '2. Seberapa cepat air menjalar ke desa?', a: 'Dihitung dinamis menggunakan rumus hidraulika limpasan Manning dan observasi Time-of-Flight lintas sensor.' },
      { q: '3. Berapa lama air tiba di pemukiman warga?', a: 'Dihitung real-time untuk jarak desa 1 km (100 cm maket), memberikan lead time evakuasi bagi warga desa.' },
      { q: '4. Apa tindakan taktis petugas BPBD/Warga?', a: 'Dihasilkan otomatis melalui Sitrep BNPB dan draf pesan WhatsApp broadcast 1-klik siap sebar.' }
    ];

    pertanyaan.forEach((p, idx) => {
      const pY = 2.65 + (idx * 0.58);
      slide.addText([
        { text: p.q + '\n', options: { bold: true, color: C.navy, fontSize: 8.8 } },
        { text: p.a, options: { color: C.slate, fontSize: 8.2 } }
      ], {
        x: 5.3, y: pY, w: 4.15, h: 0.54,
        fontFace: 'Calibri', margin: 0
      });
    });
  }

  // =========================================================================
  // SLIDE 3: LATAR BELAKANG & MASALAH
  // =========================================================================
  {
    const slide = pptx.addSlide();
    applyStandardHeader(slide, 'Latar Belakang & Urgensi Pemantauan Antar-Desa', 'Mengapa sistem EWS konvensional 1-sensor tidak lagi memadai untuk mitigasi banjir luapan sungai', 3);

    // Kiri: Kelemahan Sistem 1 Sensor
    addCard(slide, { x: 0.4, y: 1.05, w: 4.45, h: 3.2, title: 'Kelemahan Pemantau Banjir Konvensional (1-Sensor)', titleColor: C.rose, bgColor: C.roseBg, borderColor: C.roseBd });
    const weaknesses = [
      { title: 'Deteksi Reaktif di Titik Tunggal:', desc: 'Alarm sirine baru menyala ketika air sudah tinggi di lokasi alat. Tidak ada peringatan awal sebelum debit besar datang.' },
      { title: 'Buta Dinamika Luapan Daratan:', desc: 'Tidak mengetahui seberapa cepat air yang meluap dari tanggul mengalir menuju permukiman warga (overland flood flow).' },
      { title: 'Tanpa Estimasi Waktu Tiba (Lead Time):', desc: 'Warga desa tidak tahu berapa menit waktu yang tersisa sebelum banjir menenggelamkan rumah, menyebabkan kepanikan evakuasi.' },
      { title: 'Ketergantungan Ekosistem Berat & Manual:', desc: 'Sebagian besar prototipe akademis memerlukan server Python berat yang sulit dioperasikan oleh relawan lapangan.' }
    ];

    weaknesses.forEach((w, idx) => {
      const wY = 1.55 + (idx * 0.65);
      slide.addText([
        { text: `• ${w.title} `, options: { bold: true, color: C.rose } },
        { text: w.desc, options: { color: C.slate } }
      ], {
        x: 0.6, y: wY, w: 4.05, h: 0.6,
        fontSize: 8.5, fontFace: 'Calibri', margin: 0
      });
    });

    // Kanan: Solusi Terpadu 3-Sensor
    addCard(slide, { x: 5.15, y: 1.05, w: 4.45, h: 3.2, title: 'Solusi Terpadu Smart Flood 3-Sensor Spasio-Temporal', titleColor: C.skyText, bgColor: C.skyBg, borderColor: C.skyBd });
    const solutions = [
      { title: 'Array 3-Sensor (Pos Desa A → B → C):', desc: 'Satu ESP32 memantau hulu sungai (Desa A), bendung/pelimpah (Desa B), dan muara/pemukiman (Desa C) sekaligus.' },
      { title: 'Integrasi Fisika Hidraulika + AI LSTM:', desc: 'Menggabungkan hukum hidraulika penjalaran gelombang Manning dengan deep learning LSTM untuk prediksi elevasi 30 langkah ke depan.' },
      { title: 'Estimasi Waktu Tiba Luapan Real-Time:', desc: 'Menghitung waktu meluap (ETTF) dan waktu tiba di pemukiman desa (1 km = 100 cm maket) secara dinamis tiap detik.' },
      { title: 'Siap Operasional & Visual 3D Interaktif:', desc: 'Dilengkapi Digital Twin 3D 3-ruang, generator laporan SOP BNPB, dan transmisi cloud MQTT latensi rendah (<300 ms).' }
    ];

    solutions.forEach((s, idx) => {
      const sY = 1.55 + (idx * 0.65);
      slide.addText([
        { text: `✓ ${s.title} `, options: { bold: true, color: C.skyText } },
        { text: s.desc, options: { color: C.slate } }
      ], {
        x: 5.35, y: sY, w: 4.05, h: 0.6,
        fontSize: 8.5, fontFace: 'Calibri', margin: 0
      });
    });

    // Box Bawah: Nilai Kebaruan
    addCard(slide, { x: 0.4, y: 4.35, w: 9.2, h: 0.75, bgColor: C.white, borderColor: C.skyBd });
    slide.addText([
      { text: 'FOKUS INOVASI TIM: ', options: { bold: true, color: C.violet } },
      { text: 'Mengubah sensor ultrasonik ekonomis menjadi sistem peringatan dini prediktif spasio-temporal yang menjawab secara ilmiah: ', options: { color: C.slate } },
      { text: 'Kapan air meluap, seberapa cepat air bergerak, kapan tiba di desa, dan apa langkah evakuasi yang harus segera diambil.', options: { bold: true, color: C.navy } }
    ], {
      x: 0.6, y: 4.45, w: 8.8, h: 0.55,
      fontSize: 9, fontFace: 'Calibri', margin: 0
    });
  }

  // =========================================================================
  // SLIDE 4: ARSITEKTUR SISTEM 5 TINGKAT
  // =========================================================================
  {
    const slide = pptx.addSlide();
    applyStandardHeader(slide, 'Arsitektur Sistem Terintegrasi 5 Tingkat (End-to-End Pipeline)', 'Alur telemetri mulai dari pembacaan sensor fisik ultrasonik hingga visualisasi 3D real-time', 4);

    // 5 Horizontal Step Cards
    const layers = [
      { num: 'Tingkat 1', title: 'Persepsi Tepi', sub: 'ESP32 & Multi-Sensor', items: ['3× HC-SR04 TDMA', 'LCD 16×2 I2C (0x27)', '5 Indikator LED', 'Buzzer Alarm 1 kHz'], color: C.skyText, bd: C.skyBd, bg: C.skyBg },
      { num: 'Tingkat 2', title: 'Jaringan IoT', sub: 'MQTT & HTTP Dual-Link', items: ['EMQX broker.emqx.io', 'Topik MQTT Kelompok 3', 'Latensi < 300 ms', 'HTTP POST Failover'], color: C.teal, bd: C.tealBd, bg: C.tealBg },
      { num: 'Tingkat 3', title: 'Middleware', sub: 'Go / Node Backend', items: ['Normalisasi 3 Pos Desa', 'SSE Stream Real-Time', 'Dual-Schema Ingestion', 'SQLite WAL Persistence'], color: C.navy, bd: C.border, bg: C.white },
      { num: 'Tingkat 4', title: 'AI & Hidraulika', sub: 'In-Process Computation', items: ['LSTM Elevasi (R²=0.95)', 'Rumus Laju Naik dh/dt', 'Kecepatan Luapan Manning', 'Sitrep Generator BNPB'], color: C.violet, bd: C.vioBd, bg: C.vioBg },
      { num: 'Tingkat 5', title: 'Antarmuka 3D', sub: 'Next.js 14 Dashboard', items: ['Three.js 3D Aquarium', 'Panel Spasial Runout', 'Grafik Hidrograf Live', 'Broadcast WhatsApp 1-Klik'], color: C.amber, bd: C.amberBd, bg: C.amberBg }
    ];

    layers.forEach((ly, idx) => {
      const lX = 0.4 + (idx * 1.88);
      slide.addShape(pptx.ShapeType.roundRect, {
        x: lX, y: 1.05, w: 1.76, h: 2.15, rectRadius: 0.08,
        fill: { color: ly.bg },
        line: { color: ly.bd, width: 1 }
      });

      slide.addText(ly.num, {
        x: lX, y: 1.12, w: 1.76, h: 0.2,
        fontSize: 7.5, bold: true, color: ly.color, align: 'center', fontFace: 'Calibri'
      });
      slide.addText(ly.title, {
        x: lX, y: 1.3, w: 1.76, h: 0.25,
        fontSize: 9.5, bold: true, color: C.navy, align: 'center', fontFace: 'Calibri'
      });
      slide.addText(ly.sub, {
        x: lX, y: 1.52, w: 1.76, h: 0.2,
        fontSize: 7.5, color: C.muted, align: 'center', fontFace: 'Calibri'
      });

      slide.addShape(pptx.ShapeType.line, {
        x: lX + 0.15, y: 1.74, w: 1.46, h: 0,
        line: { color: ly.bd, width: 0.6 }
      });

      const bullets = ly.items.map(it => `• ${it}`).join('\n');
      slide.addText(bullets, {
        x: lX + 0.1, y: 1.8, w: 1.56, h: 1.3,
        fontSize: 7.8, color: C.slate, fontFace: 'Calibri', lineSpacingMultiple: 1.15
      });

      // Panah antar layer
      if (idx < 4) {
        slide.addText('➔', {
          x: lX + 1.76, y: 1.9, w: 0.16, h: 0.3,
          fontSize: 10, bold: true, color: C.skyText, align: 'center'
        });
      }
    });

    // Bagian Bawah: Gambar Skema 3 Sensor & Penjelasan Ingesti
    if (fs.existsSync(skema3Sensor)) {
      slide.addImage({
        path: skema3Sensor,
        x: 0.4, y: 3.3, w: 4.45, h: 1.8,
        sizing: { type: 'contain', w: 4.45, h: 1.8 }
      });
    }

    addCard(slide, { x: 5.15, y: 3.3, w: 4.45, h: 1.8, title: 'Keunggulan Dual-Link & Ingesti Fleksibel', titleColor: C.skyText, bgColor: C.skyBg, borderColor: C.skyBd });
    slide.addText([
      { text: '• Dual Transpor Jaringan:\n', options: { bold: true, color: C.navy } },
      { text: 'ESP32 dapat mempublikasikan data ke MQTT Broker EMQX (port 1883) dengan interval 300 ms, serta failover HTTP POST ke backend lokal (port 8080).\n\n', options: { color: C.slate } },
      { text: '• Toleransi Sensor Sebagian (Partial Hookup):\n', options: { bold: true, color: C.navy } },
      { text: 'Backend secara pintar mendeteksi apakah 1, 2, atau 3 sensor yang aktif. Jika hanya Sensor A yang terhubung, sistem tetap berjalan normal tanpa error crash.', options: { color: C.slate } }
    ], {
      x: 5.3, y: 3.75, w: 4.15, h: 1.25,
      fontSize: 8.2, fontFace: 'Calibri', margin: 0
    });
  }

  // =========================================================================
  // SLIDE 5: HARDWARE TDMA, RELIABILITAS & BOM BIAYA
  // =========================================================================
  {
    const slide = pptx.addSlide();
    applyStandardHeader(slide, 'Perancangan Hardware TDMA, Pinout & Biaya (BOM)', 'Penjadwalan bebas crosstalk akustik, penanganan error, dan rekapitulasi biaya pembuatan prototipe', 5);

    // Kiri: Tabel Pinout ESP32
    addCard(slide, { x: 0.4, y: 1.05, w: 5.0, h: 4.05, title: 'Peta Pin ESP32 & Fitur Firmware TDMA', titleColor: C.navy });

    const pinRows = [
      [{ text: 'Komponen', options: { bold: true, fill: { color: C.navy }, color: C.white } },
       { text: 'Pin GPIO', options: { bold: true, fill: { color: C.navy }, color: C.white } },
       { text: 'Fungsi & Fitur Keandalan', options: { bold: true, fill: { color: C.navy }, color: C.white } }],
      [{ text: 'Sensor S1 (Pos A)' }, { text: 'Trig: 5, Echo: 18' }, { text: 'TDMA Slot 1, timeout echo 25ms, clamp <2cm' }],
      [{ text: 'Sensor S2 (Pos B)' }, { text: 'Trig: 19, Echo: 23' }, { text: 'TDMA Slot 2, jeda 60ms redam crosstalk' }],
      [{ text: 'Sensor S3 (Pos C)' }, { text: 'Trig: 16, Echo: 17' }, { text: 'TDMA Slot 3, deteksi banjir hilir' }],
      [{ text: 'LCD 16×2 I2C' }, { text: 'SDA: 21, SCL: 22' }, { text: 'Alamat 0x27, tampil status S1/S2/S3' }],
      [{ text: '5 LED Indikator' }, { text: '25, 26, 27, 33, 32' }, { text: 'Hijau (Aman), Kuning (Siaga), 3 Merah (Bahaya)' }],
      [{ text: 'Buzzer Alarm' }, { text: 'GPIO 14' }, { text: 'Frekuensi 1000 Hz aktif saat level Bahaya' }]
    ];

    slide.addTable(pinRows, {
      x: 0.55, y: 1.5, w: 4.7, h: 2.2,
      colW: [1.2, 1.2, 2.3],
      fontSize: 7.8, fontFace: 'Calibri',
      border: { color: C.border, width: 0.5 },
      fill: { color: C.white }
    });

    slide.addText([
      { text: 'Prinsip TDMA (Time Division Multiple Access):\n', options: { bold: true, color: C.navy, fontSize: 8.5 } },
      { text: 'Gelombang ultrasonik 40 kHz membutuhkan waktu untuk meredam agar tidak memicu false echo pada sensor tetangga. Dengan pemicuan bergantian tiap 60 ms, gelombang akustik dapat merambat hingga >20 meter tanpa menimbulkan crosstalk antar-sensor.', options: { color: C.slate, fontSize: 8 } }
    ], {
      x: 0.55, y: 3.8, w: 4.7, h: 1.15,
      fontFace: 'Calibri', margin: 0
    });

    // Kanan: Gambar Hardware & Tabel BOM
    if (fs.existsSync(fotoHardware)) {
      slide.addImage({
        path: fotoHardware,
        x: 5.6, y: 1.05, w: 4.0, h: 1.85,
        sizing: { type: 'contain', w: 4.0, h: 1.85 }
      });
    }

    addCard(slide, { x: 5.6, y: 3.0, w: 4.0, h: 2.1, title: 'Bill of Materials (Estimasi Biaya Prototipe)', titleColor: C.emerald, borderColor: C.emBd, bgColor: C.emBg });

    const bomRows = [
      [{ text: 'Komponen Hardware', options: { bold: true } }, { text: 'Biaya (Rp)', options: { bold: true, align: 'right' } }],
      [{ text: '1× ESP32 DevKit-C V4' }, { text: 'Rp 55.000', options: { align: 'right' } }],
      [{ text: '3× Sensor Ultrasonik HC-SR04' }, { text: 'Rp 45.000', options: { align: 'right' } }],
      [{ text: '1× LCD 16×2 + Modul I2C' }, { text: 'Rp 28.000', options: { align: 'right' } }],
      [{ text: '5× LED, Buzzer, Resistor, Jumper' }, { text: 'Rp 36.000', options: { align: 'right' } }],
      [{ text: 'Wadah Uji Akrilik 3 Sekat' }, { text: 'Rp 65.000', options: { align: 'right' } }],
      [{ text: 'Adaptor 5V 2A & Kabel Micro USB' }, { text: 'Rp 25.000', options: { align: 'right' } }],
      [{ text: 'TOTAL BIAYA PERAKITAN', options: { bold: true, color: C.emerald } }, { text: '± Rp 254.000', options: { bold: true, color: C.emerald, align: 'right' } }]
    ];

    slide.addTable(bomRows, {
      x: 5.75, y: 3.4, w: 3.7, h: 1.55,
      colW: [2.5, 1.2],
      fontSize: 7.8, fontFace: 'Calibri',
      border: { color: C.emBd, width: 0.5 },
      fill: { color: C.white }
    });
  }

  // =========================================================================
  // SLIDE 6: SKALA MODEL & AMBANG BATAS SENSOR TERKALIBRASI
  // =========================================================================
  {
    const slide = pptx.addSlide();
    applyStandardHeader(slide, 'Skala Model & Ambang Batas Sensor Terkalibrasi', 'Penetapan batas bahaya fisik dan rasio penskalaan antara sungai nyata dengan maket laboratorium', 6);

    // Kiri: Logika Ambang Batas Jarak Sensor ke Muka Air
    addCard(slide, { x: 0.4, y: 1.05, w: 4.45, h: 4.05, title: 'Logika Ambang Batas (Jarak Sensor ke Air)', titleColor: C.navy });

    const thresholds = [
      {
        badge: 'AMAN (HIJAU)',
        range: 'Jarak Sensor > 25 cm',
        desc: 'Elevasi air sungai berada di dasar atau ketinggian normal (kapasitas penampang saluran masih longgar). Belum ada ancaman limpasan ke daratan.',
        color: C.emerald, bg: C.emBg, bd: C.emBd
      },
      {
        badge: 'SIAGA (KUNING)',
        range: 'Jarak Sensor 21 – 25 cm',
        desc: 'Elevasi air meningkat mendekati bibir tanggul sungai (tersisa 1–5 cm ruang tampung). Sistem mengaktifkan peringatan dini dan menghitung laju kenaikan air.',
        color: C.amber, bg: C.amberBg, bd: C.amberBd
      },
      {
        badge: 'BAHAYA (MERAH)',
        range: 'Jarak Sensor ≤ 20 cm',
        desc: 'Air telah mencapai bibir tanggul (jarak 20 cm = permukaan daratan desa). Air mulai meluap dan menjalar menuju pemukiman warga!',
        color: C.rose, bg: C.roseBg, bd: C.roseBd
      }
    ];

    thresholds.forEach((th, idx) => {
      const tY = 1.5 + (idx * 1.15);
      slide.addShape(pptx.ShapeType.roundRect, {
        x: 0.55, y: tY, w: 4.15, h: 1.05, rectRadius: 0.06,
        fill: { color: th.bg },
        line: { color: th.bd, width: 1 }
      });
      slide.addText(th.badge + '  |  ' + th.range, {
        x: 0.7, y: tY + 0.08, w: 3.85, h: 0.25,
        fontSize: 9.5, bold: true, color: th.color, fontFace: 'Calibri'
      });
      slide.addText(th.desc, {
        x: 0.7, y: tY + 0.35, w: 3.85, h: 0.62,
        fontSize: 8.2, color: C.slate, fontFace: 'Calibri', margin: 0
      });
    });

    // Kanan: Skala Lapangan vs Maket
    addCard(slide, { x: 5.15, y: 1.05, w: 4.45, h: 4.05, title: 'Rasio Penskalaan (Kasus Nyata vs Simulasi Maket)', titleColor: C.skyText });

    const scaleRows = [
      [{ text: 'Parameter', options: { bold: true, fill: { color: C.skyText }, color: C.white } },
       { text: 'Kasus Nyata (Sungai)', options: { bold: true, fill: { color: C.skyText }, color: C.white } },
       { text: 'Simulasi Maket Lab', options: { bold: true, fill: { color: C.skyText }, color: C.white } }],
      [{ text: 'Jarak Sungai ke Desa' }, { text: '1 km (1.000 meter)' }, { text: '100 cm (1 meter)' }],
      [{ text: 'Jarak Antar Pos Sensor' }, { text: '5 km (Antar-Desa)' }, { text: '40 – 50 cm' }],
      [{ text: 'Tinggi Bibir Tanggul' }, { text: 'Elevasi 0 meter daratan' }, { text: 'Jarak Sensor = 20 cm' }],
      [{ text: 'Rasio Skala Jarak' }, { text: '1 : 1.000 (Horizontal)' }, { text: '1 cm maket = 10 m nyata' }],
      [{ text: 'Kecepatan Luapan Datar' }, { text: '0,5 – 2,0 m/detik' }, { text: '1,0 – 5,0 cm/detik' }]
    ];

    slide.addTable(scaleRows, {
      x: 5.3, y: 1.5, w: 4.15, h: 2.1,
      colW: [1.4, 1.4, 1.35],
      fontSize: 8, fontFace: 'Calibri',
      border: { color: C.border, width: 0.5 },
      fill: { color: C.white }
    });

    slide.addShape(pptx.ShapeType.roundRect, {
      x: 5.3, y: 3.75, w: 4.15, h: 1.2, rectRadius: 0.06,
      fill: { color: C.skyBg },
      line: { color: C.skyBd, width: 0.8 }
    });

    slide.addText([
      { text: 'Prinsip Fisika Batas 20 cm:\n', options: { bold: true, color: C.navy, fontSize: 8.8 } },
      { text: 'Ketika sensor membaca jarak ≤ 20 cm, air tidak lagi tertampung di palung sungai melainkan tumpah ke dataran pemukiman. Sisa waktu tiba ke rumah warga dihitung dari seberapa cepat air meluap dan menjalar melintasi jarak 100 cm maket.', options: { color: C.slate, fontSize: 8 } }
    ], {
      x: 5.45, y: 3.85, w: 3.85, h: 1.0,
      fontFace: 'Calibri', margin: 0
    });
  }

  // =========================================================================
  // SLIDE 7: PEMODELAN MATEMATIS ESTIMASI WAKTU MELUAP (ETTF)
  // =========================================================================
  {
    const slide = pptx.addSlide();
    applyStandardHeader(slide, 'Pemodelan Matematis: Laju Kenaikan Air & Waktu Meluap (ETTF)', 'Rumus estimasi waktu sebelum air mencapai bibir tanggul (Estimated Time to Flood)', 7);

    // Kiri: Penurunan Rumus
    addCard(slide, { x: 0.4, y: 1.05, w: 4.45, h: 4.05, title: 'Formulasi Matematis Waktu Meluap', titleColor: C.navy });

    const mathSteps = [
      {
        step: '1. Laju Kenaikan Muka Air (v_naik):',
        formula: 'v_naik = (d1 - d2) / (t2 - t1) = Δh / Δt   [cm/detik]',
        desc: 'Di mana d1 adalah jarak awal dan d2 jarak terkini. Nilai positif menunjukkan air bergerak naik mendekati sensor.'
      },
      {
        step: '2. Sisa Ruang Menuju Bibir Tanggul (Δd_luap):',
        formula: 'Δd_luap = d - 20 cm    (untuk d > 20 cm)',
        desc: 'Ambang batas bibir tanggul daratan ditetapkan tepat pada jarak 20 cm.'
      },
      {
        step: '3. Estimasi Waktu Meluap (ETTF):',
        formula: 't_luap = Δd_luap / v_naik = (d - 20) / v_naik   [detik]',
        desc: 'Jika d ≤ 20 cm, maka t_luap = 0 detik (Air sedang meluap ke daratan saat ini juga!).'
      }
    ];

    mathSteps.forEach((m, idx) => {
      const mY = 1.5 + (idx * 1.15);
      slide.addText(m.step, {
        x: 0.55, y: mY, w: 4.15, h: 0.22,
        fontSize: 9, bold: true, color: C.skyText, fontFace: 'Calibri'
      });
      slide.addShape(pptx.ShapeType.roundRect, {
        x: 0.55, y: mY + 0.24, w: 4.15, h: 0.35, rectRadius: 0.04,
        fill: { color: C.skyBg },
        line: { color: C.skyBd, width: 0.6 }
      });
      slide.addText(m.formula, {
        x: 0.65, y: mY + 0.28, w: 3.95, h: 0.26,
        fontSize: 9, bold: true, color: C.navy, fontFace: 'Courier New'
      });
      slide.addText(m.desc, {
        x: 0.55, y: mY + 0.63, w: 4.15, h: 0.45,
        fontSize: 7.8, color: C.slate, fontFace: 'Calibri', margin: 0
      });
    });

    // Kanan: Studi Kasus Realistis
    addCard(slide, { x: 5.15, y: 1.05, w: 4.45, h: 4.05, title: 'Simulasi Kasus Riil (Uji Skala Maket)', titleColor: C.emerald, bgColor: C.emBg, borderColor: C.emBd });

    slide.addText([
      { text: 'Contoh Skenario Uji Lab:\n', options: { bold: true, color: C.navy, fontSize: 9.5 } },
      { text: '• Jarak sensor ke air saat ini: ', options: { color: C.slate, fontSize: 8.5 } },
      { text: 'd = 24,0 cm (Status SIAGA)\n', options: { bold: true, color: C.amber, fontSize: 8.5 } },
      { text: '• Laju kenaikan air terukur: ', options: { color: C.slate, fontSize: 8.5 } },
      { text: 'v_naik = 0,5 cm/detik (+30 cm/menit)\n', options: { bold: true, color: C.navy, fontSize: 8.5 } },
      { text: '• Sisa jarak ke bibir tanggul (20 cm): ', options: { color: C.slate, fontSize: 8.5 } },
      { text: 'Δd = 24,0 - 20,0 = 4,0 cm\n\n', options: { bold: true, color: C.navy, fontSize: 8.5 } }
    ], {
      x: 5.3, y: 1.5, w: 4.15, h: 1.1,
      fontFace: 'Calibri', margin: 0
    });

    slide.addShape(pptx.ShapeType.roundRect, {
      x: 5.3, y: 2.65, w: 4.15, h: 1.1, rectRadius: 0.06,
      fill: { color: C.white },
      line: { color: C.emerald, width: 1.2 }
    });

    slide.addText([
      { text: 'Hasil Perhitungan Sistem:\n', options: { bold: true, color: C.emerald, fontSize: 9.5 } },
      { text: 't_luap = 4,0 cm / (0,5 cm/dtk) = ', options: { color: C.navy, fontSize: 10 } },
      { text: '8,0 Detik!\n', options: { bold: true, color: C.rose, fontSize: 12 } },
      { text: 'Operator & warga memiliki waktu 8 detik sebelum air meluap ke dataran desa pada skenario maket ini.', options: { color: C.slate, fontSize: 8.2 } }
    ], {
      x: 5.45, y: 2.75, w: 3.85, h: 0.9,
      fontFace: 'Calibri', margin: 0
    });

    slide.addText([
      { text: 'Sifat Perhitungan Real-Time & Adaptif:\n', options: { bold: true, color: C.navy, fontSize: 8.8 } },
      { text: 'Jika air naik semakin cepat (akselerasi debit hulu), nilai v_naik otomatis membesar sehingga estimasi t_luap semakin menyusut secara real-time di layar dashboard.', options: { color: C.slate, fontSize: 8 } }
    ], {
      x: 5.3, y: 3.9, w: 4.15, h: 1.0,
      fontFace: 'Calibri', margin: 0
    });
  }

  // =========================================================================
  // SLIDE 8: PEMODELAN MATEMATIS PENJALARAN LIMPASAN KE DESA
  // =========================================================================
  {
    const slide = pptx.addSlide();
    applyStandardHeader(slide, 'Pemodelan Matematis: Penjalaran Limpasan ke Pemukiman Desa', 'Menghitung kecepatan rambat banjir di daratan dan sisa waktu tiba di pemukiman warga (1 km = 100 cm maket)', 8);

    // Kiri: Logika Perhitungan Luapan Daratan
    addCard(slide, { x: 0.4, y: 1.05, w: 4.45, h: 4.05, title: 'Kecepatan Penjalaran Luapan Daratan (v_daratan)', titleColor: C.navy });

    slide.addText([
      { text: '1. Kondisi Meluap (Overland Flow Trigger):\n', options: { bold: true, color: C.rose, fontSize: 9 } },
      { text: 'Ketika jarak sensor d ≤ 20 cm, air meluap dari tanggul. Tinggi limpasan di atas bibir tanggul:\n', options: { color: C.slate, fontSize: 8.2 } },
      { text: 'H_limpas = max(0, 20 - d)   [cm]\n\n', options: { bold: true, color: C.navy, fontSize: 8.8 } },

      { text: '2. Kecepatan Rambat Daratan (v_daratan) Dinamis:\n', options: { bold: true, color: C.skyText, fontSize: 9 } },
      { text: 'Berdasarkan hukum Manning aliran permukaan bebas:\n', options: { color: C.slate, fontSize: 8.2 } },
      { text: 'v = (1 / n) · R^(2/3) · S^(1/2)\n', options: { bold: true, color: C.navy, fontSize: 8.8 } },
      { text: 'Kecepatan penjalaran dipengaruhi langsung oleh ketinggian limpasan H_limpas dan laju kenaikan air. Pada maket laboratorium, v_daratan berkisar antara 1,0 hingga 5,0 cm/detik.\n\n', options: { color: C.slate, fontSize: 8.2 } },

      { text: '3. Estimasi Sisa Waktu Tiba di Pemukiman Warga (t_desa):\n', options: { bold: true, color: C.violet, fontSize: 9 } },
      { text: 't_desa = (D_desa - Jarak_tempuh) / v_daratan\n', options: { bold: true, color: C.navy, fontSize: 8.8 } },
      { text: 'Di mana D_desa = 100 cm (mewakili 1 km di dunia nyata). Nilai t_desa diperbarui real-time setiap detik!', options: { color: C.slate, fontSize: 8.2 } }
    ], {
      x: 0.55, y: 1.5, w: 4.15, h: 3.45,
      fontFace: 'Calibri', margin: 0
    });

    // Kanan: Diagram Alir Simulasi & Lead Time
    addCard(slide, { x: 5.15, y: 1.05, w: 4.45, h: 4.05, title: 'Simulasi Waktu Evakuasi Warga Desa (Lead Time)', titleColor: C.skyText, bgColor: C.skyBg, borderColor: C.skyBd });

    const timelineSteps = [
      { t: 'Detik 0 (d = 20 cm)', lbl: 'Air Sejajar Tanggul Sungai', desc: 'Air mulai meluap dari bibir sungai ke tanah daratan desa.', col: C.amber },
      { t: 'Detik 10 (Jarak = 20 cm)', lbl: 'Limpasan Merambat ke Sawah/Kebun', desc: 'Kecepatan penjalaran terukur v = 2,0 cm/s.', col: C.skyText },
      { t: 'Detik 30 (Jarak = 60 cm)', lbl: 'Peringatan Darurat Sirene Aktif', desc: 'Sisa jarak ke desa = 40 cm. Sisa waktu t_desa = 20 detik.', col: C.rose },
      { t: 'Detik 50 (Jarak = 100 cm)', lbl: 'Banjir Tiba di Pemukiman Warga', desc: 'Air mencapai rumah warga (100 cm maket = 1 km nyata).', col: C.navy }
    ];

    timelineSteps.forEach((tl, idx) => {
      const tlY = 1.5 + (idx * 0.85);
      slide.addShape(pptx.ShapeType.ellipse, {
        x: 5.35, y: tlY + 0.05, w: 0.2, h: 0.2,
        fill: { color: tl.col },
        line: { type: 'none' }
      });
      if (idx < 3) {
        slide.addShape(pptx.ShapeType.line, {
          x: 5.45, y: tlY + 0.25, w: 0, h: 0.65,
          line: { color: C.border, width: 1.5 }
        });
      }
      slide.addText(tl.t + '  —  ' + tl.lbl, {
        x: 5.65, y: tlY, w: 3.75, h: 0.25,
        fontSize: 8.8, bold: true, color: tl.col, fontFace: 'Calibri'
      });
      slide.addText(tl.desc, {
        x: 5.65, y: tlY + 0.25, w: 3.75, h: 0.5,
        fontSize: 7.8, color: C.slate, fontFace: 'Calibri', margin: 0
      });
    });

    slide.addShape(pptx.ShapeType.roundRect, {
      x: 5.3, y: 4.4, w: 4.15, h: 0.6, rectRadius: 0.05,
      fill: { color: C.white },
      line: { color: C.skyBd, width: 0.8 }
    });
    slide.addText('Manfaat Lead Time: Warga desa memiliki jendela waktu penyelamatan barang berharga, evakuasi lansia/anak, dan penutupan pintu air.', {
      x: 5.4, y: 4.45, w: 3.95, h: 0.5,
      fontSize: 8, bold: true, color: C.navy, fontFace: 'Calibri'
    });
  }

  // =========================================================================
  // SLIDE 9: PEMODELAN PERAMBATAN GELOMBANG SUNGAI ANTAR-DESA
  // =========================================================================
  {
    const slide = pptx.addSlide();
    applyStandardHeader(slide, 'Pemodelan Matematis: Perambatan Aliran Sungai Antar-Desa', 'Waktu alir gelombang banjir antar pos pantau (Pos Desa A → Pos Desa B → Pos Desa C)', 9);

    // Kiri: Penjelasan Aliran Sungai Berantai
    addCard(slide, { x: 0.4, y: 1.05, w: 4.45, h: 4.05, title: 'Waktu Alir Antar Pos Desa (Cascade Early Warning)', titleColor: C.navy });

    slide.addText([
      { text: 'Konsep Pemantauan Spasio-Temporal Berantai:\n', options: { bold: true, color: C.navy, fontSize: 9.5 } },
      { text: 'Tiga stasiun pemantau ditempatkan berurutan di sepanjang aliran sungai satu kecamatan dengan jarak riil antar sensor ± 5 km (skala maket 40–50 cm):\n\n', options: { color: C.slate, fontSize: 8.5 } },

      { text: '1. Waktu Alir Pos Desa A (Hulu) ke Pos Desa B:\n', options: { bold: true, color: C.skyText, fontSize: 9 } },
      { text: 't_AB = L_AB / v_sungai   [detik / menit]\n', options: { bold: true, color: C.navy, fontSize: 8.8 } },
      { text: 'Di mana L_AB adalah jarak antar stasiun dan v_sungai adalah kecepatan aliran rata-rata saluran.\n\n', options: { color: C.slate, fontSize: 8.2 } },

      { text: '2. Waktu Alir Pos Desa B ke Pos Desa C (Hilir):\n', options: { bold: true, color: C.teal, fontSize: 9 } },
      { text: 't_BC = L_BC / v_sungai   [detik / menit]\n\n', options: { bold: true, color: C.navy, fontSize: 8.8 } },

      { text: '3. Total Waktu Perjalanan Banjir Hulu ke Hilir:\n', options: { bold: true, color: C.violet, fontSize: 9 } },
      { text: 't_total = t_AB + t_BC\n', options: { bold: true, color: C.navy, fontSize: 8.8 } },
      { text: 'Peringatan dini yang dipicu di Desa A memberi peringatan berantai otomatis kepada Pos Desa B dan Pos Desa C sebelum gelombang banjir tiba.', options: { color: C.slate, fontSize: 8.2 } }
    ], {
      x: 0.55, y: 1.5, w: 4.15, h: 3.45,
      fontFace: 'Calibri', margin: 0
    });

    // Kanan: 3 Kartu Pos Desa & Status
    addCard(slide, { x: 5.15, y: 1.05, w: 4.45, h: 4.05, title: 'Profil Tiga Pos Pantau Sungai Desa', titleColor: C.skyText });

    const posDesa = [
      {
        pos: 'POS DESA A (Sensor 1 - Hulu)',
        role: 'Stasiun Deteksi Awal Hulu Sungai',
        loc: 'Jarak ke Pemukiman Desa A: 1 km (100 cm maket)',
        act: 'Mendeteksi kenaikan volume air pertama kali akibat hujan di pegunungan hulu. Menghitung ETTF dan laju kenaikan air.',
        color: C.skyText, bg: C.skyBg, bd: C.skyBd
      },
      {
        pos: 'POS DESA B (Sensor 2 - Tengah)',
        role: 'Stasiun Pemantau Pelimpah / Bendung',
        loc: 'Jarak dari Pos A: 5 km (40–50 cm maket)',
        act: 'Mengukur celeritas gelombang nyata (v_obs = L_AB / Δt) dan mendeteksi apakah terjadi pelimpasan sekunder.',
        color: C.teal, bg: C.tealBg, bd: C.tealBd
      },
      {
        pos: 'POS DESA C (Sensor 3 - Hilir)',
        role: 'Stasiun Muara & Pemukiman Hilir',
        loc: 'Jarak dari Pos B: 5 km (40–50 cm maket)',
        act: 'Zona paling rentan banjir genangan akibat akumulasi debit A dan B. Menerima peringatan dini terjauh (lead time maksimal).',
        color: C.amber, bg: C.amberBg, bd: C.amberBd
      }
    ];

    posDesa.forEach((pd, idx) => {
      const pY = 1.5 + (idx * 1.15);
      slide.addShape(pptx.ShapeType.roundRect, {
        x: 5.3, y: pY, w: 4.15, h: 1.05, rectRadius: 0.06,
        fill: { color: pd.bg },
        line: { color: pd.bd, width: 1 }
      });
      slide.addText(pd.pos, {
        x: 5.45, y: pY + 0.08, w: 3.85, h: 0.22,
        fontSize: 9, bold: true, color: pd.color, fontFace: 'Calibri'
      });
      slide.addText(pd.loc, {
        x: 5.45, y: pY + 0.3, w: 3.85, h: 0.2,
        fontSize: 7.8, bold: true, color: C.navy, fontFace: 'Calibri'
      });
      slide.addText(pd.act, {
        x: 5.45, y: pY + 0.5, w: 3.85, h: 0.5,
        fontSize: 7.8, color: C.slate, fontFace: 'Calibri', margin: 0
      });
    });
  }

  // =========================================================================
  // SLIDE 10: KECERDASAN BUATAN DEEP LEARNING LSTM IN-PROCESS
  // =========================================================================
  {
    const slide = pptx.addSlide();
    applyStandardHeader(slide, 'Kecerdasan Buatan: Deep Learning LSTM In-Process', 'Model peramalan elevasi air 30 langkah ke depan disematkan langsung di biner Go (0,177 ms)', 10);

    // Kiri: Gambar Kurva Evaluasi LSTM
    if (fs.existsSync(lstmEval)) {
      slide.addImage({
        path: lstmEval,
        x: 0.4, y: 1.05, w: 4.6, h: 2.1,
        sizing: { type: 'contain', w: 4.6, h: 2.1 }
      });
    }

    // Tabel Akurasi Multi-Horizon
    addCard(slide, { x: 0.4, y: 3.25, w: 4.6, h: 1.85, title: 'Evaluasi Performa Model LSTM (591 Data Uji)', titleColor: C.violet, borderColor: C.vioBd });

    const lstmRows = [
      [{ text: 'Horizon Prediksi', options: { bold: true, fill: { color: C.violet }, color: C.white } },
       { text: 'RMSE', options: { bold: true, fill: { color: C.violet }, color: C.white } },
       { text: 'MAE', options: { bold: true, fill: { color: C.violet }, color: C.white } },
       { text: 'R² Score', options: { bold: true, fill: { color: C.violet }, color: C.white } }],
      [{ text: 'Dekat (Step +8)' }, { text: '2,13 cm' }, { text: '1,52 cm' }, { text: '0,9895' }],
      [{ text: 'Menengah (Step +15)' }, { text: '3,75 cm' }, { text: '2,66 cm' }, { text: '0,9668' }],
      [{ text: 'Jauh (Step +30)' }, { text: '7,62 cm' }, { text: '5,23 cm' }, { text: '0,8622' }],
      [{ text: 'Rerata 30 Step', options: { bold: true } }, { text: '4,45 cm', options: { bold: true } }, { text: '2,73 cm', options: { bold: true } }, { text: '0,9537', options: { bold: true, color: C.emerald } }]
    ];

    slide.addTable(lstmRows, {
      x: 0.55, y: 3.65, w: 4.3, h: 1.35,
      colW: [1.6, 0.9, 0.9, 0.9],
      fontSize: 7.8, fontFace: 'Calibri',
      border: { color: C.vioBd, width: 0.5 },
      fill: { color: C.white }
    });

    // Kanan: Gambar Loss & Keunggulan In-Process
    if (fs.existsSync(lstmLoss)) {
      slide.addImage({
        path: lstmLoss,
        x: 5.2, y: 1.05, w: 4.4, h: 1.85,
        sizing: { type: 'contain', w: 4.4, h: 1.85 }
      });
    }

    addCard(slide, { x: 5.2, y: 3.0, w: 4.4, h: 2.1, title: 'Keunggulan Arsitektur LSTM In-Process (//go:embed)', titleColor: C.skyText, bgColor: C.skyBg, borderColor: C.skyBd });

    const aiFeatures = [
      { t: 'Sub-Milidetik (0,177 ms/op):', d: 'Inferensi matriks dijalankan langsung di memori CPU biner Go tanpa overhead REST HTTP ke runtime eksternal.' },
      { t: 'Zero-Python Dependency:', d: 'Bobot JSON model embedded di dalam biner. Tidak memerlukan instalasi PyTorch, TensorFlow, maupun Docker saat demo.' },
      { t: 'Pita Ketidakpastian 95% CI:', d: 'Menghasilkan confidence interval 95% (cakupan empiris 94,67%) untuk meminimalkan false alarm bagi petugas BPBD.' }
    ];

    aiFeatures.forEach((af, idx) => {
      const aY = 3.45 + (idx * 0.52);
      slide.addText([
        { text: `• ${af.t} `, options: { bold: true, color: C.navy } },
        { text: af.d, options: { color: C.slate } }
      ], {
        x: 5.35, y: aY, w: 4.1, h: 0.48,
        fontSize: 8, fontFace: 'Calibri', margin: 0
      });
    });
  }

  // =========================================================================
  // SLIDE 11: ANTARMUKA WEB DASHBOARD & DIGITAL TWIN 3D
  // =========================================================================
  {
    const slide = pptx.addSlide();
    applyStandardHeader(slide, 'Antarmuka Dashboard Modern & Digital Twin 3D', 'Visualisasi kembar digital 3-ruang akuarium independen, panel runout luapan, dan Sitrep BNPB', 11);

    // Kiri: Gambar Screenshot Nyata UI Kembar Digital 3D
    if (fs.existsSync(twinUi)) {
      slide.addImage({
        path: twinUi,
        x: 0.4, y: 1.05, w: 4.8, h: 4.05,
        sizing: { type: 'contain', w: 4.8, h: 4.05 }
      });
    }

    // Kanan: Fitur-Fitur Utama Dashboard
    addCard(slide, { x: 5.35, y: 1.05, w: 4.25, h: 4.05, title: 'Fitur Utama Web Dashboard (Next.js 14)', titleColor: C.skyText });

    const uiFeatures = [
      {
        t: '1. Kembar Digital 3D (Three.js / React Three Fiber):',
        d: 'Akuarium 3-ruang dengan sekat akrilik transparan, dasar kerikil realistis, efek kilau kaustik, dan gelombang dinamis. Ketinggian air Pos Desa A, B, dan C bergerak independen sesuai pembacaan sensor.',
        col: C.skyText
      },
      {
        t: '2. Panel Propagasi Spasial Luapan Daratan:',
        d: 'Menampilkan status realtime ("Desa A Meluap! Menjalar ke Pemukiman"), kecepatan rambat cm/detik, jarak tempuh luapan, dan countdown sisa waktu tiba di rumah warga.',
        col: C.rose
      },
      {
        t: '3. Kurva Hidrograf & Proyeksi AI LSTM:',
        d: 'Grafik real-time Recharts menampilkan riwayat ketinggian air 3 pos serta kurva proyeksi LSTM 30 langkah ke depan lengkap dengan pita kepercayaan 95% CI.',
        col: C.violet
      },
      {
        t: '4. Sitrep BNPB & Broadcast WhatsApp 1-Klik:',
        d: 'Menghasilkan draf laporan situasi darurat sesuai standar BNPB secara otomatis dan tombol 1-klik untuk menyalin format WhatsApp broadcast warga.',
        col: C.emerald
      }
    ];

    uiFeatures.forEach((uf, idx) => {
      const uY = 1.48 + (idx * 0.88);
      slide.addText(uf.t, {
        x: 5.5, y: uY, w: 3.95, h: 0.22,
        fontSize: 8.5, bold: true, color: uf.col, fontFace: 'Calibri'
      });
      slide.addText(uf.d, {
        x: 5.5, y: uY + 0.24, w: 3.95, h: 0.58,
        fontSize: 7.8, color: C.slate, fontFace: 'Calibri', margin: 0
      });
    });
  }

  // =========================================================================
  // SLIDE 12: PENGUJIAN & VALIDASI SISTEM
  // =========================================================================
  {
    const slide = pptx.addSlide();
    applyStandardHeader(slide, 'Hasil Pengujian & Validasi Sistem End-to-End', 'Verifikasi akurasi sensor hardware, keandalan jaringan MQTT, dan pengujian unit backend', 12);

    // Kiri: Tabel Uji Komponen Lengkap
    addCard(slide, { x: 0.4, y: 1.05, w: 5.4, h: 4.05, title: 'Rekapitulasi Hasil Pengujian Sistem', titleColor: C.navy });

    const testRows = [
      [{ text: 'Komponen Pengujian', options: { bold: true, fill: { color: C.navy }, color: C.white } },
       { text: 'Metode Pengujian', options: { bold: true, fill: { color: C.navy }, color: C.white } },
       { text: 'Hasil Terukur', options: { bold: true, fill: { color: C.navy }, color: C.white } }],
      [{ text: 'Akurasi HC-SR04' }, { text: 'Uji jarak bertingkat vs mistar ukur lab' }, { text: 'Galat rerata ±0,42 cm' }],
      [{ text: 'Keandalan TDMA' }, { text: 'Pengujian 3 sensor simultan 2 jam' }, { text: '0% crosstalk, echo recovery OK' }],
      [{ text: 'Telemetri MQTT' }, { text: 'Transmisi ke EMQX (broker.emqx.io)' }, { text: 'Latensi rerata 180–280 ms' }],
      [{ text: 'Unit Test Backend' }, { text: 'go test ./internal/... (17 unit test)' }, { text: '17 / 17 PASS (100%)' }],
      [{ text: 'Benchmark AI Go' }, { text: 'go test -bench=BenchmarkLSTM' }, { text: '0,177 ms / inferensi' }],
      [{ text: 'Build Frontend' }, { text: 'npm run build (Next.js 14 strict)' }, { text: 'Status OK (Zero TypeScript Error)' }]
    ];

    slide.addTable(testRows, {
      x: 0.55, y: 1.5, w: 5.1, h: 2.3,
      colW: [1.6, 2.0, 1.5],
      fontSize: 8, fontFace: 'Calibri',
      border: { color: C.border, width: 0.5 },
      fill: { color: C.white }
    });

    slide.addText([
      { text: 'Kesimpulan Pengujian Validasi:\n', options: { bold: true, color: C.emerald, fontSize: 9 } },
      { text: 'Seluruh subsistem (Sensor Fisik ESP32, Broker MQTT EMQX, Server Backend, Mesin AI LSTM, dan Visualisasi 3D) terbukti berkomunikasi secara harmonis dengan integritas data 100% tanpa adanya coupling atau interferensi antar-sensor.', options: { color: C.slate, fontSize: 8.2 } }
    ], {
      x: 0.55, y: 3.9, w: 5.1, h: 1.05,
      fontFace: 'Calibri', margin: 0
    });

    // Kanan: 3 Kotak Agenda Demo Langsung
    addCard(slide, { x: 6.0, y: 1.05, w: 3.6, h: 4.05, title: 'Agenda Demonstrasi Langsung', titleColor: C.skyText, bgColor: C.skyBg, borderColor: C.skyBd });

    const demoSteps = [
      {
        num: 'Demo 1',
        title: 'Pengujian Sensor Riil vs Mistar',
        desc: 'Mendemonstrasikan perubahan air pada maket akrilik dan memverifikasi jarak pada LCD 16x2 serta dashboard.'
      },
      {
        num: 'Demo 2',
        title: 'Verifikasi Alarm & Batas 20 cm',
        desc: 'Menaikkan air melewati batas 20 cm untuk membuktikan pemicuan alarm bahaya, buzzer 1 kHz, dan lampu strobo merah.'
      },
      {
        num: 'Demo 3',
        title: 'Kembar Digital 3D & Estimasi Tiba',
        desc: 'Melihat pergerakan air independen di ruang A, B, dan C pada dashboard serta countdown waktu tiba limpasan ke pemukiman warga.'
      }
    ];

    demoSteps.forEach((ds, idx) => {
      const dY = 1.55 + (idx * 1.1);
      slide.addShape(pptx.ShapeType.roundRect, {
        x: 6.15, y: dY, w: 3.3, h: 0.98, rectRadius: 0.06,
        fill: { color: C.white },
        line: { color: C.skyBd, width: 0.8 }
      });
      slide.addText(ds.num + ' : ' + ds.title, {
        x: 6.25, y: dY + 0.08, w: 3.1, h: 0.25,
        fontSize: 8.8, bold: true, color: C.skyText, fontFace: 'Calibri'
      });
      slide.addText(ds.desc, {
        x: 6.25, y: dY + 0.35, w: 3.1, h: 0.55,
        fontSize: 7.8, color: C.slate, fontFace: 'Calibri', margin: 0
      });
    });
  }

  // =========================================================================
  // SLIDE 13: KESIMPULAN & PENGEMBANGAN MASA DEPAN
  // =========================================================================
  {
    const slide = pptx.addSlide();
    applyStandardHeader(slide, 'Kesimpulan & Rencana Pengembangan Masa Depan', 'Tiga keunggulan utama sistem dan arah penelitian lanjutan untuk implementasi lapangan', 13);

    // Kiri: 3 Keunggulan Utama
    addCard(slide, { x: 0.4, y: 1.05, w: 4.45, h: 4.05, title: 'Tiga Keunggulan Utama Proyek', titleColor: C.navy });

    const keyPoints = [
      {
        t: '1. Ekonomis Namun Bebas Crosstalk (BOM ±Rp 254 rb):',
        d: 'Memanfaatkan satu ESP32 untuk memantau 3 titik sekaligus dengan penjadwalan TDMA akustik, menghemat biaya hardware hingga 60% dibanding sistem multi-mikrokontroler.'
      },
      {
        t: '2. Pemodelan Lengkap (Fisika + AI LSTM):',
        d: 'Menggabungkan prediksi tren elevasi LSTM (R²=0,9537) dengan hukum Manning dan penskalaan daratan (1 km = 100 cm maket) untuk menghitung estimasi waktu tiba banjir secara ilmiah.'
      },
      {
        t: '3. Keluaran Bernilai Taktis Kebencanaan:',
        d: 'Menghilangkan kebingungan operator dengan menyajikan countdown waktu tiba luapan di desa, visualisasi 3D realistis, dan laporan darurat BNPB siap kirim dalam 1 klik.'
      }
    ];

    keyPoints.forEach((kp, idx) => {
      const kY = 1.5 + (idx * 1.15);
      slide.addText(kp.t, {
        x: 0.55, y: kY, w: 4.15, h: 0.25,
        fontSize: 9, bold: true, color: C.skyText, fontFace: 'Calibri'
      });
      slide.addText(kp.d, {
        x: 0.55, y: kY + 0.28, w: 4.15, h: 0.78,
        fontSize: 8.2, color: C.slate, fontFace: 'Calibri', margin: 0
      });
    });

    // Kanan: Rencana Pengembangan Lapangan
    addCard(slide, { x: 5.15, y: 1.05, w: 4.45, h: 4.05, title: 'Rencana Pengembangan Lapangan (Future Work)', titleColor: C.emerald, bgColor: C.emBg, borderColor: C.emBd });

    const futureWorks = [
      {
        t: 'Integrasi Sensor Curah Hujan (Tipping Bucket):',
        d: 'Menambahkan sensor presipitasi di pos hulu untuk mengantisipasi banjir kiriman bahkan sebelum muka air sungai mulai bergerak naik.',
        icon: '🌧️'
      },
      {
        t: 'Komunikasi Jarak Jauh LoRaWAN:',
        d: 'Menggantikan Wi-Fi dengan modul LoRa 915 MHz untuk transmisi telemetri di wilayah DAS pelosok tanpa cakupan sinyal seluler.',
        icon: '📡'
      },
      {
        t: 'Stasiun Lapangan IP65 & Tenaga Surya:',
        d: 'Mengemas sistem dalam boks tahan cuaca IP65 dengan sensor industri JSN-SR04T waterproof dan solar panel independen baterai 18650.',
        icon: '⚡'
      }
    ];

    futureWorks.forEach((fw, idx) => {
      const fY = 1.5 + (idx * 1.15);
      slide.addText(fw.icon + '  ' + fw.t, {
        x: 5.3, y: fY, w: 4.15, h: 0.25,
        fontSize: 9, bold: true, color: C.emerald, fontFace: 'Calibri'
      });
      slide.addText(fw.d, {
        x: 5.3, y: fY + 0.28, w: 4.15, h: 0.78,
        fontSize: 8.2, color: C.slate, fontFace: 'Calibri', margin: 0
      });
    });
  }

  // =========================================================================
  // SLIDE 14: PENUTUP & TANYA JAWAB
  // =========================================================================
  {
    const slide = pptx.addSlide();
    slide.background = { color: C.navy };

    // Logo Unesa
    if (fs.existsSync(logoUnesa)) {
      slide.addImage({
        path: logoUnesa,
        x: 4.4, y: 0.5, w: 1.2, h: 1.2
      });
    }

    slide.addText('TERIMA KASIH', {
      x: 0.5, y: 1.85, w: 9.0, h: 0.6,
      fontSize: 28, bold: true, color: C.white, align: 'center', fontFace: 'Calibri'
    });

    slide.addText('Smart Flood Early Warning System — Kelompok 3 TI 2024I UNESA', {
      x: 0.5, y: 2.45, w: 9.0, h: 0.35,
      fontSize: 13, bold: true, color: '7dd3fc', align: 'center', fontFace: 'Calibri'
    });

    slide.addText('Mohon bimbingan, arahan, dan masukan dari Bapak Dosen Pengampu serta rekan-rekan sekalian.', {
      x: 0.5, y: 2.85, w: 9.0, h: 0.3,
      fontSize: 10.5, color: 'cbd5e1', align: 'center', fontFace: 'Calibri'
    });

    // Box Petunjuk Live Demo
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 1.5, y: 3.35, w: 7.0, h: 1.55, rectRadius: 0.08,
      fill: { color: '1e293b' },
      line: { color: '38bdf8', width: 1 }
    });

    slide.addText('PANDUAN MENJALANKAN DEMONSTRASI LANGSUNG (LIVE DEMO)', {
      x: 1.7, y: 3.48, w: 6.6, h: 0.25,
      fontSize: 10, bold: true, color: '38bdf8', align: 'center', fontFace: 'Calibri'
    });

    const demoCommands = [
      '1. Hubungkan ESP32 ke port USB & Wi-Fi hotspot',
      '2. Jalankan Server Backend : npm run backend   (Port 8080 & MQTT broker.emqx.io:1883)',
      '3. Buka Dashboard Web    : http://localhost:3000   (Kembar Digital 3D & Real-time Stream)',
      '4. Uji simulasi kenaikan air pada wadah Pos Desa A, B, atau C'
    ];

    slide.addText(demoCommands.join('\n'), {
      x: 1.8, y: 3.8, w: 6.4, h: 0.95,
      fontSize: 9, color: C.white, fontFace: 'Courier New', lineSpacingMultiple: 1.2
    });

    slide.addText('S1 Teknik Informatika · Fakultas Teknik · Universitas Negeri Surabaya · 2026', {
      x: 0.5, y: 5.15, w: 9.0, h: 0.25,
      fontSize: 8.5, color: '94a3b8', align: 'center', fontFace: 'Calibri'
    });
  }

  // Simpan File PPTX
  const outputPath = path.resolve(__dirname, '../Presentasi_Smart_Flood_Typst/SmartFlood_AI_Presentasi_Kelompok3.pptx');
  const rootCopyPath = path.resolve(__dirname, '../SmartFlood_AI_Presentasi_Kelompok3.pptx');

  await pptx.writeFile({ fileName: outputPath });
  console.log(`[SUKSES] File presentasi berhasil disimpan di: ${outputPath}`);

  // Buat juga copy di root project agar mudah diakses
  fs.copyFileSync(outputPath, rootCopyPath);
  console.log(`[SUKSES] Copy presentasi disimpan di root project: ${rootCopyPath}`);
}

generatePresentation().catch(err => {
  console.error('[ERROR] Gagal membuat presentasi PPTX:', err);
  process.exit(1);
});

// ─────────────────────────────────────────────────────────────────────────────
// scripts/mock-backend.js — Standalone IoT Backend Server (Zero-Dependency Node.js)
// Runs on port 8080 to power the Smart Flood Next.js Dashboard
// Supports: REST API, Live SSE Streaming, Realistic Wave Simulation, & ESP32 HTTP POST
// ─────────────────────────────────────────────────────────────────────────────

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 8080;
const CONFIG_FILE = path.join(__dirname, 'tank-config.json');

// Default Tank Configuration matching the user's maket setup
let tankConfig = {
  lengthCm: 35,
  widthCm: 25,
  depthCm: 30,
  sensorHeightCm: 30,
  sensorHeightS2Cm: 30,
  sensorHeightS3Cm: 30,
  distanceS1ToS2Cm: 20,
  distanceS2ToS3Cm: 30,
  spillwayCrestPercent: 50.0, // Bibir tanggul di 15 cm = 15 cm dari sensor
  floodplainWidthCm: 25,
  channelSlope: 0.008,
  manningN: 0.025,
  warnThresholdPercent: 33.3, // Jarak air 20 cm = Siaga
  dangerThresholdPercent: 50.0, // Jarak air 15 cm = Bahaya (Sejajar daratan)
  staleTimeoutSeconds: 30,
};

// Try loading persisted config
try {
  if (fs.existsSync(CONFIG_FILE)) {
    tankConfig = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf-8'));
  }
} catch (e) {
  console.error('[Config] Failed to load config file, using defaults');
}

let appMode = 'live';
let mqttStatus = 'disconnected';
let realDataReceived = false;
let sseClients = new Set();
let history = [];
let simStep = 0;

// Current reading state — null initially until real ESP32 transmits data or user enables demo mode
let currentReading = null;

function computeWaterLevel(distCm, sensorHeight, depth) {
  const wl = sensorHeight - distCm;
  return Math.max(0, Math.min(depth, wl));
}

function determineStatus(distCm, cfg) {
  if (distCm <= 0) return 'UNKNOWN';
  if (distCm <= 20.0) return 'DANGER';  // <= 20 cm = BAHAYA (Air sejajar daratan desa, mulai meluap)
  if (distCm <= 25.0) return 'WARNING'; // 20.1 - 25 cm = SIAGA
  return 'SAFE';                        // > 25 cm = AMAN
}

function updateSimulation() {
  if (appMode !== 'demo') return;
  simStep += 1;

  // Generate a realistic oscillating water level between 14cm and 29cm distance
  // (covering SAFE > 25cm, WARNING 21-25cm, and DANGER <= 20cm)
  const angle = simStep * 0.12;
  const targetDist = 22.0 + 7.0 * Math.sin(angle);
  const clampedDist = parseFloat(Math.max(14.0, Math.min(29.0, targetDist)).toFixed(1));

  const wl1 = parseFloat(computeWaterLevel(clampedDist, tankConfig.sensorHeightCm, tankConfig.depthCm).toFixed(1));
  const fill = parseFloat(((wl1 / tankConfig.depthCm) * 100).toFixed(1));
  const vol = parseFloat(((tankConfig.lengthCm * tankConfig.widthCm * wl1) / 1000).toFixed(2));
  const cap = parseFloat(((tankConfig.lengthCm * tankConfig.widthCm * tankConfig.depthCm) / 1000).toFixed(2));
  const status = determineStatus(clampedDist, tankConfig);
  const isSpill = status === 'DANGER';

  const wl2 = isSpill ? parseFloat((wl1 * 0.45).toFixed(1)) : 0.0;
  const wl3 = isSpill ? parseFloat((wl2 * 0.35).toFixed(1)) : 0.0;
  const dist2 = parseFloat((tankConfig.sensorHeightS2Cm - wl2).toFixed(1));
  const dist3 = parseFloat((tankConfig.sensorHeightS3Cm - wl3).toFixed(1));

  currentReading = {
    id: Date.now(),
    deviceId: 'smartflood-esp32-01',
    activeSensor: 1,
    distanceCm: clampedDist,
    distanceS1Cm: clampedDist,
    distanceS2Cm: dist2,
    distanceS3Cm: dist3,
    waterLevelCm: wl1,
    waterLevelS1Cm: wl1,
    waterLevelS2Cm: wl2,
    waterLevelS3Cm: wl3,
    fillPercentage: fill,
    volumeLiters: vol,
    capacityLiters: cap,
    deviceStatus: status,
    calculatedStatus: status,
    sensorValid: true,
    sensorValidS1: true,
    sensorValidS2: true,
    sensorValidS3: true,
    spilloverActive: isSpill,
    isStale: false,
    uptimeSeconds: simStep * 2,
    timestamp: new Date().toISOString(),
    receivedAt: new Date().toISOString(),
  };

  history.unshift(currentReading);
  if (history.length > 50) history.pop();

  broadcastSSE({
    type: 'reading',
    data: currentReading,
    timestamp: currentReading.timestamp,
  });
}

function broadcastSSE(event) {
  const payload = `data: ${JSON.stringify(event)}\n\n`;
  for (const client of sseClients) {
    try {
      client.write(payload);
    } catch (e) {
      sseClients.delete(client);
    }
  }
}

function broadcastStatus() {
  broadcastSSE({
    type: 'status',
    data: {
      backendStatus: 'online',
      mqttStatus: mqttStatus,
      lastReading: currentReading,
      lastMessageAt: currentReading ? currentReading.receivedAt : null,
      mode: appMode,
    },
    timestamp: new Date().toISOString(),
  });
}

function handleIncomingReading(payload) {
  // Ambil jarak sensor masing-masing secara independen
  // Utamakan distanceS1Cm / sensor1Cm terlebih dahulu, jangan gunakan distanceCm (karena distanceCm adalah minDistance/terdekat)
  const dist1 = parseFloat(payload.distanceS1Cm ?? payload.sensor1Cm ?? (payload.activeSensor === 1 ? payload.distanceCm : 30.0) ?? 28.0);
  const dist2 = parseFloat(payload.distanceS2Cm ?? payload.sensor2Cm ?? (payload.activeSensor === 2 ? payload.distanceCm : 30.0) ?? 28.0);
  const dist3 = parseFloat(payload.distanceS3Cm ?? payload.sensor3Cm ?? (payload.activeSensor === 3 ? payload.distanceCm : 30.0) ?? 28.0);

  const minDistance = Math.min(dist1, dist2, dist3);
  const activeSensor = payload.activeSensor || (minDistance === dist1 ? 1 : minDistance === dist2 ? 2 : 3);
  const status = determineStatus(minDistance, tankConfig);

  const wl1 = computeWaterLevel(dist1, tankConfig.sensorHeightCm, tankConfig.depthCm);
  const wl2 = computeWaterLevel(dist2, tankConfig.sensorHeightS2Cm || tankConfig.sensorHeightCm, tankConfig.depthCm);
  const wl3 = computeWaterLevel(dist3, tankConfig.sensorHeightS3Cm || tankConfig.sensorHeightCm, tankConfig.depthCm);

  realDataReceived = true;
  appMode = 'live';
  mqttStatus = 'connected';

  currentReading = {
    id: Date.now(),
    deviceId: payload.deviceId || 'smartflood-esp32-01',
    activeSensor: activeSensor,
    distanceCm: minDistance,
    distanceS1Cm: dist1,
    distanceS2Cm: dist2,
    distanceS3Cm: dist3,
    waterLevelCm: wl1,
    waterLevelS1Cm: wl1,
    waterLevelS2Cm: wl2,
    waterLevelS3Cm: wl3,
    fillPercentage: parseFloat(((wl1 / tankConfig.depthCm) * 100).toFixed(1)),
    volumeLiters: parseFloat(((tankConfig.lengthCm * tankConfig.widthCm * wl1) / 1000).toFixed(2)),
    capacityLiters: parseFloat(((tankConfig.lengthCm * tankConfig.widthCm * tankConfig.depthCm) / 1000).toFixed(2)),
    deviceStatus: payload.status || status,
    calculatedStatus: status,
    sensorValid: payload.sensorValid !== false,
    sensorValidS1: true,
    sensorValidS2: true,
    sensorValidS3: true,
    spilloverActive: status === 'DANGER',
    isStale: false,
    uptimeSeconds: payload.uptimeSeconds || 0,
    timestamp: payload.timestamp || new Date().toISOString(),
    receivedAt: new Date().toISOString(),
  };

  history.unshift(currentReading);
  if (history.length > 50) history.pop();

  broadcastSSE({
    type: 'reading',
    data: currentReading,
    timestamp: currentReading.timestamp,
  });
}

// ── Integrasi MQTT Broker EMQX Asli ──────────────────────────────────────────
let mqttClient = null;
try {
  const mqtt = require('mqtt');
  const MQTT_BROKER = 'mqtt://broker.emqx.io:1883';
  const MQTT_TOPIC_DATA = 'ti2024i/kelompok3/smartflood/data';
  const MQTT_TOPIC_CONFIG = 'ti2024i/kelompok3/smartflood/config';

  console.log(`[MQTT] Menghubungkan ke broker EMQX: ${MQTT_BROKER}...`);
  mqttClient = mqtt.connect(MQTT_BROKER, {
    clientId: `smartflood-server-${Math.random().toString(16).substring(2, 8)}`,
    clean: true,
    connectTimeout: 5000,
    reconnectPeriod: 3000,
  });

  mqttClient.on('connect', () => {
    console.log(`[MQTT] Berhasil terhubung ke Broker EMQX (${MQTT_BROKER})!`);
    mqttStatus = 'connected';
    broadcastStatus();

    mqttClient.subscribe(MQTT_TOPIC_DATA, (err) => {
      if (!err) {
        console.log(`[MQTT] Berhasil subscribe ke topic data: ${MQTT_TOPIC_DATA}`);
      } else {
        console.error(`[MQTT] Gagal subscribe:`, err.message);
      }
    });
  });

  mqttClient.on('message', (topic, message) => {
    if (topic === MQTT_TOPIC_DATA) {
      try {
        const payload = JSON.parse(message.toString());
        console.log(`[ESP32 -> MQTT] Data Masuk | S1: ${payload.distanceCm ?? payload.distanceS1Cm} cm | Status: ${payload.status}`);
        handleIncomingReading(payload);
      } catch (err) {
        console.error('[MQTT] Gagal parse paket JSON dari ESP32:', err.message);
      }
    }
  });

  mqttClient.on('error', (err) => {
    console.warn('[MQTT] Error koneksi EMQX:', err.message);
    if (!realDataReceived && appMode !== 'demo') {
      mqttStatus = 'error';
      broadcastStatus();
    }
  });

  mqttClient.on('offline', () => {
    console.warn('[MQTT] Koneksi EMQX terputus (offline)');
    if (!realDataReceived && appMode !== 'demo') {
      mqttStatus = 'disconnected';
      broadcastStatus();
    }
  });
} catch (e) {
  console.log('[MQTT] Module mqtt tidak terinstal atau dinonaktifkan, mode HTTP fallback aktif.');
}

function setCorsHeaders(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');
}

function sendJson(res, statusCode, success, data, error = null) {
  setCorsHeaders(res);
  res.setHeader('Content-Type', 'application/json');
  res.writeHead(statusCode);
  res.end(JSON.stringify({ success, data, error }));
}

const server = http.createServer((req, res) => {
  setCorsHeaders(res);
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    return res.end();
  }

  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;

  // 1. Health
  if (pathname === '/api/health') {
    return sendJson(res, 200, true, { status: 'ok', timestamp: new Date().toISOString() });
  }

  // 2. Status
  if (pathname === '/api/status') {
    return sendJson(res, 200, true, {
      backendStatus: 'online',
      mqttStatus: mqttStatus,
      lastReading: currentReading,
      lastMessageAt: currentReading ? currentReading.receivedAt : null,
      mode: appMode,
    });
  }

  // 3. Network Info
  if (pathname === '/api/network-info') {
    return sendJson(res, 200, true, {
      port: String(PORT),
      lanIps: ['127.0.0.1', 'localhost'],
      recommendedHttpEndpoint: `http://localhost:${PORT}/api/readings`,
      mqttBrokerUrl: 'tcp://broker.emqx.io:1883',
      mqttTopic: 'ti2024i/kelompok3/smartflood/data',
      mqttStatus: mqttStatus,
      mode: appMode,
      realDataReceived: realDataReceived,
      demoCapable: true,
    });
  }

  // 4. Config GET / PUT
  if (pathname === '/api/config') {
    if (req.method === 'GET') {
      return sendJson(res, 200, true, tankConfig);
    }
    if (req.method === 'PUT') {
      let body = '';
      req.on('data', chunk => { body += chunk; });
      req.on('end', () => {
        try {
          const parsed = JSON.parse(body);
          tankConfig = { ...tankConfig, ...parsed };
          fs.writeFileSync(CONFIG_FILE, JSON.stringify(tankConfig, null, 2));
          console.log('[Config] Updated tank config dynamically:', tankConfig);

          if (mqttClient && mqttClient.connected) {
            const MQTT_TOPIC_CONFIG = 'ti2024i/kelompok3/smartflood/config';
            mqttClient.publish(MQTT_TOPIC_CONFIG, JSON.stringify({
              dangerDistanceCm: tankConfig.sensorHeightCm - (tankConfig.depthCm * tankConfig.dangerThresholdPercent / 100),
              warnDistanceCm: tankConfig.sensorHeightCm - (tankConfig.depthCm * tankConfig.warnThresholdPercent / 100),
              dangerThresholdPct: tankConfig.dangerThresholdPercent,
              warnThresholdPct: tankConfig.warnThresholdPercent,
            }));
            console.log('[MQTT] Berhasil publish batas baru ke ESP32');
          }

          return sendJson(res, 200, true, tankConfig);
        } catch (e) {
          return sendJson(res, 400, false, null, 'Invalid JSON body');
        }
      });
      return;
    }
  }

  // 5. Operating Mode
  if (pathname === '/api/mode' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const parsed = JSON.parse(body);
        if (parsed.mode) {
          appMode = parsed.mode;
          if (appMode === 'demo') {
            mqttStatus = 'demo';
            updateSimulation();
          } else {
            mqttStatus = realDataReceived ? 'connected' : 'disconnected';
            if (!realDataReceived) {
              currentReading = null;
              history = [];
            }
          }
          broadcastSSE({
            type: 'status',
            data: {
              backendStatus: 'online',
              mqttStatus,
              lastReading: currentReading,
              lastMessageAt: currentReading ? currentReading.receivedAt : null,
              mode: appMode,
            },
            timestamp: new Date().toISOString(),
          });
        }
        return sendJson(res, 200, true, {
          backendStatus: 'online',
          mqttStatus: mqttStatus,
          lastReading: currentReading,
          lastMessageAt: currentReading ? currentReading.receivedAt : null,
          mode: appMode,
        });
      } catch (e) {
        return sendJson(res, 400, false, null, 'Invalid mode body');
      }
    });
    return;
  }

  // 6. Readings (Latest & History)
  if (pathname === '/api/readings/latest') {
    return sendJson(res, 200, true, currentReading);
  }
  if (pathname === '/api/readings') {
    if (req.method === 'GET') {
      return sendJson(res, 200, true, history);
    }
    // POST /api/readings (From ESP32 HTTP POST)
    if (req.method === 'POST') {
      let body = '';
      req.on('data', chunk => { body += chunk; });
      req.on('end', () => {
        try {
          const payload = JSON.parse(body);
          handleIncomingReading(payload);
          return sendJson(res, 200, true, { status: 'recorded' });
        } catch (e) {
          return sendJson(res, 400, false, null, 'Invalid payload');
        }
      });
      return;
    }
  }

  // 7. Forecast & Spatial Runout — Multi-Village River Stations
  if (pathname === '/api/forecast') {
    if (!currentReading) {
      return sendJson(res, 200, true, null);
    }
    const dangerDist = 20.0; // Ambang batas daratan (<= 20 cm dari sensor = BAHAYA / Air sejajar daratan)
    const warnDist = 25.0;   // Ambang siaga (20.1 - 25 cm dari sensor = SIAGA)
    const riverToVillageDist = 100.0; // Jarak sungai ke pemukiman warga = 100 cm (setara 1 km real)

    const distA = currentReading.distanceS1Cm || currentReading.distanceCm || 24.0;
    const distB = currentReading.distanceS2Cm || 26.0;
    const distC = currentReading.distanceS3Cm || 28.0;

    const rateA = 1.2; // Laju kenaikan air cm/menit
    const rateB = 0.8;
    const rateC = 0.5;

    // Helper hitung estimasi per desa
    function calcVillageEst(dist, rate) {
      const isSpill = dist <= dangerDist;
      const remLand = Math.max(0, dist - dangerDist);
      const headAboveLand = Math.max(0, dangerDist - dist);
      const overlandV = isSpill ? (0.8 + 0.6 * Math.sqrt(Math.max(0.1, headAboveLand)) + 0.3 * Math.max(0, rate)) : (1.0 + 0.3 * Math.max(0, rate));
      const reachLand = isSpill ? Math.min(riverToVillageDist, Math.round(headAboveLand * 25.0 + Math.max(0, rate) * 10.0)) : 0;
      const isSubmerged = isSpill && reachLand >= riverToVillageDist;

      let ettfSec = 0;
      let ettfLabel = '';
      let toVillageSec = 0;
      let toVillageLabel = '';

      if (isSpill) {
        ettfSec = 0;
        ettfLabel = 'Sudah Meluap ke Daratan!';
        if (isSubmerged) {
          toVillageSec = 0;
          toVillageLabel = 'Pemukiman Tergenang!';
        } else {
          const remToVill = Math.max(0, riverToVillageDist - reachLand);
          toVillageSec = Math.max(1, Math.round(remToVill / overlandV));
          toVillageLabel = toVillageSec < 60 ? `± ${toVillageSec} detik lagi ke desa` : `± ${(toVillageSec / 60).toFixed(1)} menit lagi ke desa`;
        }
      } else {
        const spillMin = remLand / Math.max(0.1, rate);
        ettfSec = Math.round(spillMin * 60);
        ettfLabel = ettfSec < 60 ? `± ${ettfSec} dtk meluap` : `± ${spillMin.toFixed(1)} mnt meluap`;

        const travelVillSec = Math.round(riverToVillageDist / overlandV);
        toVillageSec = ettfSec + travelVillSec;
        toVillageLabel = toVillageSec < 60 ? `± ${toVillageSec} dtk ke desa` : `± ${(toVillageSec / 60).toFixed(1)} mnt ke desa`;
      }

      return { isSpill, remLand, headAboveLand, reachLand, isSubmerged, overlandV, ettfSec, ettfLabel, toVillageSec, toVillageLabel };
    }

    const estA = calcVillageEst(distA, rateA);
    const estB = calcVillageEst(distB, rateB);
    const estC = calcVillageEst(distC, rateC);

    // Waktu rambat gelombang antar desa (skala maket)
    const dist12 = tankConfig.distanceS1ToS2Cm || 40;
    const dist23 = tankConfig.distanceS2ToS3Cm || 50;
    const waveSpeedCmS = 25.0; // Kecepatan aliran sungai ~25 cm/s
    const travelTimeAToB = Math.round(dist12 / waveSpeedCmS);
    const travelTimeBToC = Math.round(dist23 / waveSpeedCmS);

    const isSpillA = estA.isSpill;
    const isSpillB = estB.isSpill;
    const isSpillC = estC.isSpill;

    let reachStatus = 'Seluruh Pos Sungai Desa Terkendali';
    if (estA.isSubmerged || estB.isSubmerged || estC.isSubmerged) {
      reachStatus = 'BAHAYA KRITIS: Pemukiman Warga Mulai Terendam!';
    } else if (isSpillA && isSpillB && isSpillC) {
      reachStatus = 'BAHAYA: Seluruh Pos Desa (A, B, C) Meluap ke Daratan!';
    } else if (isSpillA && isSpillB) {
      reachStatus = 'BAHAYA: Desa A & B Meluap! Menjalar ke Pemukiman';
    } else if (isSpillA) {
      reachStatus = 'Desa A Meluap! Aliran Merambat ke Pemukiman & Desa B';
    } else if (distA <= warnDist) {
      reachStatus = 'Waspada: Air Sungai Desa A Mendekati Daratan (Siaga)';
    }

    return sendJson(res, 200, true, {
      currentLevelCm: currentReading.waterLevelCm,
      rateOfRiseCmPerMin: rateA,
      dangerThresholdCm: tankConfig.sensorHeightCm - dangerDist,
      ettfSeconds: estA.ettfSec,
      ettfLabel: estA.ettfLabel,
      willFlood: isSpillA,
      horizon8StepCm: currentReading.waterLevelCm + 0.8,
      horizon15StepCm: currentReading.waterLevelCm + 1.5,
      horizon30StepCm: currentReading.waterLevelCm + 2.8,
      trendDirection: rateA > 0.05 ? 'RISING' : 'STABLE',
      sampleCountUsed: 30,
      modelArchitecture: 'LSTM-PureNumPy (30->30)',
      testRmse: 0.042,
      testMae: 0.031,
      testR2: 0.985,
      inferenceTimeMs: 1.8,
      generatedAt: new Date().toISOString(),
      points: [
        { offsetSeconds: 2, predictedLevelCm: currentReading.waterLevelCm + 0.3, predictedStatus: currentReading.calculatedStatus, excessHeadCm: 0 },
        { offsetSeconds: 4, predictedLevelCm: currentReading.waterLevelCm + 0.6, predictedStatus: currentReading.calculatedStatus, excessHeadCm: 0 },
        { offsetSeconds: 8, predictedLevelCm: currentReading.waterLevelCm + 1.2, predictedStatus: currentReading.calculatedStatus, excessHeadCm: 0 },
        { offsetSeconds: 15, predictedLevelCm: currentReading.waterLevelCm + 2.4, predictedStatus: 'DANGER', excessHeadCm: isSpillA ? 2.0 : 0 },
      ],
      spatial: {
        crestHeightCm: dangerDist,
        currentExcessHeadCm: isSpillA ? Math.max(0, dangerDist - distA) : 0,
        predictedPeakHeadCm: isSpillA ? 3.5 : 0,
        waveVelocityCmPerSec: waveSpeedCmS,
        waveVelocityMPerSec: waveSpeedCmS / 100,
        observedCelerityCmPerSec: waveSpeedCmS,
        celerityCorrelation: 0.95,
        estimatedRunoutCm: isSpillA ? 35.0 : 0,
        estimatedRunoutMeters: isSpillA ? 0.35 : 0,
        maxHorizonRunoutCm: 80.0,
        totalReachCm: dist12 + dist23,
        spilloverFlowLitersPerSec: isSpillA ? 0.45 : 0,
        sheetDepthCm: isSpillA ? 1.2 : 0,
        spilloverActive: isSpillA,
        spilloverWillOccur: isSpillA || estA.ettfSec < 120,
        spilloverEtaSeconds: estA.ettfSec,
        spilloverEtaLabel: estA.ettfLabel,
        etaS1ToS2Seconds: travelTimeAToB,
        etaS2ToS3Seconds: travelTimeBToC,
        etaS2Label: estB.ettfLabel,
        etaS3Label: estC.ettfLabel,
        ettfDesaASeconds: estA.ettfSec,
        ettfDesaALabel: estA.ettfLabel,
        ettfDesaBSeconds: estB.ettfSec,
        ettfDesaBLabel: estB.ettfLabel,
        ettfDesaCSeconds: estC.ettfSec,
        ettfDesaCLabel: estC.ettfLabel,
        timeToVillageASeconds: estA.toVillageSec,
        timeToVillageALabel: estA.toVillageLabel,
        timeToVillageBSeconds: estB.toVillageSec,
        timeToVillageBLabel: estB.toVillageLabel,
        timeToVillageCSeconds: estC.toVillageSec,
        timeToVillageCLabel: estC.toVillageLabel,
        travelTimeAToBSeconds: travelTimeAToB,
        travelTimeBToCSeconds: travelTimeBToC,
        dangerThresholdDistCm: dangerDist,
        warnThresholdDistCm: warnDist,
        riverToVillageDistCm: riverToVillageDist,
        zoneReachStatus: reachStatus,
        currentS2LevelCm: currentReading.waterLevelS2Cm,
        currentS3LevelCm: currentReading.waterLevelS3Cm,
      },
    });
  }

  // 8. Server-Sent Events (SSE) Stream
  if (pathname === '/api/events') {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    // Send initial status event
    const initialStatusEvent = {
      type: 'status',
      data: {
        backendStatus: 'online',
        mqttStatus: mqttStatus,
        lastReading: currentReading,
        lastMessageAt: currentReading ? currentReading.receivedAt : null,
        mode: appMode,
      },
      timestamp: new Date().toISOString(),
    };
    res.write(`data: ${JSON.stringify(initialStatusEvent)}\n\n`);

    sseClients.add(res);

    req.on('close', () => {
      sseClients.delete(res);
    });
    return;
  }

  // 404 for unknown endpoints
  sendJson(res, 404, false, null, `Route not found: ${pathname}`);
});

// Run simulation cycle every 2 seconds
setInterval(updateSimulation, 2000);

server.listen(PORT, '0.0.0.0', () => {
  console.log('==========================================================');
  console.log(`🌊 SMART FLOOD BACKEND (DEV/DEMO) RUNNING ON PORT ${PORT}`);
  console.log(`👉 API Base URL : http://localhost:${PORT}`);
  console.log(`👉 SSE Stream   : http://localhost:${PORT}/api/events`);
  console.log(`👉 Dashboard UI : http://localhost:3000`);
  console.log('==========================================================');
});

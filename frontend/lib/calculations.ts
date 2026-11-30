// ──────────────────────────────────────────────────
// lib/calculations.ts — Client-side water calculations
// Mirrors the backend formulas for display validation
// ──────────────────────────────────────────────────
import type { TankConfig, WaterStatus } from '@/types';

/** Clamp a value between min and max (inclusive). */
export function clampValue(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * Calculate water level from sensor distance reading.
 * waterLevel = sensorHeight - distance
 * Clamped to [0, tankDepth].
 */
export function calculateWaterLevel(
  distanceCm: number,
  sensorHeightCm: number,
  tankDepthCm: number,
): number {
  const raw = sensorHeightCm - distanceCm;
  return clampValue(raw, 0, tankDepthCm);
}

/**
 * Calculate fill percentage from water level.
 * fill% = (waterLevel / depth) * 100
 * Clamped to [0, 100].
 */
export function calculateFillPercentage(
  waterLevelCm: number,
  tankDepthCm: number,
): number {
  if (tankDepthCm <= 0) return 0;
  return clampValue((waterLevelCm / tankDepthCm) * 100, 0, 100);
}

/**
 * Calculate volume in liters.
 * volume = length * width * waterLevel (cm³) / 1000
 */
export function calculateVolumeLiters(
  lengthCm: number,
  widthCm: number,
  waterLevelCm: number,
): number {
  return (lengthCm * widthCm * waterLevelCm) / 1000;
}

/**
 * Calculate total tank capacity in liters.
 * capacity = length * width * depth (cm³) / 1000
 */
export function calculateCapacityLiters(
  lengthCm: number,
  widthCm: number,
  depthCm: number,
): number {
  return (lengthCm * widthCm * depthCm) / 1000;
}

/**
 * Validate sensor distance reading.
 * Valid range: 2 cm – 400 cm (typical HC-SR04 range).
 */
export function isValidDistance(distanceCm: number): boolean {
  return (
    typeof distanceCm === 'number' &&
    isFinite(distanceCm) &&
    distanceCm >= 2 &&
    distanceCm <= 400
  );
}

/**
 * Determine water status from fill percentage and thresholds.
 */
export function determineStatus(
  fillPercentage: number,
  config: TankConfig,
): WaterStatus {
  if (fillPercentage >= config.dangerThresholdPercent) return 'DANGER';
  if (fillPercentage >= config.warnThresholdPercent) return 'WARNING';
  return 'SAFE';
}

/**
 * Hitung status bahaya/siaga/aman berdasarkan jarak fisik sensor ke air (cm).
 * Ambang batas proyek (Update Dammar):
 * - Jarak <= 20.0 cm : BAHAYA (Air sejajar bibir daratan desa / mulai meluap)
 * - Jarak 20.1 - 25.0 cm: SIAGA (Air mendekati daratan desa)
 * - Jarak > 25.0 cm : AMAN (Air masih normal di dalam palung sungai)
 */
export function determineDistanceStatus(distanceCm: number): WaterStatus {
  if (distanceCm <= 0) return 'UNKNOWN';
  if (distanceCm <= 20.0) return 'DANGER'; // <= 20 cm = BAHAYA (Air sejajar daratan desa, mulai meluap)
  if (distanceCm <= 25.0) return 'WARNING'; // 21 - 25 cm = SIAGA
  return 'SAFE'; // > 25 cm = AMAN
}

export interface VillageFloodEstimate {
  // Kondisi di bibir tanggul sungai
  distanceCm: number;
  remainingDistanceToLandCm: number; // sisa tebing sungai sebelum meluap (max 0, distance - 20)
  waterLevelAboveLandCm: number; // tinggi air di atas daratan jika meluap (max 0, 20 - distance)
  isSpilling: boolean; // true jika distance <= 20 cm (sudah meluap ke daratan)

  // Penjalaran ke pemukiman desa (Jarak sungai ke desa = 100 cm di simulasi / setara 1 km di real case)
  villageDistanceCm: number; // default 100 cm (skala maket 1 km)
  floodFrontReachCm: number; // jarak jangkauan air saat ini di daratan menuju pemukiman [0 .. 100]
  isVillageSubmerged: boolean; // true jika floodFrontReachCm >= villageDistanceCm
  overlandFlowVelocityCmPerSec: number; // kecepatan jalar di daratan (real-time tergantung laju kenaikan air)

  // Waktu estimasi (real-time dinamis)
  timeToSpillSeconds: number; // waktu air mencapai bibir daratan (20 cm)
  timeToSpillLabel: string;
  timeToReachVillageSeconds: number; // waktu air sampai ke pemukiman warga desa (100 cm)
  timeToReachVillageLabel: string;

  // Status dan label ringkas
  status: WaterStatus;
  summaryLabel: string;
}

/**
 * Menghitung estimasi waktu tiba air meluap ke daratan dan waktu rambat sampai ke pemukiman desa.
 * 
 * Parameter:
 * - distanceCm: Jarak bacaan sensor HC-SR04 ke permukaan air (cm)
 * - dangerThresholdDistCm: Ambang bahaya daratan desa (default 20.0 cm)
 * - rateOfRiseCmPerMin: Laju kenaikan air lokal (cm/menit)
 * - riverToVillageDistCm: Jarak sungai ke pemukiman desa (default 100.0 cm = 1 km real)
 */
export function calculateVillageFloodEstimate(
  distanceCm: number,
  dangerThresholdDistCm: number = 20.0,
  rateOfRiseCmPerMin: number = 0,
  riverToVillageDistCm: number = 100.0,
): VillageFloodEstimate {
  if (!distanceCm || distanceCm <= 0) {
    return {
      distanceCm: 0,
      remainingDistanceToLandCm: 0,
      waterLevelAboveLandCm: 0,
      isSpilling: false,
      villageDistanceCm: riverToVillageDistCm,
      floodFrontReachCm: 0,
      isVillageSubmerged: false,
      overlandFlowVelocityCmPerSec: 0,
      timeToSpillSeconds: -1,
      timeToSpillLabel: 'Menunggu Sensor',
      timeToReachVillageSeconds: -1,
      timeToReachVillageLabel: 'Menunggu Sensor',
      status: 'UNKNOWN',
      summaryLabel: 'Sensor Belum Terbaca',
    };
  }

  const status = determineDistanceStatus(distanceCm);
  const isSpilling = distanceCm <= dangerThresholdDistCm;
  const remainingDistanceToLandCm = parseFloat(Math.max(0, distanceCm - dangerThresholdDistCm).toFixed(1));
  const waterLevelAboveLandCm = parseFloat(Math.max(0, dangerThresholdDistCm - distanceCm).toFixed(1));

  // Kecepatan rambat aliran daratan (overland flow velocity) secara real-time dipengaruhi laju kenaikan air & tinggi limpasan
  // Rumus hidraulika: v = v_base + k1*sqrt(h_luap) + k2*v_rise
  const effectiveRise = Math.max(0, rateOfRiseCmPerMin);
  const overlandVelocity = isSpilling
    ? parseFloat((0.8 + 0.6 * Math.sqrt(Math.max(0.1, waterLevelAboveLandCm)) + 0.3 * effectiveRise).toFixed(2))
    : parseFloat((1.0 + 0.3 * effectiveRise).toFixed(2));

  // Jarak jangkauan ujung genangan air di daratan saat ini (cm dari bibir sungai ke arah desa)
  // Semakin tinggi luapan di atas daratan dan semakin cepat air naik, jangkauan air makin mendekati desa
  let floodFrontReachCm = 0;
  if (isSpilling) {
    floodFrontReachCm = Math.min(
      riverToVillageDistCm,
      parseFloat((waterLevelAboveLandCm * 25.0 + effectiveRise * 10.0).toFixed(1))
    );
  }
  const isVillageSubmerged = isSpilling && floodFrontReachCm >= riverToVillageDistCm;
  const remainingDistToVillage = Math.max(0, riverToVillageDistCm - floodFrontReachCm);

  // KONDISI 1: AIR SUDAH MELUAP KE DARATAN (<= 20 cm)
  if (isSpilling) {
    const timeToSpillSeconds = 0;
    const timeToSpillLabel = 'Sudah Meluap ke Daratan!';

    if (isVillageSubmerged) {
      return {
        distanceCm,
        remainingDistanceToLandCm: 0,
        waterLevelAboveLandCm,
        isSpilling: true,
        villageDistanceCm: riverToVillageDistCm,
        floodFrontReachCm,
        isVillageSubmerged: true,
        overlandFlowVelocityCmPerSec: overlandVelocity,
        timeToSpillSeconds: 0,
        timeToSpillLabel,
        timeToReachVillageSeconds: 0,
        timeToReachVillageLabel: 'Pemukiman Tergenang!',
        status: 'DANGER',
        summaryLabel: `BAHAYA: Pemukiman Tergenang (+${waterLevelAboveLandCm} cm)`,
      };
    }

    // Air sedang menjalar di daratan menuju pemukiman desa
    const secondsToVillage = Math.max(1, Math.round(remainingDistToVillage / overlandVelocity));
    const labelVillage =
      secondsToVillage < 60
        ? `± ${secondsToVillage} detik lagi ke desa`
        : `± ${(secondsToVillage / 60).toFixed(1)} menit lagi ke desa`;

    return {
      distanceCm,
      remainingDistanceToLandCm: 0,
      waterLevelAboveLandCm,
      isSpilling: true,
      villageDistanceCm: riverToVillageDistCm,
      floodFrontReachCm,
      isVillageSubmerged: false,
      overlandFlowVelocityCmPerSec: overlandVelocity,
      timeToSpillSeconds,
      timeToSpillLabel,
      timeToReachVillageSeconds: secondsToVillage,
      timeToReachVillageLabel: labelVillage,
      status: 'DANGER',
      summaryLabel: `Meluap! Jalar ke Desa: Sisa ${remainingDistToVillage} cm (${labelVillage})`,
    };
  }

  // KONDISI 2: AIR MASIH DI SUNGAI (> 20 cm, SIAGA / AMAN)
  if (rateOfRiseCmPerMin > 0.05) {
    // 1. Waktu sampai air mulai meluap di bibir sungai
    const spillMinutes = remainingDistanceToLandCm / rateOfRiseCmPerMin;
    const timeToSpillSeconds = Math.round(spillMinutes * 60);
    const timeToSpillLabel =
      timeToSpillSeconds < 60
        ? `± ${timeToSpillSeconds} detik lagi meluap`
        : `± ${spillMinutes.toFixed(1)} menit lagi meluap`;

    // 2. Waktu rambat limpasan dari bibir sungai ke pemukiman warga desa (100 cm)
    const travelToVillageSeconds = Math.round(riverToVillageDistCm / overlandVelocity);

    // 3. Total waktu hingga pemukiman desa tergenang
    const totalVillageSeconds = timeToSpillSeconds + travelToVillageSeconds;
    const totalVillageMinutes = totalVillageSeconds / 60;
    const timeToReachVillageLabel =
      totalVillageSeconds < 60
        ? `± ${totalVillageSeconds} detik tiba di desa`
        : `± ${totalVillageMinutes.toFixed(1)} menit tiba di desa`;

    return {
      distanceCm,
      remainingDistanceToLandCm,
      waterLevelAboveLandCm: 0,
      isSpilling: false,
      villageDistanceCm: riverToVillageDistCm,
      floodFrontReachCm: 0,
      isVillageSubmerged: false,
      overlandFlowVelocityCmPerSec: overlandVelocity,
      timeToSpillSeconds,
      timeToSpillLabel,
      timeToReachVillageSeconds: totalVillageSeconds,
      timeToReachVillageLabel,
      status,
      summaryLabel: `${status === 'WARNING' ? 'SIAGA' : 'AMAN'}: Meluap dlm ${timeToSpillLabel} · Tiba di Desa ${timeToReachVillageLabel}`,
    };
  }

  // Jika air stabil atau surut
  return {
    distanceCm,
    remainingDistanceToLandCm,
    waterLevelAboveLandCm: 0,
    isSpilling: false,
    villageDistanceCm: riverToVillageDistCm,
    floodFrontReachCm: 0,
    isVillageSubmerged: false,
    overlandFlowVelocityCmPerSec: overlandVelocity,
    timeToSpillSeconds: -1,
    timeToSpillLabel: rateOfRiseCmPerMin < -0.05 ? 'Air Surut (Aman)' : 'Stabil (Aman)',
    timeToReachVillageSeconds: -1,
    timeToReachVillageLabel: rateOfRiseCmPerMin < -0.05 ? 'Air Surut (Aman)' : 'Stabil (Aman)',
    status,
    summaryLabel: rateOfRiseCmPerMin < -0.05 ? 'Air Surut (Aman)' : 'Stabil di Palung Sungai',
  };
}

/**
 * Menghitung waktu tempuh rambat aliran air sungai antar-pos desa.
 * Rumus: Waktu = Jarak Antar Pos (cm) / Kecepatan Aliran (cm/s)
 */
export function calculateRiverTravelTime(
  distanceBetweenVillagesCm: number,
  flowVelocityCmPerSec: number = 30.0,
): { seconds: number; label: string } {
  if (distanceBetweenVillagesCm <= 0 || flowVelocityCmPerSec <= 0) {
    return { seconds: 0, label: '0 dtk' };
  }
  const seconds = Math.round(distanceBetweenVillagesCm / flowVelocityCmPerSec);
  const label =
    seconds < 60
      ? `${seconds} detik`
      : `${(seconds / 60).toFixed(1)} menit`;

  return { seconds, label };
}


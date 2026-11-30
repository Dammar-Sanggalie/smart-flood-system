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
 * Sesuai ambang batas proyek:
 * - Jarak <= 15 cm: BAHAYA (Air sejajar / meluap ke daratan desa)
 * - Jarak 15 - 20 cm: SIAGA (Air mendekati daratan desa)
 * - Jarak > 20 cm: AMAN (Air masih dalam palung sungai)
 */
export function determineDistanceStatus(distanceCm: number): WaterStatus {
  if (distanceCm <= 0) return 'UNKNOWN';
  if (distanceCm <= 15.0) return 'DANGER';
  if (distanceCm <= 20.0) return 'WARNING';
  return 'SAFE';
}

export interface VillageFloodEstimate {
  remainingDistanceToLandCm: number;
  timeToSpillSeconds: number;
  timeToSpillLabel: string;
  isSpilling: boolean;
  status: WaterStatus;
}

/**
 * Menghitung estimasi waktu tiba air meluap ke daratan di pos sungai suatu desa.
 * Rumus:
 *   Sisa Jarak = Jarak Sensor ke Air - Jarak Daratan (15 cm)
 *   Waktu Tiba = Sisa Jarak / Laju Kenaikan Air (cm/menit)
 */
export function calculateVillageFloodEstimate(
  distanceCm: number,
  dangerThresholdDistCm: number = 15.0,
  rateOfRiseCmPerMin: number = 0,
): VillageFloodEstimate {
  if (!distanceCm || distanceCm <= 0) {
    return {
      remainingDistanceToLandCm: 0,
      timeToSpillSeconds: -1,
      timeToSpillLabel: 'Menunggu Sensor',
      isSpilling: false,
      status: 'UNKNOWN',
    };
  }

  const remainingDistanceToLandCm = parseFloat(Math.max(0, distanceCm - dangerThresholdDistCm).toFixed(1));
  const status = determineDistanceStatus(distanceCm);

  // Jika air sudah sejajar atau lebih tinggi dari daratan (<= 15 cm)
  if (distanceCm <= dangerThresholdDistCm) {
    return {
      remainingDistanceToLandCm: 0,
      timeToSpillSeconds: 0,
      timeToSpillLabel: 'Meluap ke Daratan',
      isSpilling: true,
      status: 'DANGER',
    };
  }

  // Jika air sedang naik
  if (rateOfRiseCmPerMin > 0.05) {
    const minutes = remainingDistanceToLandCm / rateOfRiseCmPerMin;
    const seconds = Math.round(minutes * 60);
    const label =
      seconds < 60
        ? `± ${seconds} detik lagi`
        : `± ${minutes.toFixed(1)} menit lagi`;

    return {
      remainingDistanceToLandCm,
      timeToSpillSeconds: seconds,
      timeToSpillLabel: label,
      isSpilling: false,
      status,
    };
  }

  // Jika air stabil atau surut
  return {
    remainingDistanceToLandCm,
    timeToSpillSeconds: -1,
    timeToSpillLabel: rateOfRiseCmPerMin < -0.05 ? 'Air Surut (Aman)' : 'Stabil (Aman)',
    isSpilling: false,
    status,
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


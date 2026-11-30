// ──────────────────────────────────────────────────
// components/MetricGrid.tsx — Clear 3-Sensor Indonesian Telemetry Cards
// ──────────────────────────────────────────────────
'use client';

import {
  Droplets,
  Percent,
  FlaskConical,
  ShieldAlert,
  Waves,
  MapPin,
} from 'lucide-react';
import MetricCard from './MetricCard';
import { calculateCapacityLiters, calculateVillageFloodEstimate } from '@/lib/calculations';
import { formatNumber } from '@/lib/utils';
import type { SensorReading, TankConfig } from '@/types';

interface MetricGridProps {
  reading: SensorReading | null;
  config: TankConfig | null;
}

export default function MetricGrid({ reading, config }: MetricGridProps) {
  const isInvalid = !reading || !reading.sensorValid;
  const isStale = reading?.isStale ?? false;
  const showInvalid = isInvalid || isStale;

  const capacity = config
    ? calculateCapacityLiters(config.lengthCm, config.widthCm, config.depthCm)
    : null;

  const status = reading?.calculatedStatus ?? 'UNKNOWN';
  const activeSensor = reading?.activeSensor ?? 1;
  const s1Lvl = reading ? (reading.waterLevelS1Cm || reading.waterLevelCm) : undefined;
  const s2Lvl = reading?.waterLevelS2Cm;
  const s3Lvl = reading?.waterLevelS3Cm;
  const vol = reading?.volumeLiters;

  // Hitung estimasi waktu meluap & tiba di pemukiman desa (ambang bahaya 20 cm, jarak desa 100 cm / 1 km real)
  const distA = reading ? (reading.distanceS1Cm || reading.distanceCm) : 0;
  const distB = reading?.distanceS2Cm ?? 0;
  const distC = reading?.distanceS3Cm ?? 0;

  const dangerDist = config?.dangerThresholdDistCm ?? 20.0;
  const riverToVillageDist = config?.riverToVillageDistCm ?? 100.0;

  const estA = calculateVillageFloodEstimate(distA, dangerDist, 1.2, riverToVillageDist);
  const estB = calculateVillageFloodEstimate(distB, dangerDist, 0.8, riverToVillageDist);
  const estC = calculateVillageFloodEstimate(distC, dangerDist, 0.5, riverToVillageDist);

  const getSubtext = (est: typeof estA, posName: string) => {
    if (!reading || showInvalid) return posName;
    if (est.isSpilling) {
      if (est.isVillageSubmerged) return `Meluap (+${est.waterLevelAboveLandCm} cm) · Pemukiman Terendam!`;
      return `Meluap (+${est.waterLevelAboveLandCm} cm) · ${est.timeToReachVillageLabel}`;
    }
    return `Sisa ${est.remainingDistanceToLandCm} cm · ${est.timeToReachVillageLabel}`;
  };

  const statusLabelIndo = showInvalid
    ? isStale
      ? 'TERPUTUS'
      : 'ERROR'
    : status === 'DANGER'
    ? 'BAHAYA'
    : status === 'WARNING'
    ? 'SIAGA'
    : status === 'SAFE'
    ? 'AMAN'
    : 'MENUNGGU';

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5 sm:gap-4">
      {/* 1. Pos Sungai Desa A */}
      <MetricCard
        label="Pos Sungai Desa A (Sensor 1)"
        value={formatNumber(s1Lvl, 1)}
        unit="cm"
        icon={Droplets}
        status={estA.status}
        isInvalid={showInvalid}
        highlight={!showInvalid && Boolean(reading) && activeSensor === 1}
        subtext={getSubtext(estA, 'Pos Pemantauan Desa A')}
      />

      {/* 2. Pos Sungai Desa B */}
      <MetricCard
        label="Pos Sungai Desa B (Sensor 2)"
        value={formatNumber(s2Lvl, 1)}
        unit="cm"
        icon={Waves}
        status={estB.status}
        isInvalid={showInvalid}
        highlight={!showInvalid && Boolean(reading) && activeSensor === 2}
        subtext={getSubtext(estB, 'Pos Pemantauan Desa B')}
      />

      {/* 3. Pos Sungai Desa C */}
      <MetricCard
        label="Pos Sungai Desa C (Sensor 3)"
        value={formatNumber(s3Lvl, 1)}
        unit="cm"
        icon={MapPin}
        status={estC.status}
        isInvalid={showInvalid}
        highlight={!showInvalid && Boolean(reading) && activeSensor === 3}
        subtext={getSubtext(estC, 'Pos Pemantauan Desa C')}
      />

      {/* 4. Kapasitas Persentase */}
      <MetricCard
        label="Kapasitas Tampung"
        value={formatNumber(reading?.fillPercentage, 1)}
        unit="%"
        icon={Percent}
        status={status}
        isInvalid={showInvalid}
        progressPercent={reading?.fillPercentage}
        subtext={
          reading && !showInvalid
            ? `${formatNumber(reading.fillPercentage, 0)}% kapasitas terisi`
            : 'Menunggu data sensor'
        }
      />

      {/* 5. Volume Air */}
      <MetricCard
        label="Volume Air Kumulatif"
        value={formatNumber(vol, 1)}
        unit="Liter"
        icon={FlaskConical}
        isInvalid={showInvalid}
        subtext={
          capacity !== null && vol !== undefined && !showInvalid
            ? `Sisa ${formatNumber(Math.max(0, capacity - vol), 1)} L dari ${formatNumber(capacity, 0)} L`
            : 'Volume fluida akuarium'
        }
      />

      {/* 6. Status Risiko */}
      <MetricCard
        label="Status Risiko Sistem"
        value={statusLabelIndo}
        icon={ShieldAlert}
        status={showInvalid ? 'INVALID' : status}
        isInvalid={false}
        highlight={status === 'DANGER' && !showInvalid}
        subtext={
          reading?.uptimeSeconds
            ? `Aktif ${Math.floor(reading.uptimeSeconds / 60)}m ${reading.uptimeSeconds % 60}s`
            : 'Watchdog sistem aktif'
        }
      />
    </div>
  );
}

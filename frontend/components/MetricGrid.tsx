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
import { calculateCapacityLiters } from '@/lib/calculations';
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

  const statusIconBg =
    status === 'DANGER'
      ? 'bg-rose-50 border-rose-200'
      : status === 'WARNING'
      ? 'bg-amber-50 border-amber-200'
      : 'bg-emerald-50 border-emerald-200';
  const statusIconColor =
    status === 'DANGER'
      ? 'text-rose-600'
      : status === 'WARNING'
      ? 'text-amber-600'
      : 'text-emerald-600';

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
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 sm:gap-5">
      {/* 1. Sensor S1 Hulu */}
      <MetricCard
        label="Tinggi Air S1 (Hulu)"
        value={formatNumber(s1Lvl, 1)}
        unit="cm"
        icon={Droplets}
        status={status}
        isInvalid={showInvalid}
        highlight={!showInvalid && Boolean(reading) && activeSensor === 1}
        iconBgClass="bg-sky-50 border-sky-200/80"
        iconColorClass="text-sky-600"
        subtext={
          activeSensor === 1 && reading && !showInvalid
            ? `Pemicu aktif · Jarak air ${formatNumber(reading.distanceS1Cm || reading.distanceCm, 1)} cm`
            : config
            ? `Batas dalam tangki: ${config.depthCm} cm`
            : 'Tangki / Sungai Utama'
        }
      />

      {/* 2. Sensor S2 Pelimpah */}
      <MetricCard
        label="Sensor S2 (Pelimpah)"
        value={formatNumber(s2Lvl, 1)}
        unit="cm"
        icon={Waves}
        status={s2Lvl && s2Lvl >= 3 ? 'WARNING' : 'SAFE'}
        isInvalid={showInvalid}
        highlight={!showInvalid && Boolean(reading) && activeSensor === 2}
        iconBgClass="bg-teal-50 border-teal-200/80"
        iconColorClass="text-teal-600"
        subtext={
          activeSensor === 2 && reading && !showInvalid
            ? `Pemicu aktif · Jarak sensor ${formatNumber(reading.distanceS2Cm, 1)} cm`
            : config
            ? `Jarak ${config.distanceS1ToS2Cm ?? 40} cm dari Hulu S1`
            : 'Deteksi awal luapan tanggul'
        }
      />

      {/* 3. Sensor S3 Dataran Hilir */}
      <MetricCard
        label="Sensor S3 (Dataran Hilir)"
        value={formatNumber(s3Lvl, 1)}
        unit="cm"
        icon={MapPin}
        status={s3Lvl && s3Lvl >= 5 ? 'DANGER' : 'SAFE'}
        isInvalid={showInvalid}
        highlight={!showInvalid && Boolean(reading) && activeSensor === 3}
        iconBgClass="bg-amber-50 border-amber-200/80"
        iconColorClass="text-amber-600"
        subtext={
          activeSensor === 3 && reading && !showInvalid
            ? `Pemicu aktif · Jarak sensor ${formatNumber(reading.distanceS3Cm, 1)} cm`
            : config
            ? `Jarak ${(config.distanceS1ToS2Cm ?? 40) + (config.distanceS2ToS3Cm ?? 50)} cm dari Hulu`
            : 'Pemantauan banjir permukiman'
        }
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
        iconBgClass="bg-indigo-50 border-indigo-200/80"
        iconColorClass="text-indigo-600"
        subtext={
          reading && !showInvalid
            ? `${formatNumber(reading.fillPercentage, 0)}% kapasitas terisi`
            : 'Menunggu data sensor'
        }
      />

      {/* 5. Volume Air */}
      <MetricCard
        label="Volume Air (S1)"
        value={formatNumber(vol, 1)}
        unit="Liter"
        icon={FlaskConical}
        isInvalid={showInvalid}
        iconBgClass="bg-blue-50 border-blue-200/80"
        iconColorClass="text-blue-600"
        subtext={
          capacity !== null && vol !== undefined && !showInvalid
            ? `Sisa ruang ${formatNumber(Math.max(0, capacity - vol), 1)} L dari ${formatNumber(capacity, 0)} L`
            : 'Kapasitas volumetrik tangki'
        }
      />

      {/* 6. Status Risiko */}
      <MetricCard
        label="Status Risiko Banjir"
        value={statusLabelIndo}
        icon={ShieldAlert}
        status={showInvalid ? 'INVALID' : status}
        isInvalid={false}
        highlight={status === 'DANGER' && !showInvalid}
        iconBgClass={statusIconBg}
        iconColorClass={statusIconColor}
        subtext={
          reading?.uptimeSeconds
            ? `Aktif ${Math.floor(reading.uptimeSeconds / 60)}m ${reading.uptimeSeconds % 60}s`
            : 'Watchdog sistem aktif'
        }
      />
    </div>
  );
}

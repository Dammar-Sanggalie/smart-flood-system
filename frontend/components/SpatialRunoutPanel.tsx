// ─────────────────────────────────────────────────────────────────────────────
// components/SpatialRunoutPanel.tsx — 3-Sensor Flood Wave Velocity & Runout
// ─────────────────────────────────────────────────────────────────────────────
'use client';

import { Wind, ArrowRight, Waves, MapPin, Gauge } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ForecastResponse, SensorReading, TankConfig } from '@/types';

interface SpatialRunoutPanelProps {
  reading: SensorReading | null;
  forecast: ForecastResponse | null;
  config: TankConfig | null;
}

export default function SpatialRunoutPanel({
  reading,
  forecast,
  config,
}: SpatialRunoutPanelProps) {
  const sp = forecast?.spatial;
  const dist12 = config?.distanceS1ToS2Cm ?? 40;
  const dist23 = config?.distanceS2ToS3Cm ?? 50;
  const totalSpan = sp?.totalReachCm && sp.totalReachCm > 0 ? sp.totalReachCm : dist12 + dist23;

  const s1Lvl = reading?.waterLevelS1Cm ?? reading?.waterLevelCm ?? 0;
  const s2Lvl = sp?.currentS2LevelCm ?? reading?.waterLevelS2Cm ?? 0;
  const s3Lvl = sp?.currentS3LevelCm ?? reading?.waterLevelS3Cm ?? 0;

  const velocityCmS = sp?.waveVelocityCmPerSec ?? 0;
  const velocityMS = sp?.waveVelocityMPerSec ?? 0;
  const runoutCm = sp?.estimatedRunoutCm ?? 0;
  const runoutPct = Math.min(Math.max((runoutCm / Math.max(totalSpan, 1)) * 100, 0), 100);
  const s2MarkerPct = Math.min(Math.max((dist12 / Math.max(totalSpan, 1)) * 100, 10), 85);

  const reachStatus = sp?.zoneReachStatus ?? 'TERKENDALI DI HULU (S1)';
  const isDangerSpread = reachStatus.includes('S3') || s3Lvl >= 3.0;
  const isSpilling = sp?.spilloverActive || reachStatus.includes('S2');

  const statusPillClass = isDangerSpread
    ? 'bg-rose-50 text-rose-800 border-rose-200'
    : isSpilling
    ? 'bg-amber-50 text-amber-800 border-amber-200'
    : 'bg-emerald-50 text-emerald-800 border-emerald-200';

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-soft space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-sky-50 border border-sky-200/80 flex items-center justify-center text-sky-600 shrink-0">
            <Waves size={18} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-bold text-slate-900 tracking-tight">
                Prediksi Propagasi Luapan Datar 3-Sensor (Manning + Cross-Correlation)
              </h3>
              <span className={cn('px-2.5 py-0.5 rounded-full text-[11px] font-bold border', statusPillClass)}>
                {reachStatus}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Mengukur kecepatan aliran saat melimpas melewati tanggul (S1→S2) serta estimasi jarak jangkauan genangan ke dataran hilir (S3)
            </p>
          </div>
        </div>

        {sp && sp.observedCelerityCmPerSec > 0 && (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-violet-50 text-violet-800 border border-violet-200 text-[11px] font-mono font-semibold">
            <Gauge size={12} />
            Obs S1→S2: {sp.observedCelerityCmPerSec.toFixed(1)} cm/dtk (r={sp.celerityCorrelation.toFixed(2)})
          </span>
        )}
      </div>

      {/* Key Spatial Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-3.5 rounded-xl bg-slate-50/90 border border-slate-200/70">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
            <Wind size={11} className="text-sky-600" />
            Kecepatan Luapan Datar
          </span>
          <p className="font-mono text-xl font-extrabold text-slate-900 mt-1">
            {velocityCmS.toFixed(1)}{' '}
            <span className="text-xs font-semibold text-slate-500 font-sans">cm/dtk</span>
          </p>
          <p className="text-[11px] font-mono text-slate-500 mt-0.5">
            ≈ {velocityMS.toFixed(2)} m/dtk · Debet {sp ? sp.spilloverFlowLitersPerSec.toFixed(2) : '0.00'} L/dtk
          </p>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50/90 border border-slate-200/70">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
            <ArrowRight size={11} className="text-violet-600" />
            Prediksi Jarak Genangan
          </span>
          <p className="font-mono text-xl font-extrabold text-violet-700 mt-1">
            {runoutCm.toFixed(1)}{' '}
            <span className="text-xs font-semibold text-slate-500 font-sans">cm</span>
          </p>
          <p className="text-[11px] font-mono text-slate-500 mt-0.5">
            ≈ {(sp?.estimatedRunoutMeters ?? 0).toFixed(2)} m (tebal aliran {(sp?.sheetDepthCm ?? 0).toFixed(1)} cm)
          </p>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50/90 border border-slate-200/70">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
            <MapPin size={11} className="text-teal-600" />
            ETA Sektor Pelimpah (S2)
          </span>
          <p className="font-mono text-sm sm:text-base font-extrabold text-slate-900 mt-1.5 truncate">
            {sp?.etaS2Label ?? 'Belum Meluap'}
          </p>
          <p className="text-[11px] font-mono text-slate-500 mt-0.5">
            Tinggi S2: {s2Lvl.toFixed(1)} cm (jarak {dist12.toFixed(0)} cm)
          </p>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50/90 border border-slate-200/70">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
            <MapPin size={11} className="text-amber-600" />
            ETA Dataran Hilir (S3)
          </span>
          <p
            className={cn(
              'font-mono text-sm sm:text-base font-extrabold mt-1.5 truncate',
              isDangerSpread ? 'text-rose-700' : 'text-slate-900',
            )}
          >
            {sp?.etaS3Label ?? 'Aman'}
          </p>
          <p className="text-[11px] font-mono text-slate-500 mt-0.5">
            Tinggi S3: {s3Lvl.toFixed(1)} cm (jarak {totalSpan.toFixed(0)} cm)
          </p>
        </div>
      </div>

      {/* 3-Node Horizontal Propagation Track */}
      <div className="p-4 rounded-xl bg-slate-50/70 border border-slate-200/80 space-y-2.5">
        <div className="flex items-center justify-between text-[11px] font-medium text-slate-600 flex-wrap gap-2">
          <span>
            Jejak Propagasi Horizontal (Bibir Tanggul: <strong className="font-mono text-slate-800">{(sp?.crestHeightCm ?? 70).toFixed(0)} cm</strong> · S1 Aktual: <strong className="font-mono text-sky-700">{s1Lvl.toFixed(1)} cm</strong>)
          </span>
          <span className="font-mono text-slate-500">
            Rentang Lintasan: 0 → {totalSpan.toFixed(0)} cm
          </span>
        </div>

        <div className="relative h-6 bg-slate-200/80 rounded-full overflow-hidden border border-slate-300/70">
          {/* Predicted Flood Runout Wave Wedge */}
          <div
            className={cn(
              'h-full transition-all duration-700 rounded-full flex items-center justify-end pr-2',
              isDangerSpread
                ? 'bg-gradient-to-r from-sky-500 via-amber-500 to-rose-500'
                : 'bg-gradient-to-r from-sky-500 to-cyan-400',
            )}
            style={{ width: `${runoutPct}%` }}
          >
            {runoutPct > 14 && (
              <span className="text-[10px] font-mono font-bold text-white drop-shadow-xs">
                {runoutCm.toFixed(0)} cm
              </span>
            )}
          </div>

          {/* S2 Sensor Marker Pin */}
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-teal-700/80 z-10"
            style={{ left: `${s2MarkerPct}%` }}
            title={`Sensor S2 (${dist12} cm)`}
          />
        </div>

        <div className="grid grid-cols-3 text-[11px] font-mono">
          <div className="text-left">
            <span className="font-bold text-sky-700">● S1 Hulu (0 cm)</span>
            <span className="text-slate-500 block">{s1Lvl.toFixed(1)} cm</span>
          </div>
          <div className="text-center">
            <span className="font-bold text-teal-700">● S2 Pelimpah ({dist12.toFixed(0)} cm)</span>
            <span className="text-slate-500 block">{s2Lvl.toFixed(1)} cm</span>
          </div>
          <div className="text-right">
            <span className="font-bold text-amber-700">● S3 Dataran ({totalSpan.toFixed(0)} cm)</span>
            <span className="text-slate-500 block">{s3Lvl.toFixed(1)} cm</span>
          </div>
        </div>
      </div>
    </div>
  );
}

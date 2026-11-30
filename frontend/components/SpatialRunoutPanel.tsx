// ─────────────────────────────────────────────────────────────────────────────
// components/SpatialRunoutPanel.tsx — 3-Village River Station Flood & Travel Time (Shadcn UI)
// ─────────────────────────────────────────────────────────────────────────────
'use client';

import { Wind, ArrowRight, Waves, MapPin, Gauge, Clock, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import { calculateVillageFloodEstimate, calculateRiverTravelTime } from '@/lib/calculations';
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
  const totalSpan = dist12 + dist23;

  const s1Lvl = reading?.waterLevelS1Cm ?? reading?.waterLevelCm ?? 0;
  const s2Lvl = reading?.waterLevelS2Cm ?? 0;
  const s3Lvl = reading?.waterLevelS3Cm ?? 0;

  const distA = reading ? (reading.distanceS1Cm || reading.distanceCm) : 0;
  const distB = reading?.distanceS2Cm ?? 0;
  const distC = reading?.distanceS3Cm ?? 0;

  const velocityCmS = sp?.waveVelocityCmPerSec && sp.waveVelocityCmPerSec > 0 ? sp.waveVelocityCmPerSec : 25.0;
  const velocityMS = velocityCmS / 100;

  const dangerDist = config?.dangerThresholdDistCm ?? 20.0;
  const riverToVillageDist = config?.riverToVillageDistCm ?? 100.0;

  // Hitung estimasi waktu meluap ke daratan & waktu tiba di pemukiman per desa
  const rateA = forecast?.rateOfRiseCmPerMin && forecast.rateOfRiseCmPerMin > 0 ? forecast.rateOfRiseCmPerMin : 1.2;
  const estA = calculateVillageFloodEstimate(distA, dangerDist, rateA, riverToVillageDist);
  const estB = calculateVillageFloodEstimate(distB, dangerDist, rateA * 0.7, riverToVillageDist);
  const estC = calculateVillageFloodEstimate(distC, dangerDist, rateA * 0.5, riverToVillageDist);

  // Waktu rambat aliran sungai antar-desa
  const travelAToB = calculateRiverTravelTime(dist12, velocityCmS);
  const travelBToC = calculateRiverTravelTime(dist23, velocityCmS);

  // Status perambatan keseluruhan
  let reachStatus = 'Seluruh Pos Sungai Desa Terkendali';
  let badgeVariant: 'success' | 'warning' | 'danger' = 'success';

  if (estA.isVillageSubmerged || estB.isVillageSubmerged || estC.isVillageSubmerged) {
    reachStatus = 'BAHAYA KRITIS: Pemukiman Warga Mulai Terendam!';
    badgeVariant = 'danger';
  } else if (estA.isSpilling && estB.isSpilling && estC.isSpilling) {
    reachStatus = 'BAHAYA: Seluruh Pos Desa (A, B, C) Meluap ke Daratan!';
    badgeVariant = 'danger';
  } else if (estA.isSpilling && estB.isSpilling) {
    reachStatus = 'BAHAYA: Desa A & B Meluap! Menjalar ke Pemukiman';
    badgeVariant = 'danger';
  } else if (estA.isSpilling) {
    reachStatus = 'Desa A Meluap! Menjalar ke Pemukiman (1 km) & Desa B';
    badgeVariant = 'danger';
  } else if (estA.status === 'WARNING' || estB.status === 'WARNING' || estC.status === 'WARNING') {
    reachStatus = 'Waspada: Air Sungai Mendekati Daratan (Siaga)';
    badgeVariant = 'warning';
  }

  return (
    <Card className="border-border/70 shadow-xs">
      {/* Header */}
      <CardHeader className="p-4 sm:p-5 pb-2">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-md bg-muted/60 border border-border/50 text-sky-600 shrink-0">
              <Waves size={16} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <CardTitle className="text-sm font-semibold tracking-tight text-foreground">
                  Estimasi Waktu Tiba Luapan &amp; Perambatan Sungai Antar-Desa
                </CardTitle>
                <Badge variant={badgeVariant} className="font-mono text-[10px] px-2 py-0">
                  {reachStatus}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Pemantauan 3 pos sungai desa di satu kecamatan: Pos Desa A → Pos Desa B → Pos Desa C
              </p>
            </div>
          </div>

          <Badge variant="outline" className="gap-1.5 px-2 py-0.5 text-xs font-mono font-medium text-muted-foreground border-border">
            <Gauge size={12} />
            Kecepatan Alir: {velocityCmS.toFixed(1)} cm/s
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="p-4 sm:p-5 pt-0 space-y-4">
        {/* 4 Kartu Estimasi Per Desa */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Pos Desa A */}
          <div className={cn(
            'p-3 rounded-lg border transition-all',
            estA.status === 'DANGER'
              ? 'bg-rose-50/70 border-rose-200 dark:bg-rose-950/20'
              : estA.status === 'WARNING'
              ? 'bg-amber-50/70 border-amber-200 dark:bg-amber-950/20'
              : 'bg-muted/30 border-border/50'
          )}>
            <div className="text-[11px] font-medium text-muted-foreground flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <MapPin size={12} className="text-sky-600" />
                Pos Sungai Desa A
              </span>
              <span className={cn(
                'text-[10px] font-bold px-1.5 py-0.2 rounded font-mono',
                estA.status === 'DANGER' ? 'bg-rose-200 text-rose-800' : estA.status === 'WARNING' ? 'bg-amber-200 text-amber-800' : 'bg-emerald-100 text-emerald-800'
              )}>
                {estA.status}
              </span>
            </div>
            <div className="mt-2 space-y-1">
              <span className="text-sm font-bold font-mono text-foreground block">
                {estA.isSpilling ? estA.timeToReachVillageLabel : estA.timeToSpillLabel}
              </span>
              <p className="text-[10px] text-muted-foreground font-mono">
                {estA.isSpilling
                  ? `Luapan di daratan: +${estA.waterLevelAboveLandCm} cm (V=${estA.overlandFlowVelocityCmPerSec} cm/s)`
                  : `Sisa tebing daratan: ${estA.remainingDistanceToLandCm} cm (Batas: 20 cm)`}
              </p>
              <div className="pt-1">
                <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono">
                  <span>Jalar ke Pemukiman (1 km):</span>
                  <span>{Math.round((estA.floodFrontReachCm / estA.villageDistanceCm) * 100)}%</span>
                </div>
                <Progress value={(estA.floodFrontReachCm / estA.villageDistanceCm) * 100} className="h-1 bg-muted mt-0.5" />
              </div>
            </div>
          </div>

          {/* Pos Desa B */}
          <div className={cn(
            'p-3 rounded-lg border transition-all',
            estB.status === 'DANGER'
              ? 'bg-rose-50/70 border-rose-200 dark:bg-rose-950/20'
              : estB.status === 'WARNING'
              ? 'bg-amber-50/70 border-amber-200 dark:bg-amber-950/20'
              : 'bg-muted/30 border-border/50'
          )}>
            <div className="text-[11px] font-medium text-muted-foreground flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <MapPin size={12} className="text-teal-600" />
                Pos Sungai Desa B
              </span>
              <span className={cn(
                'text-[10px] font-bold px-1.5 py-0.2 rounded font-mono',
                estB.status === 'DANGER' ? 'bg-rose-200 text-rose-800' : estB.status === 'WARNING' ? 'bg-amber-200 text-amber-800' : 'bg-emerald-100 text-emerald-800'
              )}>
                {estB.status}
              </span>
            </div>
            <div className="mt-2 space-y-1">
              <span className="text-sm font-bold font-mono text-foreground block">
                {estB.isSpilling ? estB.timeToReachVillageLabel : estB.timeToSpillLabel}
              </span>
              <p className="text-[10px] text-muted-foreground font-mono">
                {estB.isSpilling
                  ? `Luapan di daratan: +${estB.waterLevelAboveLandCm} cm (V=${estB.overlandFlowVelocityCmPerSec} cm/s)`
                  : `Sisa tebing daratan: ${estB.remainingDistanceToLandCm} cm (Batas: 20 cm)`}
              </p>
              <div className="pt-1">
                <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono">
                  <span>Jalar ke Pemukiman (1 km):</span>
                  <span>{Math.round((estB.floodFrontReachCm / estB.villageDistanceCm) * 100)}%</span>
                </div>
                <Progress value={(estB.floodFrontReachCm / estB.villageDistanceCm) * 100} className="h-1 bg-muted mt-0.5" />
              </div>
            </div>
          </div>

          {/* Pos Desa C */}
          <div className={cn(
            'p-3 rounded-lg border transition-all',
            estC.status === 'DANGER'
              ? 'bg-rose-50/70 border-rose-200 dark:bg-rose-950/20'
              : estC.status === 'WARNING'
              ? 'bg-amber-50/70 border-amber-200 dark:bg-amber-950/20'
              : 'bg-muted/30 border-border/50'
          )}>
            <div className="text-[11px] font-medium text-muted-foreground flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <MapPin size={12} className="text-orange-600" />
                Pos Sungai Desa C
              </span>
              <span className={cn(
                'text-[10px] font-bold px-1.5 py-0.2 rounded font-mono',
                estC.status === 'DANGER' ? 'bg-rose-200 text-rose-800' : estC.status === 'WARNING' ? 'bg-amber-200 text-amber-800' : 'bg-emerald-100 text-emerald-800'
              )}>
                {estC.status}
              </span>
            </div>
            <div className="mt-2 space-y-1">
              <span className="text-sm font-bold font-mono text-foreground block">
                {estC.isSpilling ? estC.timeToReachVillageLabel : estC.timeToSpillLabel}
              </span>
              <p className="text-[10px] text-muted-foreground font-mono">
                {estC.isSpilling
                  ? `Luapan di daratan: +${estC.waterLevelAboveLandCm} cm (V=${estC.overlandFlowVelocityCmPerSec} cm/s)`
                  : `Sisa tebing daratan: ${estC.remainingDistanceToLandCm} cm (Batas: 20 cm)`}
              </p>
              <div className="pt-1">
                <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono">
                  <span>Jalar ke Pemukiman (1 km):</span>
                  <span>{Math.round((estC.floodFrontReachCm / estC.villageDistanceCm) * 100)}%</span>
                </div>
                <Progress value={(estC.floodFrontReachCm / estC.villageDistanceCm) * 100} className="h-1 bg-muted mt-0.5" />
              </div>
            </div>
          </div>

          {/* Waktu Rambat Antar Desa */}
          <div className="p-3 rounded-lg bg-muted/30 border border-border/50 flex flex-col justify-between">
            <div>
              <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
                <Clock size={12} className="text-indigo-600" />
                Rambat Sungai Antar-Pos
              </span>
              <div className="mt-2 space-y-1">
                <span className="text-xs font-semibold font-mono text-foreground block">
                  Pos A → Pos B: {travelAToB.label}
                </span>
                <span className="text-xs font-semibold font-mono text-foreground block">
                  Pos B → Pos C: {travelBToC.label}
                </span>
              </div>
            </div>
            <div className="pt-2 border-t border-border/50 mt-2">
              <p className="text-[10px] text-muted-foreground font-mono">
                Jarak Antar-Sensor: 5 km (L={dist12}cm, {dist23}cm)
              </p>
              <p className="text-[10px] text-muted-foreground font-mono">
                Jarak Sungai ke Desa: 1 km (100 cm maket)
              </p>
            </div>
          </div>
        </div>

        {/* Alur Visual Perambatan Sungai Antar-Desa */}
        <div className="p-4 rounded-xl bg-slate-50/80 dark:bg-muted/20 border border-border/60 space-y-3">
          <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <Waves size={13} className="text-sky-500" />
              Alur Perambatan Aliran Sungai di Wilayah (Antar-Desa 5 km · Sungai ke Pemukiman 1 km)
            </span>
            <span className="font-mono text-[11px]">Batas Daratan: &le; 20 cm</span>
          </div>

          {/* Diagram Alur 3 Titik Pos Desa */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-center">
            {/* Desa A */}
            <div className="p-3 rounded-lg bg-white dark:bg-card border border-border/80 shadow-2xs text-center space-y-1.5">
              <div className="flex items-center justify-center gap-1.5">
                <span className={cn('w-2 h-2 rounded-full', estA.status === 'DANGER' ? 'bg-rose-500 animate-pulse' : estA.status === 'WARNING' ? 'bg-amber-500' : 'bg-emerald-500')} />
                <span className="text-xs font-bold text-foreground">Desa A (Pos Pantau 1)</span>
              </div>
              <p className="text-[11px] font-mono text-slate-600 dark:text-muted-foreground">
                Tinggi Air: {s1Lvl.toFixed(1)} cm · Jarak: {distA.toFixed(1)} cm
              </p>
              <Badge variant={estA.status === 'DANGER' ? 'danger' : estA.status === 'WARNING' ? 'warning' : 'outline'} className="text-[10px] py-0">
                {estA.isSpilling ? estA.timeToReachVillageLabel : estA.timeToSpillLabel}
              </Badge>
              <p className="text-[10px] text-muted-foreground font-mono">
                {estA.isSpilling ? `Menjalar ${estA.floodFrontReachCm} cm / 100 cm` : `Sisa ${estA.remainingDistanceToLandCm} cm ke daratan`}
              </p>
            </div>

            {/* Desa B */}
            <div className="p-3 rounded-lg bg-white dark:bg-card border border-border/80 shadow-2xs text-center space-y-1.5">
              <div className="flex items-center justify-center gap-1.5">
                <span className={cn('w-2 h-2 rounded-full', estB.status === 'DANGER' ? 'bg-rose-500 animate-pulse' : estB.status === 'WARNING' ? 'bg-amber-500' : 'bg-emerald-500')} />
                <span className="text-xs font-bold text-foreground">Desa B (Pos Pantau 2)</span>
              </div>
              <p className="text-[11px] font-mono text-slate-600 dark:text-muted-foreground">
                Tinggi Air: {s2Lvl.toFixed(1)} cm · Jarak: {distB.toFixed(1)} cm
              </p>
              <Badge variant={estB.status === 'DANGER' ? 'danger' : estB.status === 'WARNING' ? 'warning' : 'outline'} className="text-[10px] py-0">
                {estB.isSpilling ? estB.timeToReachVillageLabel : estB.timeToSpillLabel}
              </Badge>
              <p className="text-[10px] text-muted-foreground font-mono">
                {estB.isSpilling ? `Menjalar ${estB.floodFrontReachCm} cm / 100 cm` : `Sisa ${estB.remainingDistanceToLandCm} cm ke daratan`}
              </p>
            </div>

            {/* Desa C */}
            <div className="p-3 rounded-lg bg-white dark:bg-card border border-border/80 shadow-2xs text-center space-y-1.5">
              <div className="flex items-center justify-center gap-1.5">
                <span className={cn('w-2 h-2 rounded-full', estC.status === 'DANGER' ? 'bg-rose-500 animate-pulse' : estC.status === 'WARNING' ? 'bg-amber-500' : 'bg-emerald-500')} />
                <span className="text-xs font-bold text-foreground">Desa C (Pos Pantau 3)</span>
              </div>
              <p className="text-[11px] font-mono text-slate-600 dark:text-muted-foreground">
                Tinggi Air: {s3Lvl.toFixed(1)} cm · Jarak: {distC.toFixed(1)} cm
              </p>
              <Badge variant={estC.status === 'DANGER' ? 'danger' : estC.status === 'WARNING' ? 'warning' : 'outline'} className="text-[10px] py-0">
                {estC.isSpilling ? estC.timeToReachVillageLabel : estC.timeToSpillLabel}
              </Badge>
              <p className="text-[10px] text-muted-foreground font-mono">
                {estC.isSpilling ? `Menjalar ${estC.floodFrontReachCm} cm / 100 cm` : `Sisa ${estC.remainingDistanceToLandCm} cm ke daratan`}
              </p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// components/SpatialRunoutPanel.tsx — 3-Sensor Flood Wave Velocity & Runout (Shadcn UI)
// ─────────────────────────────────────────────────────────────────────────────
'use client';

import { Wind, ArrowRight, Waves, MapPin, Gauge } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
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

  const badgeVariant = isDangerSpread
    ? 'danger'
    : isSpilling
    ? 'warning'
    : 'success';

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
                  Propagasi Kecepatan Luapan Datar 3-Sensor
                </CardTitle>
                <Badge variant={badgeVariant} className="font-mono text-[10px] px-2 py-0">
                  {reachStatus}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Estimasi hidraulika kecepatan Manning saat air melimpas melewati sekat wadah (S1→S2→S3)
              </p>
            </div>
          </div>

          {sp && sp.observedCelerityCmPerSec > 0 && (
            <Badge variant="outline" className="gap-1.5 px-2 py-0.5 text-xs font-mono font-medium text-muted-foreground border-border">
              <Gauge size={12} />
              Obs S1→S2: {sp.observedCelerityCmPerSec.toFixed(1)} cm/s
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardContent className="p-4 sm:p-5 pt-0 space-y-4">
        {/* Key Spatial Metrics Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-3 rounded-lg bg-muted/30 border border-border/50">
            <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
              <Wind size={12} className="text-sky-600" />
              Kecepatan Aliran (Manning)
            </span>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-xl font-bold font-mono text-foreground">
                {velocityCmS.toFixed(1)}
              </span>
              <span className="text-xs text-muted-foreground">cm/dtk</span>
              <span className="text-[11px] text-muted-foreground font-mono ml-1">
                ({velocityMS.toFixed(2)} m/s)
              </span>
            </div>
            <p className="text-[10px] text-muted-foreground mt-0.5">
              Slope S={config?.channelSlope ?? 0.008} · n={config?.manningN ?? 0.025}
            </p>
          </div>

          <div className="p-3 rounded-lg bg-muted/30 border border-border/50">
            <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
              <ArrowRight size={12} className="text-emerald-600" />
              Radius Jangkauan Luapan
            </span>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-xl font-bold font-mono text-foreground">
                {runoutCm.toFixed(1)}
              </span>
              <span className="text-xs text-muted-foreground">cm</span>
              <span className="text-[11px] text-muted-foreground font-mono ml-1">
                ({(sp?.estimatedRunoutMeters ?? runoutCm / 100).toFixed(2)} m)
              </span>
            </div>
            <p className="text-[10px] text-muted-foreground mt-0.5">
              Batas bentang akuarium: {totalSpan} cm
            </p>
          </div>

          <div className="p-3 rounded-lg bg-muted/30 border border-border/50">
            <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
              <MapPin size={12} className="text-amber-600" />
              Perkiraan Tiba S2 (Pelimpah)
            </span>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-base font-bold font-mono text-foreground">
                {sp?.etaS2Label ?? 'Aman (Belum Meluap)'}
              </span>
            </div>
            <p className="text-[10px] text-muted-foreground mt-0.5">
              Jarak S1 ke S2: {dist12} cm
            </p>
          </div>

          <div className="p-3 rounded-lg bg-muted/30 border border-border/50">
            <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
              <MapPin size={12} className="text-rose-600" />
              Perkiraan Tiba S3 (Dataran Hilir)
            </span>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-base font-bold font-mono text-foreground">
                {sp?.etaS3Label ?? 'Terkendali'}
              </span>
            </div>
            <p className="text-[10px] text-muted-foreground mt-0.5">
              Jarak S2 ke S3: {dist23} cm
            </p>
          </div>
        </div>

        {/* Spatial Spread Progress Bar with Shadcn Progress Component */}
        <div className="space-y-2 pt-1">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-sky-500" />
              Titik S1 (Hulu: {s1Lvl.toFixed(1)} cm)
            </span>
            <span className="flex items-center gap-1.5" style={{ marginLeft: `${s2MarkerPct * 0.3}%` }}>
              <span className="w-2 h-2 rounded-full bg-teal-500" />
              Titik S2 (Pelimpah: {s2Lvl.toFixed(1)} cm)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-rose-500" />
              Titik S3 (Hilir: {s3Lvl.toFixed(1)} cm)
            </span>
          </div>

          <div className="relative">
            <Progress value={runoutPct} className="h-3" />
            {/* S2 Divider Pin */}
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-slate-400/80 z-10"
              style={{ left: `${s2MarkerPct}%` }}
              title={`Posisi Sensor S2 (${dist12} cm)`}
            />
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
            <span>0 cm</span>
            <span style={{ marginLeft: `${s2MarkerPct * 0.2}%` }}>Sekat S2: {dist12} cm</span>
            <span>Ujung Hilir: {totalSpan} cm</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

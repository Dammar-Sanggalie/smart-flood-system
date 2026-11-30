// ──────────────────────────────────────────────────
// components/WaterLevelChart.tsx — 3-Zone Hydrograph & LSTM Forecast
// ──────────────────────────────────────────────────
'use client';

import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import { BrainCircuit, TrendingUp, TrendingDown, Minus, Clock } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatTime } from '@/lib/utils';
import type { ForecastResponse, SensorReading } from '@/types';

interface WaterLevelChartProps {
  history: SensorReading[];
  forecast?: ForecastResponse | null;
  warnThreshold?: number;
  dangerThreshold?: number;
  tankDepthCm?: number;
  heightClass?: string;
}

interface ChartPoint {
  time: string;
  waterLevel: number | null;
  s2Level: number | null;
  s3Level: number | null;
  predictedLevel: number | null;
  predictedS3: number | null;
  ciRange: [number, number] | null;
}

function CustomTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ name: string; value: number | [number, number] | null; color: string }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  const visible = payload.filter((p) => p.value !== null && p.value !== undefined);
  if (visible.length === 0) return null;

  return (
    <div className="bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-lg p-3 shadow-lg text-xs space-y-1.5 min-w-[180px]">
      <div className="flex items-center justify-between border-b border-slate-100 pb-1.5 text-slate-400 font-mono text-[10px]">
        <span>WAKTU</span>
        <span className="font-semibold text-slate-700">{label}</span>
      </div>
      {visible.map((p) => {
        const isRange = Array.isArray(p.value);
        const displayVal = isRange
          ? `${(p.value as [number, number])[0].toFixed(1)}–${(p.value as [number, number])[1].toFixed(1)}`
          : typeof p.value === 'number'
          ? p.value.toFixed(1)
          : String(p.value);

        return (
          <div key={p.name} className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-1.5">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: p.color || '#7c3aed' }}
              />
              <span className="text-slate-500">{p.name}</span>
            </div>
            <span className="font-mono font-bold text-slate-900">
              {displayVal}
              <span className="text-[10px] text-slate-400 font-normal ml-0.5">cm</span>
            </span>
          </div>
        );
      })}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center h-52 text-center px-4 bg-slate-50/50 rounded-lg border border-dashed border-slate-200">
      <p className="text-slate-600 text-sm font-semibold">Belum Ada Data Masuk</p>
      <p className="text-slate-400 text-xs mt-1 max-w-xs">
        Grafik riwayat 3 sensor dan proyeksi LSTM akan muncul otomatis saat data diterima.
      </p>
    </div>
  );
}

export default function WaterLevelChart({
  history,
  forecast,
  warnThreshold = 60,
  dangerThreshold = 80,
  tankDepthCm = 100,
  heightClass = 'h-64 sm:h-72',
}: WaterLevelChartProps) {
  const depth = tankDepthCm > 0 ? tankDepthCm : 100;
  const warnCm = (warnThreshold / 100) * depth;
  const dangerCm = (dangerThreshold / 100) * depth;

  const actualPoints: ChartPoint[] = [...history]
    .slice(0, 30)
    .reverse()
    .filter((r) => r.sensorValid)
    .map((r) => ({
      time: formatTime(r.timestamp),
      waterLevel: Number((r.waterLevelS1Cm || r.waterLevelCm).toFixed(1)),
      s2Level: Number((r.waterLevelS2Cm ?? 0).toFixed(1)),
      s3Level: Number((r.waterLevelS3Cm ?? 0).toFixed(1)),
      predictedLevel: null,
      predictedS3: null,
      ciRange: null,
    }));

  const chartData: ChartPoint[] = [...actualPoints];
  if (forecast?.points?.length) {
    if (chartData.length > 0) {
      const last = chartData[chartData.length - 1];
      if (last.waterLevel !== null) {
        last.predictedLevel = last.waterLevel;
        last.predictedS3 = last.s3Level;
        last.ciRange = [last.waterLevel, last.waterLevel];
      }
    }
    for (const fp of forecast.points) {
      chartData.push({
        time: fp.timeLabel,
        waterLevel: null,
        s2Level: null,
        s3Level: null,
        predictedLevel: fp.predictedLevelCm,
        predictedS3: fp.predictedS3Cm ?? null,
        ciRange: [fp.lower95Cm, fp.upper95Cm],
      });
    }
  }

  const TrendIcon =
    forecast?.trendDirection === 'RISING'
      ? TrendingUp
      : forecast?.trendDirection === 'FALLING'
      ? TrendingDown
      : Minus;

  const trendBadgeColor =
    forecast?.trendDirection === 'RISING'
      ? 'bg-amber-50 text-amber-800 border-amber-200'
      : forecast?.trendDirection === 'FALLING'
      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
      : 'bg-slate-50 text-slate-700 border-slate-200';

  return (
    <Card className="border-border/70 p-4 sm:p-5 shadow-xs flex flex-col justify-between h-full">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 mb-3 flex-wrap">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-sm font-semibold text-foreground tracking-tight">
              Grafik Ketinggian Air 3-Sensor &amp; Prediksi LSTM
            </h2>
            <Badge variant="outline" className="text-[10px] font-mono text-muted-foreground border-border py-0">
              {actualPoints.length} riwayat · {forecast?.points?.length ?? 0} prediksi
            </Badge>
            {forecast && (
              <Badge variant="secondary" className="gap-1 text-[10px] font-mono py-0 text-violet-700 bg-violet-50 border border-violet-200">
                <BrainCircuit size={11} />
                RMSE {forecast.testRmse.toFixed(2)} cm
              </Badge>
            )}
          </div>
          <p className="text-[11px] text-muted-foreground font-medium mt-0.5">
            Sungai Desa A (biru) · Sungai Desa B (teal) · Sungai Desa C (jingga) + Prediksi LSTM (ungu)
          </p>
        </div>

        {/* Legend */}
        <div className="hidden xl:flex items-center gap-2.5 text-[11px] font-medium text-muted-foreground">
          <div className="flex items-center gap-1">
            <span className="w-2.5 h-0.5 bg-sky-600 rounded-full" />
            <span>Desa A</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2.5 h-0.5 bg-teal-600 rounded-full" />
            <span>Desa B</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2.5 h-0.5 bg-orange-500 rounded-full" />
            <span>Desa C</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-3 border-t-2 border-dashed border-violet-600" />
            <span className="text-violet-700 font-mono">LSTM</span>
          </div>
        </div>
      </div>

      {/* Compact AI Forecast KPI Bar */}
      {forecast && (
        <div className="grid grid-cols-3 gap-2.5 mb-3 p-2 rounded-lg bg-muted/40 border border-border/50 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-mono font-bold ${trendBadgeColor}`}>
              <TrendIcon size={12} />
              {forecast.rateOfRiseCmPerMin >= 0 ? '+' : ''}
              {forecast.rateOfRiseCmPerMin.toFixed(1)} cm/m
            </span>
          </div>
          <div className="text-center">
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground block">
              Prediksi S1 +30 Step
            </span>
            <span className="font-mono font-bold text-violet-700">
              {forecast.horizon30StepCm.toFixed(1)} cm
            </span>
          </div>
          <div className="text-right">
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground flex items-center justify-end gap-1">
              <Clock size={10} />
              ETTF ({dangerCm.toFixed(0)} cm)
            </span>
            <span
              className={`font-mono font-bold ${
                forecast.willFlood ? 'text-rose-600' : 'text-emerald-700'
              }`}
            >
              {forecast.ettfLabel}
            </span>
          </div>
        </div>
      )}

      {chartData.length === 0 ? (
        <EmptyState />
      ) : (
        <div className={`w-full ${heightClass}`}>
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={chartData}
              margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
            >
              <defs>
                <linearGradient id="waterLevelGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0284c7" stopOpacity={0.18} />
                  <stop offset="95%" stopColor="#0284c7" stopOpacity={0.0} />
                </linearGradient>
              </defs>

              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />

              <XAxis
                dataKey="time"
                tick={{ fontSize: 10, fill: '#94a3b8', fontFamily: 'monospace' }}
                tickLine={false}
                axisLine={{ stroke: '#e2e8f0' }}
                minTickGap={22}
                dy={6}
              />
              <YAxis
                domain={[0, Math.max(depth, 100)]}
                tick={{ fontSize: 10, fill: '#94a3b8', fontFamily: 'monospace' }}
                tickLine={false}
                axisLine={false}
                dx={-4}
              />

              <Tooltip content={<CustomTooltip />} />

              <ReferenceLine
                y={warnCm}
                stroke="#d97706"
                strokeDasharray="4 4"
                strokeWidth={1}
              />
              <ReferenceLine
                y={dangerCm}
                stroke="#e11d48"
                strokeDasharray="4 4"
                strokeWidth={1}
              />

              {/* 95% Prediction Confidence Cone */}
              <Area
                type="monotone"
                dataKey="ciRange"
                name="95% CI S1"
                stroke="none"
                fill="#7c3aed"
                fillOpacity={0.14}
                isAnimationActive={false}
              />

              {/* Historical Area Fill */}
              <Area
                type="monotone"
                dataKey="waterLevel"
                name="Sungai Desa A (cm)"
                stroke="none"
                fill="url(#waterLevelGrad)"
                isAnimationActive={false}
              />

              {/* Historical S1 Solid Line */}
              <Line
                type="monotone"
                dataKey="waterLevel"
                name="Sungai Desa A (cm)"
                stroke="#0284c7"
                strokeWidth={2.2}
                dot={false}
                activeDot={{ r: 4, stroke: '#ffffff', strokeWidth: 2, fill: '#0284c7' }}
                isAnimationActive={false}
              />

              {/* Historical S2 Line */}
              <Line
                type="monotone"
                dataKey="s2Level"
                name="Sungai Desa B (cm)"
                stroke="#0d9488"
                strokeWidth={1.8}
                dot={false}
                isAnimationActive={false}
              />

              {/* Historical S3 Line */}
              <Line
                type="monotone"
                dataKey="s3Level"
                name="Sungai Desa C (cm)"
                stroke="#ea580c"
                strokeWidth={1.8}
                dot={false}
                isAnimationActive={false}
              />

              {/* Predicted S3 Line */}
              <Line
                type="monotone"
                dataKey="predictedS3"
                name="Proyeksi S3 (cm)"
                stroke="#f97316"
                strokeWidth={1.6}
                strokeDasharray="4 3"
                dot={false}
                isAnimationActive={false}
              />

              {/* LSTM Forecast S1 Dashed Line */}
              <Line
                type="monotone"
                dataKey="predictedLevel"
                name="Prediksi LSTM S1 (cm)"
                stroke="#7c3aed"
                strokeWidth={2.2}
                strokeDasharray="5 4"
                dot={false}
                activeDot={{ r: 4, stroke: '#ffffff', strokeWidth: 2, fill: '#7c3aed' }}
                isAnimationActive={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}

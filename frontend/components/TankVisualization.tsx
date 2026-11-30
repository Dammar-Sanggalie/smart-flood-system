// ──────────────────────────────────────────────────
// components/TankVisualization.tsx — Error-Protected 3D Digital Twin
// ──────────────────────────────────────────────────
'use client';

import dynamic from 'next/dynamic';
import React, { useState, useCallback } from 'react';
import { RotateCcw, AlertTriangle, Clock, Compass, Layers } from 'lucide-react';
import StatusBadge from './StatusBadge';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { ForecastResponse, SensorReading, TankConfig, WaterStatus } from '@/types';

const TankScene = dynamic(() => import('./TankScene'), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center h-full text-slate-400 text-sm">
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 border-2 border-slate-200 border-t-sky-600 rounded-full animate-spin" />
        <span className="text-xs font-medium text-slate-500">Memuat Kembar Digital 3D…</span>
      </div>
    </div>
  ),
});

class SceneErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center h-full p-6 text-center text-slate-500">
          <AlertTriangle size={24} className="text-amber-500 mb-2" />
          <p className="text-sm font-semibold text-slate-800">Tampilan 3D WebGL Tidak Didukung Browser Ini</p>
          <p className="text-xs text-slate-500 mt-1 max-w-xs">
            Gunakan grafik hidrograf dan angka sensor 3-zona di panel sebelahnya untuk pemantauan live.
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}

interface TankVisualizationProps {
  reading: SensorReading | null;
  forecast?: ForecastResponse | null;
  config: TankConfig | null;
}

const DEFAULT_CONFIG: TankConfig = {
  lengthCm: 100,
  widthCm: 50,
  depthCm: 100,
  sensorHeightCm: 100,
  warnThresholdPercent: 60,
  dangerThresholdPercent: 80,
  staleTimeoutSeconds: 30,
};

export default function TankVisualization({
  reading,
  forecast,
  config,
}: TankVisualizationProps) {
  const [resetKey, setResetKey] = useState(0);

  const tankConfig = config ?? DEFAULT_CONFIG;
  const sensorValid = reading?.sensorValid ?? false;
  const isStale = reading?.isStale ?? false;
  const fillPercentage = sensorValid && !isStale ? (reading?.fillPercentage ?? 0) : 0;
  const waterLevelCm = sensorValid && !isStale ? (reading?.waterLevelS1Cm ?? reading?.waterLevelCm ?? 0) : 0;
  const waterLevelS2Cm = sensorValid && !isStale ? (reading?.waterLevelS2Cm ?? 0) : 0;
  const waterLevelS3Cm = sensorValid && !isStale ? (reading?.waterLevelS3Cm ?? 0) : 0;
  const spilloverActive = reading?.spilloverActive ?? false;
  const distanceCm = reading?.distanceCm ?? 0;
  const status: WaterStatus = reading?.calculatedStatus ?? 'UNKNOWN';

  const handleReset = useCallback(() => {
    setResetKey((k) => k + 1);
  }, []);

  return (
    <Card className="border-border/70 shadow-xs overflow-hidden flex flex-col h-full">
      {/* Header Bar */}
      <div className="flex items-center justify-between px-4 sm:px-5 py-3 border-b border-border/70">
        <div className="flex items-center gap-2.5">
          <div className="w-2 h-2 rounded-full bg-sky-500" />
          <h2 className="text-sm font-semibold text-foreground tracking-tight">
            Kembar Digital 3D (3 Pos Pantau Sungai)
          </h2>
          {reading && (
            <StatusBadge
              status={isStale ? 'INVALID' : status}
              isStale={isStale}
              size="sm"
            />
          )}
        </div>

        <div className="flex items-center gap-2">
          {config && (
            <Badge variant="outline" className="hidden sm:flex items-center gap-1.5 px-2 py-0.5 text-[11px] font-mono text-muted-foreground border-border">
              <Layers size={11} />
              <span>{config.lengthCm}×{config.widthCm}×{config.depthCm} cm</span>
            </Badge>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={handleReset}
            title="Kembalikan Sudut Kamera 3D"
            className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground gap-1"
          >
            <RotateCcw size={12} />
            <span className="hidden sm:inline">Reset Sudut</span>
          </Button>
        </div>
      </div>

      {/* 3D Canvas Container */}
      <div className="relative flex-1 w-full min-h-[420px] sm:min-h-[450px] bg-[#fbfcfd]">
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.35]"
          style={{
            backgroundImage: `radial-gradient(#cbd5e1 1px, transparent 1px)`,
            backgroundSize: '24px 24px',
          }}
        />

        <div key={resetKey} className="w-full h-full relative z-10">
          <SceneErrorBoundary>
            <TankScene
              distanceCm={distanceCm}
              waterLevelCm={waterLevelCm}
              waterLevelS2Cm={waterLevelS2Cm}
              waterLevelS3Cm={waterLevelS3Cm}
              fillPercentage={fillPercentage}
              spilloverActive={spilloverActive}
              estimatedRunoutCm={forecast?.spatial?.estimatedRunoutCm}
              totalReachCm={forecast?.spatial?.totalReachCm}
              tankConfig={tankConfig}
              sensorValid={sensorValid}
              isStale={isStale}
              status={status}
            />
          </SceneErrorBoundary>
        </div>

        {/* Live HUD Floating Card (Top Left) */}
        {reading && sensorValid && !isStale && (
          <div className="absolute top-3 left-3 z-20 bg-white/95 backdrop-blur-md rounded-lg px-3 py-2 border border-slate-200/80 shadow-xs flex items-center gap-3">
            <div>
              <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-500">
                Pos Desa A {(reading.activeSensor ?? 1) === 1 ? '●' : ''}
              </p>
              <p className="text-sm font-bold font-mono text-slate-900">
                {waterLevelCm.toFixed(1)} <span className="text-xs font-normal text-slate-500">cm</span>
              </p>
            </div>
            <div className="w-[1px] h-6 bg-slate-200" />
            <div>
              <p className="text-[10px] uppercase tracking-wider font-semibold text-teal-600">
                Pos Desa B {reading.activeSensor === 2 ? '●' : ''}
              </p>
              <p className="text-sm font-bold font-mono text-teal-700">
                {waterLevelS2Cm.toFixed(1)} <span className="text-xs font-normal text-slate-500">cm</span>
              </p>
            </div>
            <div className="w-[1px] h-6 bg-slate-200" />
            <div>
              <p className="text-[10px] uppercase tracking-wider font-semibold text-amber-600">
                Pos Desa C {reading.activeSensor === 3 ? '●' : ''}
              </p>
              <p className="text-sm font-bold font-mono text-amber-700">
                {waterLevelS3Cm.toFixed(1)} <span className="text-xs font-normal text-slate-500">cm</span>
              </p>
            </div>
          </div>
        )}

        {/* Drag Hint (Top Right) */}
        <div className="absolute top-3 right-3 z-20 pointer-events-none text-[11px] text-slate-400 font-medium flex items-center gap-1.5 bg-white/85 backdrop-blur-xs px-2.5 py-1 rounded-md border border-slate-200/60">
          <Compass size={12} className="text-slate-400" />
          <span>Putar & Zoom</span>
        </div>

        {/* Waiting State Overlay */}
        {!reading && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-white/85 backdrop-blur-xs">
            <div className="text-center space-y-1.5 p-6 bg-white rounded-xl border border-slate-200 shadow-sm max-w-xs">
              <div className="text-slate-900 text-sm font-semibold">
                Menunggu Data Perangkat ESP32
              </div>
              <div className="text-slate-500 text-xs">
                Visualisasi 3D otomatis aktif begitu paket pertama tiba dari alat atau mode demo dinyalakan.
              </div>
            </div>
          </div>
        )}

        {/* Sensor Invalid Overlay */}
        {reading && !sensorValid && !isStale && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-white/85 backdrop-blur-xs">
            <div className="flex flex-col items-center gap-2 p-5 bg-white rounded-xl border border-amber-200 shadow-sm text-center max-w-xs">
              <AlertTriangle size={24} className="text-amber-500" />
              <span className="text-slate-900 font-semibold text-sm">
                Sensor Utama S1 Tidak Terbaca
              </span>
              <span className="text-slate-500 text-xs">
                Periksa kabel TRIG/ECHO HC-SR04 (GPIO 5 & 18) serta catu daya 5V pada perangkat.
              </span>
            </div>
          </div>
        )}

        {/* Stale Data Overlay */}
        {reading && isStale && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-white/85 backdrop-blur-xs">
            <div className="flex flex-col items-center gap-2 p-5 bg-white rounded-xl border border-amber-200 shadow-sm text-center max-w-xs">
              <Clock size={24} className="text-amber-600" />
              <span className="text-slate-900 font-semibold text-sm">
                Koneksi Alat Terhenti Sementara
              </span>
              <span className="text-slate-500 text-xs">
                Belum ada paket data baru melebihi batas timeout watchdog.
              </span>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}

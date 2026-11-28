// ──────────────────────────────────────────────────
// components/DashboardHeader.tsx — Minimalist Modern Header
// ──────────────────────────────────────────────────
'use client';

import { useState } from 'react';
import { Settings, Cpu, Activity, Info, X, Droplets } from 'lucide-react';
import { cn, getMQTTStatusColor, getMQTTDotColor, formatRelativeTime } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { AppMode, MQTTConnectionStatus } from '@/types';

interface DashboardHeaderProps {
  deviceId?: string;
  mqttStatus: MQTTConnectionStatus;
  backendConnected: boolean;
  lastUpdated?: string | null;
  mode: AppMode;
  onSettingsClick: () => void;
}

function BrandLogo() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="w-8 h-8 rounded-md bg-sky-600 text-white flex items-center justify-center shrink-0 shadow-xs">
        <Droplets className="w-4 h-4" />
      </div>

      <div className="flex flex-col">
        <div className="flex items-center gap-2">
          <span className="font-bold text-sm sm:text-base tracking-tight text-foreground">
            SmartFlood <span className="text-sky-600">AI</span>
          </span>
          <Badge variant="outline" className="text-[10px] font-mono py-0 px-1.5 h-4.5 text-muted-foreground border-border">
            3-CHAMBER
          </Badge>
        </div>
        <span className="text-[11px] text-muted-foreground hidden sm:block">
          Monitoring Banjir &amp; Prediksi Luapan Datar Real-Time
        </span>
      </div>
    </div>
  );
}

export default function DashboardHeader({
  deviceId,
  mqttStatus,
  lastUpdated,
  mode,
  onSettingsClick,
}: DashboardHeaderProps) {
  const [showDemoInfo, setShowDemoInfo] = useState(false);
  const mqttDot = getMQTTDotColor(mqttStatus);
  const mqttText = getMQTTStatusColor(mqttStatus);

  return (
    <header className="sticky top-0 z-50 bg-background/95 backdrop-blur-md border-b border-border/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4">
        <BrandLogo />

        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {mode === 'demo' ? (
            <div className="relative">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowDemoInfo((v) => !v)}
                className="h-7 text-xs font-medium border-amber-300/80 bg-amber-50/60 text-amber-800 hover:bg-amber-100/60 gap-1.5 px-2"
                title="Info Simulasi"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                <span>Simulasi</span>
                <Info size={11} className="text-amber-600" />
              </Button>

              {showDemoInfo && (
                <div className="absolute right-0 top-9 w-72 p-3 bg-card border border-border rounded-lg shadow-md z-50 text-xs text-muted-foreground">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-semibold text-foreground text-[11px] uppercase tracking-wider">
                      Mode Simulasi Demo
                    </span>
                    <button
                      onClick={() => setShowDemoInfo(false)}
                      className="text-muted-foreground hover:text-foreground p-0.5"
                    >
                      <X size={12} />
                    </button>
                  </div>
                  <p className="leading-relaxed">
                    Sedang menampilkan data gelombang simulasi. Saat ESP32 fisik mengirim data ke MQTT atau HTTP, sistem otomatis beralih ke live.
                  </p>
                </div>
              )}
            </div>
          ) : (
            <Badge variant="outline" className="gap-1.5 px-2 py-0.5 text-xs font-medium border-emerald-300 bg-emerald-50 text-emerald-800">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>ESP32 Live</span>
            </Badge>
          )}

          {deviceId && (
            <Badge variant="secondary" className="hidden md:flex items-center gap-1.5 px-2 py-0.5 text-xs font-mono text-muted-foreground">
              <Cpu size={12} />
              <span>{deviceId}</span>
            </Badge>
          )}

          <div className="hidden sm:flex items-center gap-1.5 px-2 py-1 rounded-md bg-muted/50 border border-border/60 text-xs">
            <span className={cn('inline-flex rounded-full h-1.5 w-1.5', mqttDot)} />
            <span className={cn('font-medium text-[11px]', mqttText)}>
              {mqttStatus === 'connected'
                ? 'EMQX Terhubung'
                : mqttStatus === 'reconnecting'
                ? 'Menghubungkan...'
                : mqttStatus === 'demo'
                ? 'Demo Active'
                : 'Offline'}
            </span>
          </div>

          {lastUpdated && (
            <div className="hidden lg:flex items-center gap-1 text-[11px] text-muted-foreground">
              <Activity size={11} />
              <span>{formatRelativeTime(lastUpdated)}</span>
            </div>
          )}

          <div className="h-3.5 w-[1px] bg-border hidden sm:block" />

          <Button
            variant="outline"
            size="sm"
            onClick={onSettingsClick}
            className="h-7 gap-1.5 text-xs font-medium border-border/80 px-2.5"
          >
            <Settings size={13} className="text-muted-foreground" />
            <span>Pengaturan</span>
          </Button>
        </div>
      </div>
    </header>
  );
}

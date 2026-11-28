// ──────────────────────────────────────────────────
// app/page.tsx — Clean, Intuitive 3-Tab Telemetry Dashboard
// ──────────────────────────────────────────────────
'use client';

import { useState, useCallback } from 'react';
import {
  Activity,
  BrainCircuit,
  Wrench,
  Droplets,
  AlertCircle,
  ShieldCheck,
  AlertTriangle,
  ShieldAlert,
  HelpCircle,
  Cpu,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTankData } from '@/hooks/useTankData';

import DashboardHeader from '@/components/DashboardHeader';
import MetricGrid from '@/components/MetricGrid';
import TankVisualization from '@/components/TankVisualization';
import WaterLevelChart from '@/components/WaterLevelChart';
import SpatialRunoutPanel from '@/components/SpatialRunoutPanel';
import AISitrepConsole from '@/components/AISitrepConsole';
import HardwareConnectionPanel from '@/components/HardwareConnectionPanel';
import ConnectionStatus from '@/components/ConnectionStatus';
import ActivityLog from '@/components/ActivityLog';
import TankConfigForm from '@/components/TankConfigForm';
import LoadingState from '@/components/LoadingState';
import ErrorState from '@/components/ErrorState';

type ViewMode = 'overview' | 'ai' | 'hardware';

function ExecutiveHeroStatus({
  reading,
  forecast,
  config,
  mode,
  onOpenHardwareTab,
}: {
  reading: ReturnType<typeof useTankData>['reading'];
  forecast: ReturnType<typeof useTankData>['forecast'];
  config: ReturnType<typeof useTankData>['config'];
  mode: ReturnType<typeof useTankData>['mode'];
  onOpenHardwareTab: () => void;
}) {
  const isInvalid = !reading || !reading.sensorValid;
  const isStale = reading?.isStale ?? false;
  const status = reading?.calculatedStatus ?? 'UNKNOWN';
  const fillPct = reading?.fillPercentage ?? 0;
  const waterLevel = reading ? (reading.waterLevelS1Cm || reading.waterLevelCm) : 0;

  const statusData = {
    SAFE: {
      title: 'Kondisi Aman — Terkendali',
      desc: `Air di Hulu S1 (${waterLevel.toFixed(1)} cm) berada di bawah batas waspada (${config?.warnThresholdPercent ?? 60}%).`,
      badgeBg: 'bg-emerald-50 border-emerald-200 text-emerald-800',
      dotBg: 'bg-emerald-500',
      icon: ShieldCheck,
      iconColor: 'text-emerald-600',
      gradient: 'from-emerald-500 to-teal-600',
    },
    WARNING: {
      title: 'Waspada / Siaga 2 — Air Meningkat',
      desc: `Air melampaui batas siaga (${config?.warnThresholdPercent ?? 60}%) atau mulai masuk Pelimpah S2 (${(reading?.waterLevelS2Cm ?? 0).toFixed(1)} cm).`,
      badgeBg: 'bg-amber-50 border-amber-200 text-amber-800',
      dotBg: 'bg-amber-500',
      icon: AlertTriangle,
      iconColor: 'text-amber-600',
      gradient: 'from-amber-400 to-amber-600',
    },
    DANGER: {
      title: 'Bahaya Siaga 1 — Evakuasi & Sirine Aktif!',
      desc: `Air Hulu (${waterLevel.toFixed(1)} cm) atau genangan Hilir S3 (${(reading?.waterLevelS3Cm ?? 0).toFixed(1)} cm) telah melewati batas kritis!`,
      badgeBg: 'bg-rose-50 border-rose-200 text-rose-800 animate-pulse',
      dotBg: 'bg-rose-600',
      icon: ShieldAlert,
      iconColor: 'text-rose-600',
      gradient: 'from-rose-500 to-red-700',
    },
    INVALID: {
      title: 'Sensor Utama Perlu Pemeriksaan',
      desc: 'Bacaan sensor S1 di luar batas fisik atau kabel echo belum tersambung.',
      badgeBg: 'bg-amber-50 border-amber-200 text-amber-800',
      dotBg: 'bg-amber-500',
      icon: HelpCircle,
      iconColor: 'text-amber-600',
      gradient: 'from-slate-400 to-slate-600',
    },
    UNKNOWN: {
      title: 'Menunggu Data Perangkat ESP32',
      desc: 'Hubungkan alat ESP32 atau aktifkan Simulasi Demo pada tab Koneksi Alat.',
      badgeBg: 'bg-slate-100 border-slate-200 text-slate-700',
      dotBg: 'bg-slate-400',
      icon: HelpCircle,
      iconColor: 'text-slate-500',
      gradient: 'from-slate-400 to-slate-600',
    },
  };

  const current =
    isStale
      ? {
          title: 'Koneksi Alat Terhenti (Watchdog)',
          desc: 'Belum ada paket data baru diterima dalam batas waktu timeout.',
          badgeBg: 'bg-amber-50 border-amber-200 text-amber-800',
          dotBg: 'bg-amber-500',
          icon: AlertTriangle,
          iconColor: 'text-amber-600',
          gradient: 'from-amber-400 to-amber-600',
        }
      : statusData[status] ?? statusData.UNKNOWN;

  const StatusIcon = current.icon;
  const sp = forecast?.spatial;

  return (
    <div className="relative bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-soft overflow-hidden space-y-4">
      <div className="absolute -right-16 -top-16 w-64 h-64 bg-sky-100/40 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="flex items-start gap-4 min-w-0">
          <div className={cn('w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-sm border', current.badgeBg)}>
            <StatusIcon size={24} className={current.iconColor} />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span className={cn('inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold font-mono tracking-wide border', current.badgeBg)}>
                <span className={cn('w-2 h-2 rounded-full', current.dotBg)} />
                {isStale ? 'TERPUTUS' : isInvalid ? 'ERROR' : status === 'SAFE' ? 'AMAN' : status === 'WARNING' ? 'SIAGA' : 'BAHAYA'}
              </span>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
                {current.title}
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-2xl">
              {current.desc}
            </p>
            {mode === 'demo' && (
              <button
                onClick={onOpenHardwareTab}
                className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 hover:text-sky-900 underline underline-offset-2 cursor-pointer"
              >
                <Cpu size={13} />
                <span>Punya alat ESP32 fisik? Klik di sini untuk menyambungkannya →</span>
              </button>
            )}
          </div>
        </div>

        {reading && !isInvalid && !isStale && (
          <div className="flex items-center gap-5 shrink-0 pt-3 md:pt-0 border-t md:border-t-0 border-slate-100">
            <div className="text-right">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Hulu S1
              </span>
              <span className="font-mono text-2xl sm:text-3xl font-extrabold text-slate-900">
                {waterLevel.toFixed(1)}{' '}
                <span className="text-xs font-bold text-slate-400 font-sans">cm</span>
              </span>
            </div>

            <div className="w-[1px] h-10 bg-slate-200 hidden sm:block" />

            <div className="text-right min-w-[90px]">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Kecepatan Datar
              </span>
              <span className="font-mono text-2xl sm:text-3xl font-extrabold text-sky-600">
                {(sp?.waveVelocityCmPerSec ?? 0).toFixed(1)}
                <span className="text-xs font-bold text-slate-400 font-sans ml-1">cm/s</span>
              </span>
            </div>
          </div>
        )}
      </div>

      {reading && !isInvalid && !isStale && (
        <div className="pt-3 border-t border-slate-100/80">
          <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 mb-1.5">
            <span>Kapasitas Tangki Utama (S1)</span>
            <span className="font-bold text-slate-700">{fillPct.toFixed(1)}% Terisi</span>
          </div>
          <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden p-[1px]">
            <div
              className={cn('h-full rounded-full transition-all duration-700 bg-gradient-to-r', current.gradient)}
              style={{ width: `${Math.min(Math.max(fillPct, 0), 100)}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

function ViewModeTabs({
  activeTab,
  onSelectTab,
}: {
  activeTab: ViewMode;
  onSelectTab: (tab: ViewMode) => void;
}) {
  const tabs: { id: ViewMode; label: string; icon: React.ElementType }[] = [
    { id: 'overview', label: 'Ringkasan Live', icon: Activity },
    { id: 'ai', label: 'Laporan BNPB & Tanya AI', icon: BrainCircuit },
    { id: 'hardware', label: 'Koneksi Alat ESP32 & Kalibrasi', icon: Wrench },
  ];

  return (
    <div className="flex items-center gap-1.5 p-1 bg-slate-200/70 rounded-xl overflow-x-auto w-full sm:w-auto self-start shadow-inner">
      {tabs.map((t) => {
        const Icon = t.icon;
        const isActive = activeTab === t.id;
        return (
          <button
            key={t.id}
            onClick={() => onSelectTab(t.id)}
            className={cn(
              'flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold tracking-tight transition-all duration-150 whitespace-nowrap cursor-pointer',
              isActive
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/40',
            )}
          >
            <Icon size={14} className={isActive ? 'text-sky-600' : 'text-slate-400'} />
            <span>{t.label}</span>
          </button>
        );
      })}
    </div>
  );
}

function WaitingBanner({ onOpenHardware }: { onOpenHardware: () => void }) {
  return (
    <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-8 sm:p-10 text-center shadow-soft space-y-3">
      <div className="w-12 h-12 mx-auto rounded-2xl bg-sky-50 border border-sky-100 flex items-center justify-center">
        <Droplets size={24} className="text-sky-600" />
      </div>
      <h3 className="text-slate-900 font-bold text-base">
        Menunggu Data Pertama dari ESP32
      </h3>
      <p className="text-slate-500 text-xs sm:text-sm max-w-md mx-auto leading-relaxed">
        Colokkan catu daya ESP32 di jaringan Wi-Fi yang sama, atau buka menu koneksi untuk menyalin URL endpoint dan menyalakan Simulasi Demo.
      </p>
      <button
        onClick={onOpenHardware}
        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold transition-colors cursor-pointer"
      >
        <Cpu size={14} />
        <span>Buka Panduan Koneksi ESP32</span>
      </button>
    </div>
  );
}

export default function DashboardPage() {
  const {
    reading,
    forecast,
    config,
    status,
    networkInfo,
    history,
    activityLog,
    sseStatus,
    isLoading,
    error,
    mode,
    mqttStatus,
    updateConfig,
    setOperatingMode,
    clearActivityLog,
  } = useTankData();

  const [activeTab, setActiveTab] = useState<ViewMode>('overview');

  const handleRetry = useCallback(() => {
    window.location.reload();
  }, []);

  const handleOpenHardware = useCallback(() => {
    setActiveTab('hardware');
    setTimeout(() => {
      document.getElementById('hardware-panel')?.scrollIntoView({ behavior: 'smooth' });
    }, 80);
  }, []);

  if (isLoading && !reading && !config) {
    return (
      <div className="min-h-screen bg-[#f8fafc]">
        <LoadingState message="Menghubungkan ke server SmartFlood…" />
      </div>
    );
  }

  if (error && !reading && !config) {
    return (
      <div className="min-h-screen bg-[#f8fafc]">
        <ErrorState
          message={error}
          onRetry={handleRetry}
          hint="Pastikan server backend Go sedang berjalan di port 8080 (jalankan ./run.sh atau go run ./cmd/server/main.go)."
        />
      </div>
    );
  }

  const backendConnected = status?.backendStatus === 'ok' || sseStatus === 'connected';
  const lastMessageAt = status?.lastMessageAt ?? reading?.receivedAt ?? null;

  return (
    <div className="min-h-screen bg-[#f8fafc] flex flex-col antialiased">
      <DashboardHeader
        deviceId={reading?.deviceId ?? status?.lastReading?.deviceId}
        mqttStatus={mqttStatus}
        backendConnected={backendConnected}
        lastUpdated={reading?.timestamp ?? null}
        mode={mode}
        onSettingsClick={handleOpenHardware}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-8 space-y-6">
        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl px-4 py-3 flex items-center justify-between gap-3 shadow-xs">
            <div className="flex items-center gap-2">
              <AlertCircle size={16} className="text-rose-600 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              onClick={handleRetry}
              className="text-rose-700 hover:text-rose-900 font-bold underline underline-offset-2 shrink-0 cursor-pointer"
            >
              Muat Ulang
            </button>
          </div>
        )}

        {/* Executive Hero Status */}
        <ExecutiveHeroStatus
          reading={reading}
          forecast={forecast}
          config={config}
          mode={mode}
          onOpenHardwareTab={handleOpenHardware}
        />

        {/* Clean 3-Tab Navigation */}
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <ViewModeTabs activeTab={activeTab} onSelectTab={setActiveTab} />
          <span className="text-xs text-slate-400 font-mono hidden md:block">
            {reading?.timestamp ? `Update terakhir: ${new Date(reading.timestamp).toLocaleTimeString('id-ID')}` : 'Menunggu Paket Sensor'}
          </span>
        </div>

        {/* TAB 1: RINGKASAN LIVE */}
        {activeTab === 'overview' && (
          <div className="space-y-6 animate-fade-in">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
              <TankVisualization reading={reading} forecast={forecast} config={config} />
              <WaterLevelChart
                history={history}
                forecast={forecast}
                warnThreshold={config?.warnThresholdPercent}
                dangerThreshold={config?.dangerThresholdPercent}
                tankDepthCm={config?.depthCm}
                heightClass="h-[340px] sm:h-[380px]"
              />
            </div>

            <SpatialRunoutPanel reading={reading} forecast={forecast} config={config} />

            {reading ? (
              <MetricGrid reading={reading} config={config} />
            ) : (
              <WaitingBanner onOpenHardware={handleOpenHardware} />
            )}
          </div>
        )}

        {/* TAB 2: LAPORAN BNPB & TANYA AI */}
        {activeTab === 'ai' && (
          <div className="space-y-6 animate-fade-in">
            <AISitrepConsole reading={reading} forecast={forecast} />
            <SpatialRunoutPanel reading={reading} forecast={forecast} config={config} />
          </div>
        )}

        {/* TAB 3: KONEKSI ALAT ESP32 & KALIBRASI */}
        {activeTab === 'hardware' && (
          <div className="space-y-6 animate-fade-in" id="hardware-panel">
            <HardwareConnectionPanel
              networkInfo={networkInfo}
              mode={mode}
              onSwitchMode={setOperatingMode}
            />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-7 shadow-soft">
                <div className="mb-5 pb-3 border-b border-slate-100">
                  <h3 className="text-sm font-bold text-slate-900">
                    Kalibrasi Ukuran Tangki &amp; Hidraulika 3-Sensor
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Sesuaikan dimensi tangki uji, jarak antar sensor (S1→S2→S3), dan batas siaga/bahaya.
                  </p>
                </div>

                {config ? (
                  <TankConfigForm config={config} onSave={updateConfig} />
                ) : (
                  <div className="text-center py-8 text-slate-400 text-xs">
                    Memuat data konfigurasi…
                  </div>
                )}
              </div>

              <div className="lg:col-span-5 space-y-6">
                <ConnectionStatus
                  mqttStatus={mqttStatus}
                  backendConnected={backendConnected}
                  lastMessageAt={lastMessageAt}
                  sseStatus={sseStatus}
                />

                <ActivityLog entries={activityLog} onClear={clearActivityLog} />
              </div>
            </div>
          </div>
        )}
      </main>

      <footer className="border-t border-slate-200/80 bg-white py-5 px-4 sm:px-6 lg:px-8 mt-auto">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-900">SmartFlood 3-Sensor AI</span>
            <span>—</span>
            <span>Kelompok 3 TI 2024I · Universitas Negeri Surabaya</span>
          </div>
          <div className="flex items-center gap-3 text-[11px] font-mono text-slate-400">
            <span>ESP32 TDMA</span>
            <span>•</span>
            <span>Go + LSTM In-Process</span>
            <span>•</span>
            <span>Manning Hydraulics</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

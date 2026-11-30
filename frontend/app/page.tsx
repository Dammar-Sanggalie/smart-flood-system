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

import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '@/components/ui/accordion';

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
  const s1Lvl = reading ? (reading.waterLevelS1Cm || reading.waterLevelCm) : 0;
  const s2Lvl = reading?.waterLevelS2Cm ?? 0;
  const s3Lvl = reading?.waterLevelS3Cm ?? 0;

  const statusConfig = {
    SAFE: {
      title: 'Status Normal — Terkendali',
      desc: `Ketinggian air di seluruh pos sungai (Desa A, B, C) berada di bawah ambang daratan (${s1Lvl.toFixed(1)} cm). Kondisi aman terkendali.`,
      badgeText: 'AMAN',
      badgeClass: 'border-emerald-300 text-emerald-800 bg-emerald-50/70',
      dotClass: 'bg-emerald-500',
      icon: ShieldCheck,
      iconClass: 'text-emerald-600',
    },
    WARNING: {
      title: 'Status Waspada — Air Naik Mendekati Daratan',
      desc: `Ketinggian air di salah satu pos sungai desa mulai mendekati daratan (zona siaga 21-25 cm). Warga desa dimohon siaga.`,
      badgeText: 'SIAGA',
      badgeClass: 'border-amber-300 text-amber-800 bg-amber-50/70',
      dotClass: 'bg-amber-500',
      icon: AlertTriangle,
      iconClass: 'text-amber-600',
    },
    DANGER: {
      title: 'Status Bahaya — Sirine Aktif & Air Meluap ke Daratan!',
      desc: `Ketinggian air di salah satu sungai desa telah sejajar dengan daratan (<= 20 cm)! Air meluap dan menjalar ke pemukiman warga (jarak 1 km). Sirine dan LED bahaya aktif.`,
      badgeText: 'BAHAYA',
      badgeClass: 'border-rose-400 text-rose-800 bg-rose-50 animate-pulse',
      dotClass: 'bg-rose-500',
      icon: ShieldAlert,
      iconClass: 'text-rose-600',
    },
    INVALID: {
      title: 'Pemeriksaan Sensor Diperlukan',
      desc: 'Sinyal sensor ultrasonik di luar batas jangkauan atau kabel echo terlepas.',
      badgeText: 'ERROR',
      badgeClass: 'border-muted-foreground/30 text-muted-foreground',
      dotClass: 'bg-muted-foreground',
      icon: HelpCircle,
      iconClass: 'text-muted-foreground',
    },
    UNKNOWN: {
      title: 'Menunggu Koneksi ESP32',
      desc: 'Hubungkan perangkat ESP32 ke WiFi atau gunakan mode simulasi demo.',
      badgeText: 'OFFLINE',
      badgeClass: 'text-muted-foreground',
      dotClass: 'bg-muted-foreground',
      icon: HelpCircle,
      iconClass: 'text-muted-foreground',
    },
  };

  const current = isStale
    ? {
        title: 'Koneksi Alat Terputus',
        desc: 'Belum ada paket data baru dalam batas waktu timeout MQTT/HTTP.',
        badgeText: 'TIMEOUT',
        badgeClass: 'border-amber-300 text-amber-800 bg-amber-50',
        dotClass: 'bg-amber-500',
        icon: AlertTriangle,
        iconClass: 'text-amber-600',
      }
    : statusConfig[status] ?? statusConfig.UNKNOWN;

  const StatusIcon = current.icon;

  return (
    <Card className="border-border/70 shadow-xs">
      <CardContent className="p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="p-2.5 rounded-lg bg-muted/60 border border-border/50 shrink-0 mt-0.5">
              <StatusIcon size={20} className={current.iconClass} />
            </div>

            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className={cn('inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs font-semibold font-mono border', current.badgeClass)}>
                  <span className={cn('w-1.5 h-1.5 rounded-full', current.dotClass)} />
                  {current.badgeText}
                </span>
                <h2 className="text-base font-semibold tracking-tight text-foreground">
                  {current.title}
                </h2>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed max-w-2xl">
                {current.desc}
              </p>
            </div>
          </div>

          {/* Minimal Chamber Status Chips */}
          {reading && !isInvalid && !isStale && (
            <div className="flex items-center gap-2.5 flex-wrap shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-border/40">
              <div className="px-2.5 py-1.5 rounded-md bg-muted/40 border border-border/50 text-right min-w-[80px]">
                <span className="text-[10px] font-medium text-muted-foreground block">Pos Desa A</span>
                <span className="font-mono text-sm font-bold text-foreground tabular-nums">
                  {s1Lvl.toFixed(1)} <span className="text-[10px] font-normal text-muted-foreground">cm</span>
                </span>
              </div>
              <div className="px-2.5 py-1.5 rounded-md bg-muted/40 border border-border/50 text-right min-w-[80px]">
                <span className="text-[10px] font-medium text-muted-foreground block">Pos Desa B</span>
                <span className="font-mono text-sm font-bold text-foreground tabular-nums">
                  {s2Lvl.toFixed(1)} <span className="text-[10px] font-normal text-muted-foreground">cm</span>
                </span>
              </div>
              <div className="px-2.5 py-1.5 rounded-md bg-muted/40 border border-border/50 text-right min-w-[80px]">
                <span className="text-[10px] font-medium text-muted-foreground block">Pos Desa C</span>
                <span className="font-mono text-sm font-bold text-foreground tabular-nums">
                  {s3Lvl.toFixed(1)} <span className="text-[10px] font-normal text-muted-foreground">cm</span>
                </span>
              </div>
            </div>
          )}
        </div>

        {reading && !isInvalid && !isStale && (
          <div className="pt-3 border-t border-border/40 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-muted-foreground font-mono">
              <span>Kapasitas Aliran Pos Desa A</span>
              <span className="font-semibold text-foreground">{fillPct.toFixed(1)}% Kapasitas</span>
            </div>
            <Progress value={Math.min(Math.max(fillPct, 0), 100)} className="h-1.5 bg-muted" />
          </div>
        )}
      </CardContent>
    </Card>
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
    { id: 'ai', label: 'Laporan BNPB & AI', icon: BrainCircuit },
    { id: 'hardware', label: 'Koneksi Alat & Kalibrasi', icon: Wrench },
  ];

  return (
    <Tabs value={activeTab} onValueChange={(val) => onSelectTab(val as ViewMode)}>
      <TabsList className="h-9 p-1 bg-muted/70 rounded-lg border border-border/50">
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <TabsTrigger
              key={t.id}
              value={t.id}
              className="flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-md data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-xs transition-all"
            >
              <Icon size={13} className="shrink-0 text-muted-foreground" />
              <span>{t.label}</span>
            </TabsTrigger>
          );
        })}
      </TabsList>
    </Tabs>
  );
}

function WaitingBanner({ onOpenHardware }: { onOpenHardware: () => void }) {
  return (
    <Card className="border-dashed border-border/80 p-8 sm:p-10 text-center space-y-3 shadow-none">
      <div className="w-10 h-10 mx-auto rounded-lg bg-muted text-muted-foreground flex items-center justify-center border border-border/50">
        <Droplets size={20} className="text-primary" />
      </div>
      <h3 className="text-foreground font-semibold text-sm sm:text-base">
        Menunggu Transmisi Data ESP32
      </h3>
      <p className="text-muted-foreground text-xs max-w-md mx-auto leading-relaxed">
        Sambungkan daya ESP32 ke Wi-Fi atau buka menu pengaturan untuk melihat skema pinout dan mengaktifkan simulasi.
      </p>
      <Button
        onClick={onOpenHardware}
        size="sm"
        className="gap-2 text-xs"
      >
        <Cpu size={14} />
        <span>Buka Panduan Koneksi ESP32</span>
      </Button>
    </Card>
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
    enableOfflineDemo,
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
      <div className="min-h-screen bg-background">
        <LoadingState message="Menghubungkan ke server SmartFlood…" />
      </div>
    );
  }

  if (error && !reading && !config) {
    return (
      <div className="min-h-screen bg-background">
        <ErrorState
          message={error}
          onRetry={handleRetry}
          onUseDemo={enableOfflineDemo}
          hint="Pastikan server backend Go atau mock-backend Node sedang berjalan di port 8080 (jalankan 'npm run backend' di terminal, atau klik tombol di bawah untuk melihat mode simulasi offline)."
        />
      </div>
    );
  }

  const backendConnected = status?.backendStatus === 'ok' || sseStatus === 'connected';
  const lastMessageAt = status?.lastMessageAt ?? reading?.receivedAt ?? null;

  return (
    <div className="min-h-screen bg-background flex flex-col antialiased">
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
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle className="font-bold">Gangguan Komunikasi Data</AlertTitle>
            <AlertDescription className="flex items-center justify-between">
              <span>{error}</span>
              <Button
                variant="outline"
                size="sm"
                onClick={handleRetry}
                className="h-7 text-xs font-semibold ml-4"
              >
                Muat Ulang
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {(reading?.calculatedStatus === 'DANGER' || reading?.deviceStatus === 'DANGER') && (
          <Alert variant="destructive" className="border-rose-500 bg-rose-50 dark:bg-rose-950/40">
            <AlertTriangle className="h-4 w-4 text-rose-600 animate-pulse" />
            <AlertTitle className="text-rose-900 dark:text-rose-200 font-bold tracking-tight">
              PERINGATAN DINI BANJIR AKTIF — STATUS BAHAYA
            </AlertTitle>
            <AlertDescription className="text-rose-800 dark:text-rose-300 text-xs">
              Ketinggian air di salah satu pos sungai desa terdeteksi kritis dan melewati batas daratan (&le; 20 cm). Air meluap dan menjalar menuju pemukiman warga desa (1 km). Aktuator sirine/buzzer berbunyi dan LED merah menyala. Segera amankan area pemukiman warga sekitar.
            </AlertDescription>
          </Alert>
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

            <Card className="border-border">
              <CardContent className="p-6">
                <h4 className="text-sm font-bold text-foreground mb-1">
                  Panduan Mitigasi &amp; Informasi Teknis Sistem
                </h4>
                <p className="text-xs text-muted-foreground mb-4">
                  Klik untuk melihat rincian SOP kebencanaan, hidraulika luapan, dan arsitektur sensor.
                </p>

                <Accordion type="single" collapsible className="w-full">
                  <AccordionItem value="sop-bnpb">
                    <AccordionTrigger className="text-xs font-semibold">
                      SOP Evakuasi Dini &amp; Tanggap Darurat BNPB
                    </AccordionTrigger>
                    <AccordionContent className="text-xs text-muted-foreground space-y-2">
                      <p>• <strong>Status AMAN (Hijau):</strong> Pemantauan rutin berkala, saluran drainase tetap dijaga bebas sedimen.</p>
                      <p>• <strong>Status SIAGA (Kuning):</strong> Siapkan tas siaga bencana (surat berharga, obat-obatan, senter). Koordinasi dengan satgas lingkungan.</p>
                      <p>• <strong>Status BAHAYA (Merah):</strong> Sirine aktif, matikan MCB instalasi listrik, segera evakuasi ke titik kumpul dataran tinggi (Ring 1 & Ring 2).</p>
                    </AccordionContent>
                  </AccordionItem>

                  <AccordionItem value="kalibrasi-dataran">
                    <AccordionTrigger className="text-xs font-semibold">
                      Logika Pemantauan 3 Pos Sungai Desa &amp; Kalibrasi Daratan
                    </AccordionTrigger>
                    <AccordionContent className="text-xs text-muted-foreground space-y-2">
                      <p>
                        Setiap sensor ultrasonik (Sensor A, B, C) dipasang di pos pemantauan sungai di desa masing-masing (Desa A, Desa B, Desa C) dalam satu kecamatan. Sensor membaca jarak dari atas ke permukaan air sungai.
                      </p>
                      <p>
                        Jarak &le; 20 cm ditetapkan sebagai batas bibir daratan desa (ambang bahaya). Jika jarak sensor ke air &le; 20 cm, air sungai mulai meluap ke daratan dan merambat menuju pemukiman warga desa (jarak sungai ke pemukiman warga 1 km real / 100 cm maket).
                      </p>
                      <p>
                        Rentang 21 - 25 cm adalah zona Siaga (Kuning), dan jarak &gt; 25 cm adalah zona Aman (Hijau). Sistem secara real-time menghitung kecepatan kenaikan air dan laju penambahan volume limpasan daratan untuk memperkirakan waktu tiba genangan di pemukiman desa serta waktu tempuh rambatan antar-pos desa (5 km).
                      </p>
                    </AccordionContent>
                  </AccordionItem>

                  <AccordionItem value="mqtt-emqx">
                    <AccordionTrigger className="text-xs font-semibold">
                      Konektivitas MQTT Broker EMQX &amp; Non-Blocking TDMA
                    </AccordionTrigger>
                    <AccordionContent className="text-xs text-muted-foreground space-y-2">
                      <p>
                        ESP32 membaca 3 sensor secara bergantian (Sensor A → B → C) dengan interval 60ms non-blocking tanpa perintah <code>delay()</code>, memastikan LCD dan aktuator LED merespons seketika (&lt;200ms) saat air naik.
                      </p>
                      <p>
                        Data dipancarkan via protokol MQTT ke broker publik <code>broker.emqx.io:1883</code> pada topik <code>ti2024i/kelompok3/smartflood/data</code> dengan format JSON.
                      </p>
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </CardContent>
            </Card>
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

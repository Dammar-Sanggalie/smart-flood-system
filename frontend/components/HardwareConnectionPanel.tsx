// ─────────────────────────────────────────────────────────────────────────────
// components/HardwareConnectionPanel.tsx — One-Glance ESP32 Connection Guide (Shadcn UI)
// ─────────────────────────────────────────────────────────────────────────────
'use client';

import { useState } from 'react';
import { Cpu, Copy, Check, Wifi, Play, Radio, ArrowRight } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { AppMode, NetworkInfoResponse } from '@/types';

interface HardwareConnectionPanelProps {
  networkInfo: NetworkInfoResponse | null;
  mode: AppMode;
  onSwitchMode: (mode: AppMode) => Promise<void>;
}

export default function HardwareConnectionPanel({
  networkInfo,
  mode,
  onSwitchMode,
}: HardwareConnectionPanelProps) {
  const [copiedField, setCopiedField] = useState<'http' | 'mqtt' | null>(null);
  const [switching, setSwitching] = useState(false);

  const httpEndpoint = networkInfo?.recommendedHttpEndpoint ?? 'http://localhost:8080/api/readings';
  const mqttTopic = networkInfo?.mqttTopic ?? 'ti2024i/kelompok3/smartflood/data';
  const mqttBroker = networkInfo?.mqttBrokerUrl ?? 'tcp://broker.emqx.io:1883';
  const isRealLive = networkInfo?.realDataReceived ?? false;

  const copyText = async (txt: string, field: 'http' | 'mqtt') => {
    try {
      await navigator.clipboard.writeText(txt);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      // Clipboard API fallback
    }
  };

  const handleToggleMode = async () => {
    setSwitching(true);
    try {
      await onSwitchMode(mode === 'demo' ? 'live' : 'demo');
    } finally {
      setSwitching(false);
    }
  };

  return (
    <Card className="shadow-soft space-y-4">
      <CardHeader className="p-5 sm:p-6 pb-4 border-b border-slate-100">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-600 shrink-0 shadow-2xs">
              <Cpu size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <CardTitle className="text-sm font-bold text-slate-900">
                  Hubungkan Perangkat Keras ESP32 Asli
                </CardTitle>
                <Badge
                  variant={isRealLive ? 'success' : mode === 'demo' ? 'warning' : 'secondary'}
                  className="font-bold text-[11px]"
                >
                  <span className={cn('w-1.5 h-1.5 rounded-full mr-1.5', isRealLive ? 'bg-emerald-500' : mode === 'demo' ? 'bg-amber-500' : 'bg-slate-400')} />
                  {isRealLive ? 'PAKET REAL MASUK' : mode === 'demo' ? 'SIMULASI DEMO AKTIF' : 'MENUNGGU KONEKSI'}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Kirim data sensor secara instan lewat Wi-Fi HTTP POST atau protokol MQTT
              </p>
            </div>
          </div>

          <Button
            variant={mode === 'demo' ? 'outline' : 'secondary'}
            size="sm"
            onClick={handleToggleMode}
            disabled={switching}
            className="gap-1.5 font-bold"
          >
            {mode === 'demo' ? (
              <>
                <Radio size={13} className="text-amber-500" />
                <span>Beralih ke Live ESP32</span>
              </>
            ) : (
              <>
                <Play size={13} className="text-sky-600" />
                <span>Nyalakan Simulasi Demo</span>
              </>
            )}
          </Button>
        </div>
      </CardHeader>

      <CardContent className="p-5 sm:p-6 pt-0 space-y-4">
        {/* Dual Method Tiles */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Method A: Wi-Fi HTTP POST */}
          <div className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/70 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Wifi size={14} className="text-sky-500" />
                Metode 1: Wi-Fi HTTP POST (LAN)
              </span>
              <span className="text-[10px] font-mono text-slate-400">Direkomendasikan</span>
            </div>
            <p className="text-[11px] text-slate-500">
              Gunakan URL ini pada variabel <code className="bg-white px-1 py-0.5 rounded text-sky-700 font-mono">BACKEND_URL</code> di sketch ESP32:
            </p>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={httpEndpoint}
                className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-700 shadow-2xs select-all"
              />
              <Button
                variant="outline"
                size="sm"
                onClick={() => copyText(httpEndpoint, 'http')}
                className="gap-1 px-3 shrink-0"
              >
                {copiedField === 'http' ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
                <span>{copiedField === 'http' ? 'Tersalin' : 'Salin'}</span>
              </Button>
            </div>
          </div>

          {/* Method B: MQTT */}
          <div className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/70 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Radio size={14} className="text-teal-500" />
                Metode 2: Protokol MQTT (Cloud / EMQX)
              </span>
              <span className="text-[10px] font-mono text-slate-400">Global Cluster</span>
            </div>
            <p className="text-[11px] text-slate-500">
              Broker: <code className="bg-white px-1 py-0.5 rounded text-teal-700 font-mono">{mqttBroker}</code>
            </p>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={mqttTopic}
                className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-700 shadow-2xs select-all"
              />
              <Button
                variant="outline"
                size="sm"
                onClick={() => copyText(mqttTopic, 'mqtt')}
                className="gap-1 px-3 shrink-0"
              >
                {copiedField === 'mqtt' ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
                <span>{copiedField === 'mqtt' ? 'Tersalin' : 'Salin'}</span>
              </Button>
            </div>
          </div>
        </div>

        {/* Quick Tips */}
        <div className="p-3 bg-sky-50/60 border border-sky-100 rounded-xl text-xs text-sky-950 flex items-center gap-2">
          <ArrowRight size={14} className="text-sky-600 shrink-0" />
          <span>
            Kode firmware ESP32 lengkap untuk 3 pos sungai desa dapat diunduh langsung dari folder <code className="bg-white px-1 py-0.5 rounded font-mono font-bold text-sky-800">esp32/smart_flood_esp32_mqtt.ino</code>.
          </span>
        </div>
      </CardContent>
    </Card>
  );
}

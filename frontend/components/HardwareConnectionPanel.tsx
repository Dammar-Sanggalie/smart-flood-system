// ─────────────────────────────────────────────────────────────────────────────
// components/HardwareConnectionPanel.tsx — One-Glance ESP32 Connection Guide
// ─────────────────────────────────────────────────────────────────────────────
'use client';

import { useState } from 'react';
import { Cpu, Copy, Check, Wifi, Play, Radio, ArrowRight } from 'lucide-react';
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
  const mqttBroker = networkInfo?.mqttBrokerUrl ?? 'tcp://test.mosquitto.org:1883';
  const isRealLive = networkInfo?.realDataReceived ?? false;

  const copyText = async (txt: string, field: 'http' | 'mqtt') => {
    try {
      await navigator.clipboard.writeText(txt);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      // Clipboard API may be blocked in insecure non-HTTPS contexts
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
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-soft space-y-5">
      <div className="flex items-start justify-between gap-3 flex-wrap pb-4 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-600 shrink-0">
            <Cpu size={20} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-bold text-slate-900">
                Hubungkan Perangkat Keras ESP32 Asli
              </h3>
              <span
                className={cn(
                  'px-2.5 py-0.5 rounded-full text-[11px] font-bold border',
                  isRealLive
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : mode === 'demo'
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : 'bg-sky-50 text-sky-800 border-sky-200',
                )}
              >
                {isRealLive
                  ? 'Alat ESP32 Terhubung (LIVE)'
                  : mode === 'demo'
                  ? 'Mode Simulasi Demo (Siap Terima ESP32)'
                  : 'Mode Live (Menunggu Data ESP32)'}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Begitu ESP32 mengirim paket data nyata ke alamat di bawah, simulasi otomatis berhenti dan dashboard menampilkan data asli alatmu.
            </p>
          </div>
        </div>

        <button
          onClick={handleToggleMode}
          disabled={switching}
          className={cn(
            'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer disabled:opacity-60',
            mode === 'demo'
              ? 'bg-slate-900 hover:bg-slate-800 text-white border-slate-900'
              : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200',
          )}
        >
          {mode === 'demo' ? <Radio size={13} /> : <Play size={13} />}
          <span>
            {switching
              ? 'Mengalihkan…'
              : mode === 'demo'
              ? 'Masuk Mode Standby ESP32'
              : 'Jalankan Simulasi Demo'}
          </span>
        </button>
      </div>

      {/* Auto-Detected Endpoints */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Wifi size={12} className="text-sky-600" />
              Jalur 1: HTTP POST (Paling Mudah via Wi-Fi)
            </span>
            <button
              onClick={() => copyText(httpEndpoint, 'http')}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-slate-200 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              {copiedField === 'http' ? <Check size={11} className="text-emerald-600" /> : <Copy size={11} />}
              <span>{copiedField === 'http' ? 'Tersalin' : 'Salin URL'}</span>
            </button>
          </div>
          <code className="block text-xs font-mono font-bold text-sky-700 bg-white px-2.5 py-2 rounded-lg border border-slate-200 break-all">
            {httpEndpoint}
          </code>
          <p className="text-[11px] text-slate-500">
            Salin URL ini ke baris <code className="font-mono text-slate-700">BACKEND_URL</code> di <code className="font-mono text-slate-700">esp32/smart_flood_esp32.ino</code>.
          </p>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Radio size={12} className="text-emerald-600" />
              Jalur 2: MQTT Broker (Untuk Simulasi Wokwi / Jarak Jauh)
            </span>
            <button
              onClick={() => copyText(mqttTopic, 'mqtt')}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-slate-200 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              {copiedField === 'mqtt' ? <Check size={11} className="text-emerald-600" /> : <Copy size={11} />}
              <span>{copiedField === 'mqtt' ? 'Tersalin' : 'Salin Topik'}</span>
            </button>
          </div>
          <code className="block text-xs font-mono font-bold text-emerald-700 bg-white px-2.5 py-2 rounded-lg border border-slate-200 break-all">
            {mqttTopic}
          </code>
          <p className="text-[11px] text-slate-500">
            Broker: <code className="font-mono text-slate-700">{mqttBroker}</code> · Port <code className="font-mono text-slate-700">1883</code>
          </p>
        </div>
      </div>

      {/* Simple 3-Step Checklist */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className="p-3 rounded-xl bg-sky-50/50 border border-sky-100">
          <span className="font-bold text-sky-900 flex items-center gap-1">
            1. Gunakan Wi-Fi 2,4 GHz
            <ArrowRight size={12} className="text-sky-500" />
          </span>
          <p className="text-slate-600 mt-1 text-[11px] leading-relaxed">
            Pastikan laptop dan ESP32 tersambung di hotspot Wi-Fi 2,4 GHz yang sama (ESP32 belum mendukung pita 5 GHz).
          </p>
        </div>
        <div className="p-3 rounded-xl bg-sky-50/50 border border-sky-100">
          <span className="font-bold text-sky-900 flex items-center gap-1">
            2. Pasang Pin S1 / S2 / S3
            <ArrowRight size={12} className="text-sky-500" />
          </span>
          <p className="text-slate-600 mt-1 text-[11px] leading-relaxed">
            S1 (GPIO 5/18), S2 (19/23), S3 (16/17), dan daya HC-SR04 ke pin <strong className="font-mono">5V/VIN</strong>. Bisa coba pakai S1 dulu!
          </p>
        </div>
        <div className="p-3 rounded-xl bg-sky-50/50 border border-sky-100">
          <span className="font-bold text-sky-900">3. Upload & Pantau Otomatis</span>
          <p className="text-slate-600 mt-1 text-[11px] leading-relaxed">
            Upload skrip Arduino dan cek Serial Monitor (<code className="font-mono text-sky-700">response: 200</code>). Dashboard otomatis beralih ke <strong className="text-emerald-700">LIVE</strong>.
          </p>
        </div>
      </div>
    </div>
  );
}

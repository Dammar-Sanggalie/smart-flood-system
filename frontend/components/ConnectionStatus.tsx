// ──────────────────────────────────────────────────
// components/ConnectionStatus.tsx — Network Telemetry Mesh (Shadcn UI)
// ──────────────────────────────────────────────────
'use client';

import { Wifi, Server, Activity, Radio } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn, getMQTTDotColor, getMQTTStatusColor, formatRelativeTime } from '@/lib/utils';
import type { MQTTConnectionStatus } from '@/types';

interface ConnectionStatusProps {
  mqttStatus: MQTTConnectionStatus;
  backendConnected: boolean;
  lastMessageAt?: string | null;
  sseStatus?: 'connecting' | 'connected' | 'disconnected' | 'error';
}

function StatusRow({
  label,
  dotColor,
  textColor,
  bgColor,
  statusText,
  icon: Icon,
  pulse,
}: {
  label: string;
  dotColor: string;
  textColor: string;
  bgColor: string;
  statusText: string;
  icon: React.ElementType;
  pulse: boolean;
}) {
  return (
    <div className="flex items-center justify-between py-2.5 border-b border-slate-100 last:border-b-0 gap-2">
      <div className="flex items-center gap-2.5 text-slate-700 min-w-0">
        <div className="w-6 h-6 rounded-md bg-slate-50 border border-slate-200/60 flex items-center justify-center shrink-0 text-slate-400">
          <Icon size={13} />
        </div>
        <span className="text-xs font-semibold truncate">{label}</span>
      </div>

      <div
        className={cn(
          'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-mono font-bold shrink-0',
          bgColor,
          textColor
        )}
      >
        <span className="relative flex h-1.5 w-1.5">
          {pulse && (
            <span className={cn('animate-ping absolute inline-flex h-full w-full rounded-full opacity-60', dotColor)} />
          )}
          <span className={cn('relative inline-flex rounded-full h-1.5 w-1.5', dotColor)} />
        </span>
        <span>{statusText}</span>
      </div>
    </div>
  );
}

export default function ConnectionStatus({
  mqttStatus,
  backendConnected,
  lastMessageAt,
  sseStatus,
}: ConnectionStatusProps) {
  const mqttDot = getMQTTDotColor(mqttStatus);
  const mqttText = getMQTTStatusColor(mqttStatus);
  const mqttBg =
    mqttStatus === 'connected'
      ? 'bg-emerald-50 border-emerald-200'
      : mqttStatus === 'reconnecting'
      ? 'bg-amber-50 border-amber-200'
      : 'bg-rose-50 border-rose-200';

  const mqttLabel =
    mqttStatus === 'connected'
      ? 'TERHUBUNG'
      : mqttStatus === 'reconnecting'
      ? 'MENGHUBUNGKAN'
      : 'TERPUTUS';

  const isSSEConnected = sseStatus === 'connected';

  return (
    <Card className="shadow-soft space-y-3">
      <CardHeader className="p-5 sm:p-6 pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
            <Activity size={14} className="text-sky-500" />
            Status Jaringan &amp; Protokol
          </CardTitle>
          <Badge variant="outline" className="text-[10px] font-mono text-slate-400">
            EMQX MQTT + SSE
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="p-5 sm:p-6 pt-0 divide-y divide-slate-100">
        <StatusRow
          label="Server Backend Go"
          dotColor={backendConnected ? 'bg-emerald-500' : 'bg-rose-500'}
          textColor={backendConnected ? 'text-emerald-800' : 'text-rose-800'}
          bgColor={backendConnected ? 'bg-emerald-50 border-emerald-200' : 'bg-rose-50 border-rose-200'}
          statusText={backendConnected ? 'ONLINE :8080' : 'OFFLINE'}
          icon={Server}
          pulse={backendConnected}
        />

        <StatusRow
          label="Broker MQTT (EMQX)"
          dotColor={mqttDot}
          textColor={mqttText}
          bgColor={mqttBg}
          statusText={mqttLabel}
          icon={Radio}
          pulse={mqttStatus === 'connected'}
        />

        <StatusRow
          label="Live Stream (SSE)"
          dotColor={isSSEConnected ? 'bg-sky-500' : 'bg-amber-500'}
          textColor={isSSEConnected ? 'text-sky-800' : 'text-amber-800'}
          bgColor={isSSEConnected ? 'bg-sky-50 border-sky-200' : 'bg-amber-50 border-amber-200'}
          statusText={isSSEConnected ? 'REALTIME AKTIF' : 'MENYAMBUNG'}
          icon={Wifi}
          pulse={isSSEConnected}
        />

        <div className="pt-3 flex items-center justify-between text-xs text-slate-500">
          <span className="font-medium text-slate-400">Pembaruan Paket Terakhir</span>
          <span className="font-mono font-semibold text-slate-700">
            {formatRelativeTime(lastMessageAt ?? '')}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}

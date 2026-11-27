// ──────────────────────────────────────────────────
// components/ActivityLog.tsx — Clean Indonesian Audit Trail
// ──────────────────────────────────────────────────
'use client';

import { useEffect, useRef } from 'react';
import { Info, AlertTriangle, XCircle, CheckCircle, Trash2, List } from 'lucide-react';
import { cn, formatDateTime } from '@/lib/utils';
import type { ActivityLogEntry, LogSeverity } from '@/types';

interface ActivityLogProps {
  entries: ActivityLogEntry[];
  onClear: () => void;
}

const severityConfig: Record<
  LogSeverity,
  { icon: React.ElementType; iconColor: string }
> = {
  info: { icon: Info, iconColor: 'text-sky-600' },
  warning: { icon: AlertTriangle, iconColor: 'text-amber-600' },
  error: { icon: XCircle, iconColor: 'text-rose-600' },
  success: { icon: CheckCircle, iconColor: 'text-emerald-600' },
};

function LogEntry({ entry }: { entry: ActivityLogEntry }) {
  const config = severityConfig[entry.severity] ?? severityConfig.info;
  const Icon = config.icon;

  return (
    <div className="flex items-start gap-2.5 p-2 rounded-lg hover:bg-slate-50 transition-colors border-b border-slate-100 last:border-b-0">
      <div className={cn('mt-0.5 shrink-0', config.iconColor)}>
        <Icon size={13} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs text-slate-800 leading-snug font-medium break-words">
          {entry.message}
        </p>
        <span className="text-[10px] font-mono text-slate-400 block mt-0.5">
          {formatDateTime(entry.timestamp)}
        </span>
      </div>
    </div>
  );
}

export default function ActivityLog({ entries, onClear }: ActivityLogProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  }, [entries.length]);

  return (
    <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs">
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <List size={14} className="text-slate-400" />
          <h3 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">
            Catatan Aktivitas Sistem
          </h3>
          {entries.length > 0 && (
            <span className="bg-slate-100 text-slate-600 text-[10px] font-mono font-semibold rounded-full px-2 py-0.5 border border-slate-200">
              {entries.length}
            </span>
          )}
        </div>
        {entries.length > 0 && (
          <button
            onClick={onClear}
            className="flex items-center gap-1 text-[11px] font-medium text-slate-400 hover:text-rose-600 transition-colors px-1.5 py-0.5 rounded hover:bg-rose-50 cursor-pointer"
            title="Bersihkan Catatan"
          >
            <Trash2 size={12} />
            <span>Bersihkan</span>
          </button>
        )}
      </div>

      <div
        ref={scrollRef}
        className="overflow-y-auto p-2 space-y-0.5"
        style={{ maxHeight: '280px' }}
      >
        {entries.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center text-slate-400">
            <Info size={20} className="mb-1.5 opacity-40 text-slate-400" />
            <p className="text-xs font-medium text-slate-500">Belum ada catatan aktivitas</p>
            <p className="text-[10px] text-slate-400 mt-0.5">
              Peringatan bahaya, koneksi ESP32, dan pembaruan akan tampil di sini
            </p>
          </div>
        ) : (
          entries.map((entry) => <LogEntry key={entry.id} entry={entry} />)
        )}
      </div>
    </div>
  );
}

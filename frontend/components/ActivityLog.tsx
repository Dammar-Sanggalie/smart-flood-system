// ──────────────────────────────────────────────────
// components/ActivityLog.tsx — Clean Indonesian Audit Trail
// ──────────────────────────────────────────────────
'use client';

import { useEffect, useRef } from 'react';
import { Info, AlertTriangle, XCircle, CheckCircle, Trash2, List } from 'lucide-react';
import { cn, formatDateTime } from '@/lib/utils';
import { Card, CardHeader, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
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
    <div className="flex items-start gap-2.5 p-2 rounded-lg hover:bg-muted/50 transition-colors border-b border-border/50 last:border-b-0">
      <div className={cn('mt-0.5 shrink-0', config.iconColor)}>
        <Icon size={13} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs text-foreground leading-snug font-medium break-words">
          {entry.message}
        </p>
        <span className="text-[10px] font-mono text-muted-foreground block mt-0.5">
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
    <Card className="border border-border shadow-xs">
      <CardHeader className="flex flex-row items-center justify-between px-4 py-3 border-b border-border space-y-0">
        <div className="flex items-center gap-2">
          <List size={14} className="text-muted-foreground" />
          <h3 className="text-xs font-semibold text-foreground uppercase tracking-wider">
            Catatan Aktivitas Sistem
          </h3>
          {entries.length > 0 && (
            <Badge variant="secondary" className="text-[10px] font-mono font-semibold px-2 py-0">
              {entries.length}
            </Badge>
          )}
        </div>
        {entries.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onClear}
            className="h-7 px-2 text-[11px] font-medium text-muted-foreground hover:text-destructive hover:bg-destructive/10"
            title="Bersihkan Catatan"
          >
            <Trash2 size={12} className="mr-1" />
            <span>Bersihkan</span>
          </Button>
        )}
      </CardHeader>

      <CardContent className="p-0">
        <ScrollArea className="h-[280px] p-2">
          {entries.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center text-muted-foreground">
              <Info size={20} className="mb-1.5 opacity-40 text-muted-foreground" />
              <p className="text-xs font-medium text-foreground">Belum ada catatan aktivitas</p>
              <p className="text-[10px] text-muted-foreground mt-0.5">
                Peringatan bahaya, koneksi ESP32, dan pembaruan akan tampil di sini
              </p>
            </div>
          ) : (
            <div className="space-y-0.5">
              {entries.map((entry) => (
                <LogEntry key={entry.id} entry={entry} />
              ))}
            </div>
          )}
        </ScrollArea>
      </CardContent>
    </Card>
  );
}

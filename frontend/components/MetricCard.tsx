// ──────────────────────────────────────────────────
// components/MetricCard.tsx — Minimalist Shadcn Metric Card
// ──────────────────────────────────────────────────
'use client';

import type { LucideIcon } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import type { WaterStatus } from '@/types';

interface MetricCardProps {
  label: string;
  value: string | number;
  unit?: string;
  icon: LucideIcon;
  status?: WaterStatus | string;
  subtext?: string;
  isInvalid?: boolean;
  highlight?: boolean;
  progressPercent?: number;
  iconBgClass?: string;
  iconColorClass?: string;
}

export default function MetricCard({
  label,
  value,
  unit,
  icon: Icon,
  status,
  subtext,
  isInvalid = false,
  highlight = false,
  progressPercent,
}: MetricCardProps) {
  const getStatusColor = () => {
    if (isInvalid) return 'text-muted-foreground';
    if (status === 'DANGER') return 'text-rose-600 dark:text-rose-400';
    if (status === 'WARNING') return 'text-amber-600 dark:text-amber-400';
    if (status === 'SAFE') return 'text-emerald-600 dark:text-emerald-400';
    return 'text-foreground';
  };

  return (
    <Card
      className={cn(
        'transition-all duration-200 border-border/70 hover:border-border hover:shadow-xs',
        highlight && 'border-primary/60 ring-1 ring-primary/20 bg-primary/[0.02]'
      )}
    >
      <CardContent className="p-4 sm:p-5 flex flex-col justify-between h-full space-y-3">
        {/* Top Header */}
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-muted-foreground tracking-tight">
            {label}
          </span>
          <div className="p-1.5 rounded-md bg-muted/60 text-muted-foreground border border-border/40">
            <Icon size={14} />
          </div>
        </div>

        {/* Main Value */}
        <div className="flex items-baseline gap-1.5 my-0.5">
          <span
            className={cn(
              'text-2xl sm:text-3xl font-bold font-mono tracking-tight tabular-nums',
              getStatusColor()
            )}
          >
            {isInvalid ? '—' : value}
          </span>
          {unit && !isInvalid && (
            <span className="text-xs font-medium text-muted-foreground">{unit}</span>
          )}
        </div>

        {/* Optional Progress Bar */}
        {typeof progressPercent === 'number' && !isInvalid && (
          <div className="space-y-1">
            <Progress
              value={Math.min(Math.max(progressPercent, 0), 100)}
              className="h-1 bg-muted"
            />
          </div>
        )}

        {/* Subtext info */}
        {subtext && (
          <div className="pt-2 border-t border-border/50 text-[11px] text-muted-foreground truncate">
            {subtext}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ──────────────────────────────────────────────────
// components/StatusBadge.tsx — Shadcn Badge Status Indicator
// ──────────────────────────────────────────────────
'use client';

import { Clock, ShieldAlert, ShieldCheck, AlertTriangle, HelpCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { WaterStatus } from '@/types';

interface StatusBadgeProps {
  status: WaterStatus | string;
  size?: 'sm' | 'md' | 'lg';
  showIcon?: boolean;
  isStale?: boolean;
}

const sizeClasses = {
  sm: 'text-[10px] px-2 py-0.5 gap-1',
  md: 'text-xs px-2.5 py-1 gap-1.5',
  lg: 'text-sm px-3 py-1.5 gap-2',
};

const iconSizes = { sm: 11, md: 13, lg: 15 };

export default function StatusBadge({
  status,
  size = 'md',
  showIcon = true,
  isStale = false,
}: StatusBadgeProps) {
  if (isStale) {
    return (
      <Badge
        variant="secondary"
        className={cn('font-mono font-bold tracking-wider border-slate-300', sizeClasses[size])}
      >
        {showIcon && <Clock size={iconSizes[size]} className="text-slate-400" />}
        <span>TERPUTUS</span>
      </Badge>
    );
  }

  const variants: Record<
    string,
    { variant: 'success' | 'warning' | 'danger' | 'secondary'; dot: string; label: string; Icon: React.ElementType }
  > = {
    SAFE: {
      variant: 'success',
      dot: 'bg-emerald-500',
      label: 'AMAN',
      Icon: ShieldCheck,
    },
    WARNING: {
      variant: 'warning',
      dot: 'bg-amber-500',
      label: 'SIAGA',
      Icon: AlertTriangle,
    },
    DANGER: {
      variant: 'danger',
      dot: 'bg-rose-500 animate-ping',
      label: 'BAHAYA',
      Icon: ShieldAlert,
    },
    INVALID: {
      variant: 'secondary',
      dot: 'bg-slate-400',
      label: 'ERROR',
      Icon: HelpCircle,
    },
    UNKNOWN: {
      variant: 'secondary',
      dot: 'bg-slate-400',
      label: 'MENUNGGU',
      Icon: HelpCircle,
    },
  };

  const current = variants[status] ?? variants.UNKNOWN;
  const { variant, dot, label, Icon } = current;

  return (
    <Badge
      variant={variant}
      className={cn(
        'font-mono font-bold tracking-wider inline-flex items-center shadow-xs',
        status === 'DANGER' && 'animate-pulse',
        sizeClasses[size]
      )}
    >
      <span className={cn('w-1.5 h-1.5 rounded-full shrink-0 mr-1', dot)} />
      {showIcon && <Icon size={iconSizes[size]} className="shrink-0" />}
      <span>{label}</span>
    </Badge>
  );
}

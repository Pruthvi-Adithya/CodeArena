import React from 'react';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  TerminalSquare,
  Loader2,
} from 'lucide-react';
import type { Verdict } from '../types';

export const StatusBadge: React.FC<{ verdict: Verdict; compact?: boolean }> = ({
  verdict,
  compact = false,
}) => {
  const config: Record<Verdict, { cls: string; Icon: React.ElementType }> = {
    Accepted: {
      cls: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400',
      Icon: CheckCircle2,
    },
    'Wrong Answer': {
      cls: 'border-rose-500/30 bg-rose-500/10 text-rose-400',
      Icon: XCircle,
    },
    'Compilation Error': {
      cls: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
      Icon: TerminalSquare,
    },
    'Runtime Error': {
      cls: 'border-orange-500/30 bg-orange-500/10 text-orange-400',
      Icon: AlertTriangle,
    },
    'Time Limit Exceeded': {
      cls: 'border-purple-500/30 bg-purple-500/10 text-purple-300',
      Icon: Clock,
    },
    'Validation Unavailable': {
      cls: 'border-slate-400/30 bg-slate-500/15 text-slate-200',
      Icon: AlertTriangle,
    },
    'Validation Inconclusive': {
      cls: 'border-sky-400/30 bg-sky-500/10 text-sky-200',
      Icon: AlertTriangle,
    },
    'Internal Error': {
      cls: 'border-slate-500/30 bg-slate-500/10 text-slate-300',
      Icon: AlertTriangle,
    },
    Pending: {
      cls: 'border-sky-500/30 bg-sky-500/10 text-sky-300',
      Icon: Loader2,
    },
  };

  const { cls, Icon } = config[verdict] ?? config['Internal Error'];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border font-medium ${
        compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
      } ${cls}`}
    >
      <Icon className={`h-3.5 w-3.5 ${verdict === 'Pending' ? 'animate-spin' : ''}`} />
      {verdict}
    </span>
  );
};

import React from 'react';
import { FlaskConical, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export const ModeBanner: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { health, firebaseReady, user } = useAuth();
  const validationSimulated =
    health?.integrations.judge0.mode === 'simulated' || health?.integrations.judge0.mode === 'demo';
  const firestoreMemory = health?.integrations.firestore.mode === 'memory';
  const authDemo = !firebaseReady || user?.isDemo;

  if (!validationSimulated && !firestoreMemory && !authDemo) {
    return compact ? (
      <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
        <CheckCircle2 className="h-3 w-3 shrink-0" /> Live Runtime &amp; Firebase
      </span>
    ) : null;
  }

  const parts: string[] = [];
  if (validationSimulated)
    parts.push('Python uses AST syntax check + simulated validation (Java/C++ unavailable without isolated runtime)');
  if (authDemo || firestoreMemory) parts.push('Firebase/Firestore is using local setup mode');

  if (compact) {
    return (
      <span
        className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-300"
        title={`${parts.join(' · ')}. Simulated checks never claim real execution.`}
      >
        <FlaskConical className="h-3 w-3 shrink-0" />
        Simulated Mode
      </span>
    );
  }

  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/25 bg-amber-500/[0.06] px-4 py-2.5 text-xs text-amber-200/90">
      <div className="flex items-center gap-2">
        <FlaskConical className="h-4 w-4 shrink-0 text-amber-400" />
        <span>
          <strong className="font-semibold text-amber-300">Simulated Validation Mode:</strong>{' '}
          {parts.join(' • ')}. Simulated results are clearly labelled and never claim real
          execution.
        </span>
      </div>
      <span className="font-mono text-[11px] text-amber-300/80">
        See README.md
      </span>
    </div>
  );
};

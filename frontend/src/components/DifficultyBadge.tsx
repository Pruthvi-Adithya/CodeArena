import React from 'react';
import type { Difficulty } from '../types';

export const DifficultyBadge: React.FC<{ difficulty: Difficulty; className?: string }> = ({
  difficulty,
  className = '',
}) => {
  const styles =
    difficulty === 'Easy'
      ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-400'
      : difficulty === 'Medium'
        ? 'border-amber-500/25 bg-amber-500/10 text-amber-400'
        : 'border-rose-500/25 bg-rose-500/10 text-rose-400';

  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium tracking-wide ${styles} ${className}`}
    >
      {difficulty}
    </span>
  );
};

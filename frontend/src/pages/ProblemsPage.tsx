import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  CheckCircle2,
  Circle,
  Bookmark,
  Loader2,
  ArrowUpRight,
  RotateCcw,
} from 'lucide-react';
import { Layout } from '../components/Layout';
import { ModeBanner } from '../components/ModeBanner';
import { DifficultyBadge } from '../components/DifficultyBadge';
import { EmptyState } from '../components/EmptyState';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { api } from '../lib/api';
import type { ProblemSummary } from '../types';

const DIFFICULTIES = ['All', 'Easy', 'Medium', 'Hard'] as const;
const TOPICS = [
  'All',
  'Arrays',
  'Strings',
  'Sorting',
  'Searching',
  'Mathematics',
  'Dynamic Programming',
] as const;
const STATUS_FILTERS = ['All', 'Solved', 'Unsolved', 'Bookmarked'] as const;

export const ProblemsPage: React.FC = () => {
  const { user, refreshProfile } = useAuth();
  const { notify } = useToast();

  const [problems, setProblems] = useState<ProblemSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [difficulty, setDifficulty] = useState<string>('All');
  const [topic, setTopic] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        setLoading(true);
        const res = await api.getProblems();
        if (active) setProblems(res.problems);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load problems.');
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [user]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return problems.filter((p) => {
      if (difficulty !== 'All' && p.difficulty !== difficulty) return false;
      if (topic !== 'All' && p.topic !== topic) return false;
      if (statusFilter === 'Solved' && !p.solved) return false;
      if (statusFilter === 'Unsolved' && p.solved) return false;
      if (statusFilter === 'Bookmarked' && !p.bookmarked) return false;
      if (q) {
        const hay = `${p.number} ${p.title} ${p.topic} ${p.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [problems, search, difficulty, topic, statusFilter]);

  const handleBookmark = async (slug: string, title: string) => {
    if (!user) {
      notify('Sign in required', 'info', 'Sign in to bookmark problems.');
      return;
    }
    try {
      const res = await api.toggleBookmark(slug);
      setProblems((prev) =>
        prev.map((p) => (p.slug === slug ? { ...p, bookmarked: res.bookmarked } : p)),
      );
      void refreshProfile();
      notify(res.bookmarked ? 'Bookmarked' : 'Removed bookmark', 'success', title);
    } catch (err) {
      notify('Action failed', 'error', err instanceof Error ? err.message : 'Try again.');
    }
  };

  const resetFilters = () => {
    setSearch('');
    setDifficulty('All');
    setTopic('All');
    setStatusFilter('All');
  };

  const solvedCount = problems.filter((p) => p.solved).length;

  return (
    <Layout>
      <ModeBanner />

      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-widest text-violet-400">Library</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Curated Problems
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            {problems.length} hand-picked challenges across core data structures and algorithms.
          </p>
        </div>
        <div className="rounded-xl border border-white/[0.08] bg-[#11131C] px-4 py-2 text-xs text-slate-300 tabular-nums">
          Progress: <strong className="text-white">{solvedCount}</strong> / {problems.length} solved
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="arena-card mb-5 flex flex-col gap-3 rounded-2xl p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title, number, or tag…"
              className="w-full rounded-xl border border-white/10 bg-[#0C0E14] py-2 pl-9 pr-3 text-sm text-white placeholder-slate-500 outline-none transition focus:border-violet-500/50"
            />
          </div>

          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            className="rounded-xl border border-white/10 bg-[#0C0E14] px-3 py-2 text-sm text-slate-200 outline-none focus:border-violet-500/50"
            aria-label="Filter by difficulty"
          >
            {DIFFICULTIES.map((d) => (
              <option key={d} value={d}>
                Difficulty: {d}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-white/10 bg-[#0C0E14] px-3 py-2 text-sm text-slate-200 outline-none focus:border-violet-500/50"
            aria-label="Filter by status"
          >
            {STATUS_FILTERS.map((s) => (
              <option key={s} value={s}>
                Status: {s}
              </option>
            ))}
          </select>

          {(search || difficulty !== 'All' || topic !== 'All' || statusFilter !== 'All') && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 px-3 py-2 text-xs font-medium text-slate-300 transition hover:bg-white/[0.05] hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {TOPICS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTopic(t)}
              className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                topic === t
                  ? 'border-violet-500/40 bg-violet-500/15 text-violet-200'
                  : 'border-white/[0.06] bg-white/[0.02] text-slate-400 hover:border-white/15 hover:text-slate-200'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex min-h-[40vh] items-center justify-center">
          <div className="flex items-center gap-2 text-sm text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin text-violet-400" />
            Loading problems…
          </div>
        </div>
      ) : error ? (
        <EmptyState title="Unable to load problems" description={error} />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No matching problems"
          description="Try broadening your search query or clearing active filters."
          action={
            <button
              type="button"
              onClick={resetFilters}
              className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/[0.05]"
            >
              Clear filters
            </button>
          }
        />
      ) : (
        <div className="arena-card overflow-hidden rounded-2xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/[0.07] bg-[#10121B] text-xs uppercase tracking-wider text-slate-400">
                  <th className="w-12 px-4 py-3 text-center font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Problem</th>
                  <th className="px-4 py-3 font-medium">Topic</th>
                  <th className="px-4 py-3 font-medium">Difficulty</th>
                  <th className="px-4 py-3 text-right font-medium">Accept.</th>
                  <th className="px-4 py-3 text-right font-medium">Points</th>
                  <th className="w-14 px-4 py-3 text-center font-medium">Save</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {filtered.map((prob) => (
                  <tr key={prob.slug} className="group transition hover:bg-white/[0.025]">
                    <td className="px-4 py-3.5 text-center">
                      {prob.solved ? (
                        <CheckCircle2 className="mx-auto h-4 w-4 text-emerald-400" />
                      ) : (
                        <Circle className="mx-auto h-4 w-4 text-slate-600" />
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <Link
                        to={`/workspace/${prob.slug}`}
                        className="inline-flex items-center gap-1.5 font-medium text-slate-100 transition group-hover:text-sky-400"
                      >
                        <span className="font-mono text-xs text-slate-500 tabular-nums">
                          {String(prob.number).padStart(2, '0')}
                        </span>
                        {prob.title}
                        <ArrowUpRight className="h-3.5 w-3.5 opacity-0 transition group-hover:opacity-100" />
                      </Link>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {prob.tags.slice(0, 3).map((tag) => (
                          <span
                            key={tag}
                            className="rounded bg-white/[0.04] px-1.5 py-0.5 text-[10px] text-slate-400"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-300">{prob.topic}</td>
                    <td className="px-4 py-3.5">
                      <DifficultyBadge difficulty={prob.difficulty} />
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-400 tabular-nums">
                      {prob.acceptanceRate.toFixed(1)}%
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs text-sky-300 tabular-nums">
                      {prob.points}
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <button
                        type="button"
                        onClick={() => void handleBookmark(prob.slug, prob.title)}
                        className={`rounded-lg p-1.5 transition hover:bg-white/[0.06] ${
                          prob.bookmarked ? 'text-violet-400' : 'text-slate-500 hover:text-slate-200'
                        }`}
                        aria-label={prob.bookmarked ? 'Remove bookmark' : 'Bookmark problem'}
                      >
                        <Bookmark
                          className="h-4 w-4"
                          fill={prob.bookmarked ? 'currentColor' : 'none'}
                        />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Layout>
  );
};

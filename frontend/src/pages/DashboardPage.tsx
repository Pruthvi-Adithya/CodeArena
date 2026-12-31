import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  BarChart,
  Bar,
  CartesianGrid,
} from 'recharts';
import {
  CheckCircle2,
  Flame,
  Trophy,
  Target,
  ArrowRight,
  Clock,
  Sparkles,
  Loader2,
} from 'lucide-react';
import { Layout } from '../components/Layout';
import { ModeBanner } from '../components/ModeBanner';
import { DifficultyBadge } from '../components/DifficultyBadge';
import { StatusBadge } from '../components/StatusBadge';
import { EmptyState } from '../components/EmptyState';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../lib/api';
import type { DashboardStatsResponse, ProblemSummary } from '../types';

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [recommended, setRecommended] = useState<ProblemSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        setLoading(true);
        const [statsRes, problemsRes] = await Promise.all([
          api.getDashboardStats(),
          api.getProblems(),
        ]);
        if (!active) return;
        setStats(statsRes);
        const unsolved = problemsRes.problems.filter((p) => !p.solved).slice(0, 4);
        setRecommended(unsolved.length > 0 ? unsolved : problemsRes.problems.slice(0, 4));
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load dashboard.');
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  const profile = stats?.profile;
  const totalSolved = profile?.solvedProblemSlugs.length ?? 0;
  const totalProblems = stats?.totalProblems ?? 23;
  const acceptanceRate =
    profile && profile.totalSubmissions > 0
      ? Math.round((profile.acceptedSubmissions / profile.totalSubmissions) * 100)
      : 0;

  return (
    <Layout>
      <ModeBanner />

      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-widest text-sky-400">Overview</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Welcome back, {user?.displayName.split(' ')[0] ?? 'Coder'}
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Track your algorithmic velocity, recent verdicts, and next recommended challenges.
          </p>
        </div>
        <Link
          to="/problems"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-600/20 transition hover:brightness-110"
        >
          Solve a Problem
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {loading ? (
        <div className="flex min-h-[40vh] items-center justify-center">
          <div className="flex items-center gap-2 text-sm text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin text-violet-400" />
            Loading analytics…
          </div>
        </div>
      ) : error ? (
        <EmptyState title="Could not load dashboard" description={error} />
      ) : (
        <div className="space-y-6">
          {/* Stat Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="arena-card rounded-2xl p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">Problems Solved</span>
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              </div>
              <p className="mt-3 text-3xl font-bold text-white tabular-nums">
                {totalSolved}
                <span className="ml-1.5 text-sm font-normal text-slate-500">/ {totalProblems}</span>
              </p>
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-400 to-violet-500 transition-all"
                  style={{ width: `${Math.min(100, (totalSolved / Math.max(totalProblems, 1)) * 100)}%` }}
                />
              </div>
            </div>

            <div className="arena-card rounded-2xl p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">Total Points</span>
                <Trophy className="h-4 w-4 text-violet-400" />
              </div>
              <p className="mt-3 text-3xl font-bold text-white tabular-nums">
                {(profile?.points ?? 0).toLocaleString()}
              </p>
              <p className="mt-2 text-xs text-slate-400">
                Acceptance rate: <span className="text-slate-200">{acceptanceRate}%</span>
              </p>
            </div>

            <div className="arena-card rounded-2xl p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">Daily Streak</span>
                <Flame className="h-4 w-4 text-orange-400" />
              </div>
              <p className="mt-3 text-3xl font-bold text-white tabular-nums">
                {profile?.streak ?? 0}
                <span className="ml-1.5 text-sm font-normal text-slate-500">
                  {(profile?.streak ?? 0) === 1 ? 'day' : 'days'}
                </span>
              </p>
              <p className="mt-2 text-xs text-slate-400">
                Best streak:{' '}
                <span className="text-slate-200">
                  {profile?.longestStreak ?? 0}{' '}
                  {(profile?.longestStreak ?? 0) === 1 ? 'day' : 'days'}
                </span>
              </p>
            </div>

            <div className="arena-card rounded-2xl p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">Difficulty Breakdown</span>
                <Target className="h-4 w-4 text-sky-400" />
              </div>
              <div className="mt-3 space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-emerald-400">Easy</span>
                  <span className="font-mono text-slate-200 tabular-nums">
                    {profile?.easySolved ?? 0} / {stats?.totalsByDifficulty.Easy ?? 0}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-amber-400">Medium</span>
                  <span className="font-mono text-slate-200 tabular-nums">
                    {profile?.mediumSolved ?? 0} / {stats?.totalsByDifficulty.Medium ?? 0}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-rose-400">Hard</span>
                  <span className="font-mono text-slate-200 tabular-nums">
                    {profile?.hardSolved ?? 0} / {stats?.totalsByDifficulty.Hard ?? 0}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Charts */}
          <div className="grid gap-5 lg:grid-cols-12">
            <div className="arena-card rounded-2xl p-5 lg:col-span-7">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-white">Submission Activity</h2>
                  <p className="text-xs text-slate-400">Last 14 days</p>
                </div>
                <span className="font-mono text-xs text-slate-400 tabular-nums">
                  {profile?.totalSubmissions ?? 0} total
                </span>
              </div>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={stats?.dailyActivity ?? []}>
                    <defs>
                      <linearGradient id="caArea" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366F1" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#38BDF8" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="rgba(148,163,184,0.08)" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fill: '#64748b', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      interval="preserveStartEnd"
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fill: '#64748b', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      width={28}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#111420',
                        border: '1px solid rgba(148,163,184,0.2)',
                        borderRadius: '10px',
                        fontSize: '12px',
                        color: '#e2e8f0',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="submissions"
                      stroke="#818CF8"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#caArea)"
                      isAnimationActive={false}
                      dot={{ r: 3, fill: '#818CF8', strokeWidth: 0 }}
                      activeDot={{ r: 5, fill: '#38BDF8', strokeWidth: 0 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="arena-card rounded-2xl p-5 lg:col-span-5">
              <div className="mb-4">
                <h2 className="text-sm font-semibold text-white">Topic Coverage</h2>
                <p className="text-xs text-slate-400">Solved vs available per topic</p>
              </div>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={stats?.topicBreakdown ?? []}
                    layout="vertical"
                    margin={{ left: 10, right: 10 }}
                  >
                    <CartesianGrid stroke="rgba(148,163,184,0.06)" horizontal={false} />
                    <XAxis
                      type="number"
                      allowDecimals={false}
                      tick={{ fill: '#64748b', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      dataKey="topic"
                      type="category"
                      width={110}
                      tick={{ fill: '#94a3b8', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#111420',
                        border: '1px solid rgba(148,163,184,0.2)',
                        borderRadius: '10px',
                        fontSize: '12px',
                        color: '#e2e8f0',
                      }}
                    />
                    <Bar dataKey="total" name="Total" fill="rgba(148,163,184,0.16)" radius={[0, 4, 4, 0]} />
                    <Bar dataKey="solved" name="Solved" fill="#38BDF8" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Bottom Split: Recent Submissions & Recommended */}
          <div className="grid gap-5 lg:grid-cols-12">
            <div className="arena-card rounded-2xl p-5 lg:col-span-7">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
                  <Clock className="h-4 w-4 text-sky-400" />
                  Recent Submissions
                </h2>
                <Link to="/profile" className="text-xs font-medium text-sky-400 hover:text-sky-300">
                  View all
                </Link>
              </div>
              {stats && stats.recentSubmissions.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-white/[0.07] text-slate-400">
                        <th className="pb-2.5 font-medium">Problem</th>
                        <th className="pb-2.5 font-medium">Language</th>
                        <th className="pb-2.5 font-medium">Verdict</th>
                        <th className="pb-2.5 text-right font-medium">Runtime</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.05]">
                      {stats.recentSubmissions.map((sub) => (
                        <tr key={sub.id} className="transition hover:bg-white/[0.02]">
                          <td className="py-3">
                            <Link
                              to={`/workspace/${sub.problemSlug}`}
                              className="font-medium text-slate-100 hover:text-sky-400"
                            >
                              {sub.problemTitle}
                            </Link>
                          </td>
                          <td className="py-3 font-mono uppercase text-slate-400">
                            {sub.language}
                          </td>
                          <td className="py-3">
                            <StatusBadge verdict={sub.verdict} compact />
                          </td>
                          <td className="py-3 text-right font-mono text-slate-400 tabular-nums">
                            {sub.executionTimeMs !== null ? `${sub.executionTimeMs} ms` : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="py-8 text-center text-xs text-slate-400">
                  No submissions yet. Open any problem and click Submit to record your first run.
                </p>
              )}
            </div>

            <div className="arena-card rounded-2xl p-5 lg:col-span-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
                  <Sparkles className="h-4 w-4 text-violet-400" />
                  Recommended Next
                </h2>
                <Link
                  to="/problems"
                  className="text-xs font-medium text-violet-400 hover:text-violet-300"
                >
                  Browse all
                </Link>
              </div>
              <div className="space-y-2.5">
                {recommended.map((prob) => (
                  <Link
                    key={prob.slug}
                    to={`/workspace/${prob.slug}`}
                    className="group flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#0E1018] p-3.5 transition hover:border-violet-500/40"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-100 group-hover:text-sky-300">
                        {prob.number}. {prob.title}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {prob.topic} · {prob.points} pts
                      </p>
                    </div>
                    <DifficultyBadge difficulty={prob.difficulty} />
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
};

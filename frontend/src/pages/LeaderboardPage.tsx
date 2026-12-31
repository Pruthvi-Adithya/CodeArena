import React, { useEffect, useState } from 'react';
import { Trophy, Flame, Search, Loader2, Medal, FlaskConical } from 'lucide-react';
import { Layout } from '../components/Layout';
import { EmptyState } from '../components/EmptyState';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../lib/api';
import type { LeaderboardEntry } from '../types';

export const LeaderboardPage: React.FC = () => {
  const { user } = useAuth();
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [isSampleData, setIsSampleData] = useState(false);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        setLoading(true);
        const res = await api.getLeaderboard(search.trim() || undefined);
        if (active) {
          setEntries(res.entries);
          setIsSampleData(res.isSampleData);
        }
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Could not load leaderboard.');
      } finally {
        if (active) setLoading(false);
      }
    };
    const timer = window.setTimeout(() => void load(), 180);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [search]);

  const topThree = entries.slice(0, 3);

  return (
    <Layout>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-widest text-amber-400">Rankings</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Global Leaderboard
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Top competitors ranked by points, solved challenges, and active streak.
          </p>
        </div>

        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search coder or country…"
            className="w-full rounded-xl border border-white/10 bg-[#11131C] py-2 pl-9 pr-3 text-sm text-white placeholder-slate-500 outline-none focus:border-violet-500/50"
          />
        </div>
      </div>

      {isSampleData && (
        <div className="mb-5 flex items-center gap-2 rounded-xl border border-amber-500/25 bg-amber-500/[0.06] px-4 py-2.5 text-xs text-amber-200/90">
          <FlaskConical className="h-4 w-4 shrink-0 text-amber-400" />
          Showing sample seeded leaderboard profiles alongside your local session. Configure
          Firestore Admin credentials for live global persistence.
        </div>
      )}

      {loading ? (
        <div className="flex min-h-[40vh] items-center justify-center">
          <div className="flex items-center gap-2 text-sm text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin text-violet-400" />
            Loading rankings…
          </div>
        </div>
      ) : error ? (
        <EmptyState title="Leaderboard unavailable" description={error} />
      ) : entries.length === 0 ? (
        <EmptyState
          title="No coders found"
          description="No leaderboard entries matched your search."
        />
      ) : (
        <div className="space-y-6">
          {/* Podium */}
          {!search && topThree.length === 3 && (
            <div className="grid gap-4 md:grid-cols-3">
              {topThree.map((entry, idx) => {
                const style =
                  idx === 0
                    ? 'border-amber-500/35 bg-gradient-to-b from-amber-500/12 to-[#12141E]'
                    : idx === 1
                      ? 'border-slate-400/25 bg-gradient-to-b from-slate-400/10 to-[#12141E]'
                      : 'border-orange-500/25 bg-gradient-to-b from-orange-500/10 to-[#12141E]';
                const iconColor =
                  idx === 0 ? 'text-amber-400' : idx === 1 ? 'text-slate-300' : 'text-orange-400';

                return (
                  <div key={entry.userId} className={`rounded-2xl border p-5 ${style}`}>
                    <div className="flex items-center justify-between">
                      <span className={`inline-flex items-center gap-1.5 text-xs font-bold ${iconColor}`}>
                        <Medal className="h-4 w-4" />
                        Rank #{entry.rank}
                      </span>
                      <span className="rounded-md border border-white/10 bg-black/25 px-2 py-0.5 font-mono text-[10px] text-slate-300">
                        {entry.country}
                      </span>
                    </div>
                    <p className="mt-4 text-lg font-bold text-white">{entry.displayName}</p>
                    <div className="mt-3 flex items-baseline justify-between">
                      <p className="font-mono text-2xl font-bold text-gradient-arena tabular-nums">
                        {entry.points.toLocaleString()}
                        <span className="ml-1 text-xs font-normal text-slate-400">pts</span>
                      </p>
                      <span className="text-xs text-slate-400 tabular-nums">
                        {entry.solvedCount} solved
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Rankings Table */}
          <div className="arena-card overflow-hidden rounded-2xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-white/[0.07] bg-[#10121B] text-xs uppercase tracking-wider text-slate-400">
                    <th className="w-20 px-4 py-3 font-medium">Rank</th>
                    <th className="px-4 py-3 font-medium">Coder</th>
                    <th className="px-4 py-3 text-right font-medium">Solved</th>
                    <th className="px-4 py-3 text-right font-medium">E / M / H</th>
                    <th className="px-4 py-3 text-right font-medium">Acceptance</th>
                    <th className="px-4 py-3 text-right font-medium">Streak</th>
                    <th className="px-4 py-3 text-right font-medium">Points</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {entries.map((entry) => {
                    const isMe = user && entry.userId === user.uid;
                    return (
                      <tr
                        key={entry.userId}
                        className={`transition ${
                          isMe ? 'bg-violet-500/[0.08]' : 'hover:bg-white/[0.02]'
                        }`}
                      >
                        <td className="px-4 py-3.5 font-mono text-xs font-semibold tabular-nums">
                          {entry.rank <= 3 ? (
                            <span className="inline-flex items-center gap-1 text-amber-300">
                              <Trophy className="h-3.5 w-3.5" />#{entry.rank}
                            </span>
                          ) : (
                            <span className="text-slate-400">#{entry.rank}</span>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2.5">
                            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-sky-500/80 to-violet-600/80 text-xs font-bold text-white">
                              {entry.displayName.charAt(0).toUpperCase()}
                            </span>
                            <div>
                              <p className="font-medium text-white">
                                {entry.displayName}
                                {isMe && (
                                  <span className="ml-2 rounded bg-violet-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-violet-300">
                                    You
                                  </span>
                                )}
                              </p>
                              <p className="text-[11px] text-slate-500">{entry.country}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-200 tabular-nums">
                          {entry.solvedCount}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums">
                          <span className="text-emerald-400">{entry.easySolved}</span>
                          <span className="mx-1 text-slate-600">/</span>
                          <span className="text-amber-400">{entry.mediumSolved}</span>
                          <span className="mx-1 text-slate-600">/</span>
                          <span className="text-rose-400">{entry.hardSolved}</span>
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-400 tabular-nums">
                          {entry.acceptanceRate.toFixed(1)}%
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono text-xs text-orange-300 tabular-nums">
                          <span className="inline-flex items-center gap-1">
                            <Flame className="h-3.5 w-3.5 text-orange-400" />
                            {entry.streak}d
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono text-sm font-semibold text-sky-300 tabular-nums">
                          {entry.points.toLocaleString()}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
};

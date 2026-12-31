import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Flame,
  Trophy,
  Globe,
  Github,
  Save,
  Loader2,
  Bookmark,
} from 'lucide-react';
import { Layout } from '../components/Layout';
import { ModeBanner } from '../components/ModeBanner';
import { StatusBadge } from '../components/StatusBadge';
import { DifficultyBadge } from '../components/DifficultyBadge';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { api } from '../lib/api';
import type { ProblemSummary, SubmissionRecord } from '../types';

export const ProfilePage: React.FC = () => {
  const { user, profile, setProfile } = useAuth();
  const { notify } = useToast();

  const [submissions, setSubmissions] = useState<SubmissionRecord[]>([]);
  const [problems, setProblems] = useState<ProblemSummary[]>([]);
  const [loading, setLoading] = useState(true);

  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [country, setCountry] = useState('');
  const [github, setGithub] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        setLoading(true);
        const [profRes, subRes, probRes] = await Promise.all([
          api.getMyProfile(),
          api.getSubmissions({ limit: 40 }),
          api.getProblems(),
        ]);
        if (!active) return;
        setProfile(profRes.profile);
        setDisplayName(profRes.profile.displayName);
        setBio(profRes.profile.bio ?? '');
        setCountry(profRes.profile.country ?? '');
        setGithub(profRes.profile.github ?? '');
        setSubmissions(subRes.submissions);
        setProblems(probRes.problems);
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [setProfile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { profile: updated } = await api.updateMyProfile({
        displayName: displayName.trim(),
        bio: bio.trim(),
        country: country.trim(),
        github: github.trim(),
      });
      setProfile(updated);
      notify('Profile updated', 'success', 'Your public profile details were saved.');
    } catch (err) {
      notify('Save failed', 'error', err instanceof Error ? err.message : 'Could not save.');
    } finally {
      setSaving(false);
    }
  };

  const solvedProblems = problems.filter((p) =>
    profile?.solvedProblemSlugs.includes(p.slug),
  );
  const bookmarkedProblems = problems.filter((p) =>
    profile?.bookmarkedProblemSlugs.includes(p.slug),
  );
  const acceptanceRate =
    profile && profile.totalSubmissions > 0
      ? ((profile.acceptedSubmissions / profile.totalSubmissions) * 100).toFixed(1)
      : '0.0';

  return (
    <Layout>
      <ModeBanner />

      {loading ? (
        <div className="flex min-h-[40vh] items-center justify-center">
          <div className="flex items-center gap-2 text-sm text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin text-violet-400" />
            Loading profile…
          </div>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left column: Profile summary & edit form */}
          <div className="space-y-5 lg:col-span-4">
            <div className="arena-card rounded-2xl p-6">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500 to-violet-600 text-2xl font-bold text-white shadow-lg shadow-violet-600/25">
                  {(profile?.displayName ?? user?.displayName ?? 'C').charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <h1 className="truncate text-lg font-bold text-white">
                    {profile?.displayName ?? user?.displayName}
                  </h1>
                  <p className="truncate text-xs text-slate-400">{profile?.email ?? user?.email}</p>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-3 gap-2 border-t border-white/[0.07] pt-5 text-center">
                <div>
                  <p className="flex items-center justify-center gap-1 font-mono text-lg font-bold text-white tabular-nums">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    {profile?.solvedProblemSlugs.length ?? 0}
                  </p>
                  <p className="text-[11px] text-slate-400">Solved</p>
                </div>
                <div>
                  <p className="flex items-center justify-center gap-1 font-mono text-lg font-bold text-white tabular-nums">
                    <Trophy className="h-4 w-4 text-violet-400" />
                    {profile?.points ?? 0}
                  </p>
                  <p className="text-[11px] text-slate-400">Points</p>
                </div>
                <div>
                  <p className="flex items-center justify-center gap-1 font-mono text-lg font-bold text-white tabular-nums">
                    <Flame className="h-4 w-4 text-orange-400" />
                    {profile?.streak ?? 0}d
                  </p>
                  <p className="text-[11px] text-slate-400">Streak</p>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#0D0F16] px-3 py-2 text-xs text-slate-300">
                <span>Acceptance Rate</span>
                <span className="font-mono text-sky-300 tabular-nums">{acceptanceRate}%</span>
              </div>
            </div>

            <form onSubmit={handleSave} className="arena-card space-y-4 rounded-2xl p-6">
              <h2 className="text-sm font-semibold text-white">Edit Profile</h2>

              <div>
                <label className="mb-1 block text-xs text-slate-400">Display Name</label>
                <input
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#0C0E14] px-3 py-2 text-sm text-white outline-none focus:border-violet-500/50"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-slate-400">Bio</label>
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  rows={3}
                  className="w-full rounded-xl border border-white/10 bg-[#0C0E14] px-3 py-2 text-sm text-white outline-none focus:border-violet-500/50"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 flex items-center gap-1 text-xs text-slate-400">
                    <Globe className="h-3 w-3" /> Country
                  </label>
                  <input
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    placeholder="IN / US / DE"
                    className="w-full rounded-xl border border-white/10 bg-[#0C0E14] px-3 py-2 text-sm text-white outline-none focus:border-violet-500/50"
                  />
                </div>
                <div>
                  <label className="mb-1 flex items-center gap-1 text-xs text-slate-400">
                    <Github className="h-3 w-3" /> GitHub
                  </label>
                  <input
                    value={github}
                    onChange={(e) => setGithub(e.target.value)}
                    placeholder="username"
                    className="w-full rounded-xl border border-white/10 bg-[#0C0E14] px-3 py-2 text-sm text-white outline-none focus:border-violet-500/50"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-violet-600 py-2.5 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Save Changes
              </button>
            </form>
          </div>

          {/* Right column: Solved problems, Bookmarks, Submissions */}
          <div className="space-y-6 lg:col-span-8">
            <div className="arena-card rounded-2xl p-6">
              <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold text-white">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                Solved Problems ({solvedProblems.length})
              </h2>
              {solvedProblems.length === 0 ? (
                <p className="text-xs text-slate-400">
                  No solved problems yet. Head over to{' '}
                  <Link to="/problems" className="text-sky-400 hover:underline">
                    Problems
                  </Link>{' '}
                  to solve your first challenge.
                </p>
              ) : (
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {solvedProblems.map((prob) => (
                    <Link
                      key={prob.slug}
                      to={`/workspace/${prob.slug}`}
                      className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#0E1018] px-3.5 py-2.5 transition hover:border-emerald-500/40"
                    >
                      <span className="truncate text-xs font-medium text-slate-100">
                        {prob.number}. {prob.title}
                      </span>
                      <DifficultyBadge difficulty={prob.difficulty} />
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {bookmarkedProblems.length > 0 && (
              <div className="arena-card rounded-2xl p-6">
                <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold text-white">
                  <Bookmark className="h-4 w-4 text-violet-400" />
                  Bookmarked ({bookmarkedProblems.length})
                </h2>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {bookmarkedProblems.map((prob) => (
                    <Link
                      key={prob.slug}
                      to={`/workspace/${prob.slug}`}
                      className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#0E1018] px-3.5 py-2.5 transition hover:border-violet-500/40"
                    >
                      <span className="truncate text-xs font-medium text-slate-100">
                        {prob.number}. {prob.title}
                      </span>
                      <DifficultyBadge difficulty={prob.difficulty} />
                    </Link>
                  ))}
                </div>
              </div>
            )}

            <div className="arena-card rounded-2xl p-6">
              <h2 className="mb-4 text-sm font-semibold text-white">Submission History</h2>
              {submissions.length === 0 ? (
                <p className="text-xs text-slate-400">No submissions recorded yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-white/[0.07] text-slate-400">
                        <th className="pb-2.5 font-medium">Problem</th>
                        <th className="pb-2.5 font-medium">Verdict</th>
                        <th className="pb-2.5 font-medium">Language</th>
                        <th className="pb-2.5 text-right font-medium">Tests</th>
                        <th className="pb-2.5 text-right font-medium">When</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.05]">
                      {submissions.map((sub) => (
                        <tr key={sub.id} className="hover:bg-white/[0.02]">
                          <td className="py-3">
                            <Link
                              to={`/workspace/${sub.problemSlug}`}
                              className="font-medium text-slate-100 hover:text-sky-400"
                            >
                              {sub.problemTitle}
                            </Link>
                          </td>
                          <td className="py-3">
                            <StatusBadge verdict={sub.verdict} compact />
                          </td>
                          <td className="py-3 font-mono uppercase text-slate-400">
                            {sub.language}
                          </td>
                          <td className="py-3 text-right font-mono text-slate-300 tabular-nums">
                            {sub.passedCount}/{sub.totalCount}
                          </td>
                          <td className="py-3 text-right text-slate-500">
                            {new Date(sub.createdAt).toLocaleString([], {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
};

import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Code2,
  Cpu,
  Flame,
  ShieldCheck,
  Terminal,
  Trophy,
  Zap,
  CheckCircle2,
} from 'lucide-react';
import { Logo } from '../components/Logo';
import { useAuth } from '../contexts/AuthContext';

const features = [
  {
    icon: Terminal,
    title: 'Multi-Language Execution',
    description:
      'Write and test Python 3, Java, and C++ 17 solutions in a VS Code–powered Monaco editor with instant verdict reporting via Judge0.',
    accent: 'text-sky-400 bg-sky-500/10 border-sky-500/20',
  },
  {
    icon: ShieldCheck,
    title: 'Isolated Hidden Test Cases',
    description:
      'Untrusted code never runs on our web server. Hidden validation suites stay strictly server-side for fair competitive scoring.',
    accent: 'text-violet-400 bg-violet-500/10 border-violet-500/20',
  },
  {
    icon: Flame,
    title: 'Streaks & Analytics',
    description:
      'Track Easy, Medium, and Hard mastery, topic coverage, daily submission cadence, and personal best coding streaks.',
    accent: 'text-orange-400 bg-orange-500/10 border-orange-500/20',
  },
  {
    icon: Trophy,
    title: 'Global Leaderboards',
    description:
      'Earn points on every first-time accepted problem, climb ranked tiers, and benchmark your acceptance rate worldwide.',
    accent: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  },
];

const previewLines = [
  { num: 1, text: 'def two_sum(nums, target):', cls: 'text-violet-300' },
  { num: 2, text: '    seen = {}', cls: 'text-slate-300' },
  { num: 3, text: '    for i, x in enumerate(nums):', cls: 'text-sky-300' },
  { num: 4, text: '        if target - x in seen:', cls: 'text-sky-300' },
  { num: 5, text: '            return [seen[target - x], i]', cls: 'text-emerald-300' },
  { num: 6, text: '        seen[x] = i', cls: 'text-slate-300' },
];

export const LandingPage: React.FC = () => {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-[#0A0B0F] text-slate-100">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-[#0A0B0F]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Logo size="md" />
          <div className="flex items-center gap-3">
            <Link
              to="/problems"
              className="hidden text-sm font-medium text-slate-300 transition hover:text-white sm:inline-block"
            >
              Problems
            </Link>
            <Link
              to="/leaderboard"
              className="hidden text-sm font-medium text-slate-300 transition hover:text-white sm:inline-block"
            >
              Leaderboard
            </Link>
            {user ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-sky-500 to-violet-600 px-4 py-2 text-sm font-medium text-white shadow-lg shadow-violet-600/25 transition hover:brightness-110"
              >
                Open Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/auth"
                  className="rounded-lg border border-white/10 px-3.5 py-2 text-sm font-medium text-slate-200 transition hover:border-white/20 hover:bg-white/[0.04]"
                >
                  Login
                </Link>
                <Link
                  to="/auth?mode=register"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-sky-500 to-violet-600 px-4 py-2 text-sm font-medium text-white shadow-lg shadow-violet-600/25 transition hover:brightness-110"
                >
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-white/[0.06]">
        <div className="bg-arena-grid pointer-events-none absolute inset-0 opacity-60" />
        <div
          className="pointer-events-none absolute -top-40 left-1/2 h-[480px] w-[900px] -translate-x-1/2 rounded-full blur-[120px]"
          style={{
            background:
              'radial-gradient(circle, rgba(99,102,241,0.22) 0%, rgba(56,189,248,0.12) 45%, transparent 75%)',
          }}
        />

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-28">
          <div className="lg:col-span-6">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-violet-500/25 bg-violet-500/10 px-3.5 py-1 text-xs font-medium text-violet-300">
              <Zap className="h-3.5 w-3.5 text-sky-400" />
              Python 3 · Java · C++ 17 · Judge0 Powered
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl lg:leading-[1.08]">
              Sharpen algorithms in the{' '}
              <span className="text-gradient-arena">modern coding arena</span>.
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-400 sm:text-lg">
              CodeArena unites curated algorithmic challenges, a responsive Monaco IDE, isolated
              Judge0 execution, and real-time analytics—engineered for developers who treat problem
              solving like a craft.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                to={user ? '/dashboard' : '/auth?mode=register'}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 via-indigo-500 to-violet-600 px-6 py-3 text-sm font-semibold text-white shadow-xl shadow-indigo-600/25 transition hover:scale-[1.01] hover:brightness-110"
              >
                {user ? 'Go to Dashboard' : 'Get Started Free'}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/problems"
                className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-6 py-3 text-sm font-semibold text-slate-200 transition hover:border-white/20 hover:bg-white/[0.06]"
              >
                <Code2 className="h-4 w-4 text-sky-400" />
                Browse 23 Problems
              </Link>
            </div>

            <div className="mt-10 grid max-w-md grid-cols-3 gap-6 border-t border-white/[0.07] pt-6">
              <div>
                <p className="text-2xl font-bold text-white tabular-nums">23+</p>
                <p className="text-xs text-slate-400">Curated Problems</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-white tabular-nums">3</p>
                <p className="text-xs text-slate-400">Core Languages</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-white tabular-nums">6</p>
                <p className="text-xs text-slate-400">DSA Topics</p>
              </div>
            </div>
          </div>

          {/* Code Workspace Visual Preview */}
          <div className="lg:col-span-6">
            <div className="arena-card overflow-hidden rounded-2xl shadow-2xl shadow-black/60">
              <div className="flex items-center justify-between border-b border-white/[0.07] bg-[#10121B] px-4 py-2.5">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-500/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-500/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/80" />
                  <span className="ml-2 font-mono text-xs text-slate-400">
                    01-two-sum / main.py
                  </span>
                </div>
                <span className="rounded border border-sky-500/25 bg-sky-500/10 px-2 py-0.5 font-mono text-[10px] font-medium text-sky-300">
                  Python 3
                </span>
              </div>

              <div className="bg-[#0C0E14] px-4 py-5 font-mono text-xs leading-6 sm:text-[13px]">
                {previewLines.map((line) => (
                  <div key={line.num} className="flex gap-4">
                    <span className="w-5 select-none text-right text-slate-600 tabular-nums">
                      {line.num}
                    </span>
                    <pre className={line.cls}>{line.text}</pre>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] bg-[#10121B] px-4 py-3">
                <div className="inline-flex items-center gap-2 text-xs font-medium text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" />
                  Accepted · 4 / 4 test cases passed
                </div>
                <div className="flex items-center gap-4 font-mono text-[11px] text-slate-400 tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <Cpu className="h-3.5 w-3.5 text-violet-400" />
                    34 ms
                  </span>
                  <span>10.8 MB</span>
                  <span className="text-sky-400">+100 pts</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Highlights */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mb-12 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-sky-400">
            Built for Serious Practice
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-white">
            Everything you need from draft to accepted verdict.
          </h2>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {features.map(({ icon: Icon, title, description, accent }) => (
            <div key={title} className="arena-card arena-card-hover rounded-2xl p-6">
              <div
                className={`mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl border ${accent}`}
              >
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="text-base font-semibold text-white">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">{description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/[0.06] bg-[#08090D]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <Logo size="sm" />
          <p>Competitive programming platform · React, Express, Firebase &amp; Judge0</p>
        </div>
      </footer>
    </div>
  );
};

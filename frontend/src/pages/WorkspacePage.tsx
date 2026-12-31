import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  Clock,
  Cpu,
  FlaskConical,
  Loader2,
  Play,
  RotateCcw,
  Send,
  Terminal,
  Lock,
  XCircle,
  History,
} from 'lucide-react';
import { Layout } from '../components/Layout';
import { DifficultyBadge } from '../components/DifficultyBadge';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { api } from '../lib/api';
import type {
  ExecutionSummary,
  LanguageKey,
  ProblemDetail,
  SubmissionRecord,
} from '../types';

const LANG_OPTIONS: Array<{ id: LanguageKey; label: string; monaco: string; file: string }> = [
  { id: 'python', label: 'Python 3', monaco: 'python', file: 'main.py' },
  { id: 'java', label: 'Java', monaco: 'java', file: 'Main.java' },
  { id: 'cpp', label: 'C++ 17', monaco: 'cpp', file: 'main.cpp' },
];

export const WorkspacePage: React.FC = () => {
  const { slug = 'two-sum' } = useParams<{ slug: string }>();
  const { user, health, refreshProfile } = useAuth();
  const { notify } = useToast();

  const [problem, setProblem] = useState<ProblemDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [language, setLanguage] = useState<LanguageKey>('python');
  const [codeByLang, setCodeByLang] = useState<Record<LanguageKey, string>>({
    python: '',
    java: '',
    cpp: '',
  });
  const [leftTab, setLeftTab] = useState<'description' | 'submissions'>('description');
  const [bottomTab, setBottomTab] = useState<'results' | 'custom'>('results');
  const [customInput, setCustomInput] = useState('');
  const [useCustomInput, setUseCustomInput] = useState(false);

  const [executing, setExecuting] = useState<'run' | 'submit' | null>(null);
  const [result, setResult] = useState<ExecutionSummary | null>(null);
  const [submissions, setSubmissions] = useState<SubmissionRecord[]>([]);
  const [splitPercent, setSplitPercent] = useState(44);
  const [mobilePane, setMobilePane] = useState<'problem' | 'code'>('code');
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true,
  );

  useEffect(() => {
    const onResize = () => setIsDesktop(window.innerWidth >= 1024);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        setLoading(true);
        setError('');
        setResult(null);
        const { problem: detail } = await api.getProblem(slug);
        if (!active) return;
        setProblem(detail);
        setCodeByLang(detail.starterCode);
        setCustomInput(detail.examples[0]?.input ?? '');
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Could not load problem.');
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [slug, user?.uid]);

  useEffect(() => {
    if (!user || leftTab !== 'submissions') return;
    api
      .getSubmissions({ problemSlug: slug, limit: 20 })
      .then((res) => setSubmissions(res.submissions))
      .catch(() => {});
  }, [user, slug, leftTab, result]);

  const currentLangMeta = LANG_OPTIONS.find((l) => l.id === language) ?? LANG_OPTIONS[0];

  const handleEditorMount = (_editor: unknown, monaco: typeof import('monaco-editor')) => {
    monaco.editor.defineTheme('codearena-dark', {
      base: 'vs-dark',
      inherit: true,
      rules: [
        { token: 'comment', foreground: '5b6478', fontStyle: 'italic' },
        { token: 'keyword', foreground: 'a78bfa' },
        { token: 'string', foreground: '6ee7b7' },
        { token: 'number', foreground: '38bdf8' },
        { token: 'type', foreground: '93c5fd' },
      ],
      colors: {
        'editor.background': '#0C0E14',
        'editor.foreground': '#E2E8F0',
        'editorLineNumber.foreground': '#475569',
        'editorLineNumber.activeForeground': '#A78BFA',
        'editor.selectionBackground': '#6366F140',
        'editor.lineHighlightBackground': '#14182480',
        'editorCursor.foreground': '#38BDF8',
        'editorGutter.background': '#0C0E14',
      },
    });
    monaco.editor.setTheme('codearena-dark');
  };

  const handleRun = async () => {
    if (!problem) return;
    setExecuting('run');
    setBottomTab('results');
    try {
      const summary = await api.runCode({
        problemSlug: problem.slug,
        language,
        code: codeByLang[language],
        customInput: useCustomInput ? customInput : undefined,
      });
      setResult(summary);
      if (
        summary.verdict === 'Validation Unavailable' ||
        summary.verdict === 'Validation Inconclusive'
      ) {
        notify(summary.verdict, 'info', summary.validationMessage);
      } else {
        notify(
          summary.isSimulated ? `Simulated Run: ${summary.verdict}` : `Run: ${summary.verdict}`,
          summary.verdict === 'Accepted' ? 'success' : 'info',
          summary.isSimulated ? 'Static check only — not saved to submission history.' : 'Sample tests finished.',
        );
      }
    } catch (err) {
      notify('Run failed', 'error', err instanceof Error ? err.message : 'Execution error.');
    } finally {
      setExecuting(null);
    }
  };

  const handleSubmit = async () => {
    if (!problem) return;
    setExecuting('submit');
    setBottomTab('results');
    try {
      const summary = await api.submitCode({
        problemSlug: problem.slug,
        language,
        code: codeByLang[language],
      });
      setResult(summary);
      if (
        summary.verdict === 'Validation Unavailable' ||
        summary.verdict === 'Validation Inconclusive'
      ) {
        notify(summary.verdict, 'info', summary.validationMessage);
      } else if (summary.verdict === 'Accepted') {
        setProblem((prev) => (prev ? { ...prev, solved: true } : prev));
        void refreshProfile();
        notify(
          summary.isSimulated ? 'Accepted (Simulated Validation)' : 'Accepted!',
          'success',
          summary.newlySolved ? `+${summary.pointsAwarded} points awarded.` : 'All test cases passed.',
        );
      } else {
        notify(
          summary.verdict,
          'error',
          `${summary.passedCount}/${summary.totalCount} passed · ${summary.failedCount} failed.`,
        );
      }
    } catch (err) {
      notify('Submission failed', 'error', err instanceof Error ? err.message : 'Execution error.');
    } finally {
      setExecuting(null);
    }
  };

  const handleReset = () => {
    if (!problem) return;
    setCodeByLang((prev) => ({ ...prev, [language]: problem.starterCode[language] }));
    notify('Code reset', 'info', `Restored ${currentLangMeta.label} starter template.`);
  };

  const handleBookmark = async () => {
    if (!problem) return;
    if (!user) {
      notify('Sign in required', 'info', 'Sign in to bookmark problems.');
      return;
    }
    try {
      const res = await api.toggleBookmark(problem.slug);
      setProblem((prev) => (prev ? { ...prev, bookmarked: res.bookmarked } : prev));
      void refreshProfile();
      notify(res.bookmarked ? 'Bookmarked' : 'Removed bookmark', 'success', problem.title);
    } catch {
      notify('Bookmark failed', 'error');
    }
  };

  const startResize = (e: React.MouseEvent) => {
    e.preventDefault();
    const onMove = (ev: MouseEvent) => {
      const pct = (ev.clientX / window.innerWidth) * 100;
      setSplitPercent(Math.min(62, Math.max(28, pct)));
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const langAvailabilityList = health?.integrations.validation?.languages ?? health?.integrations.judge0.languages ?? [];
  const currentLangAvailability = langAvailabilityList.find((l) => l.id === language);
  const validationIsSimulated =
    health?.integrations.judge0.mode === 'simulated' ||
    health?.integrations.judge0.mode === 'demo' ||
    Boolean(result?.isSimulated);

  return (
    <Layout fullWidth>
      {loading ? (
        <div className="flex h-[calc(100vh-56px)] items-center justify-center">
          <div className="flex items-center gap-2 text-sm text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin text-violet-400" />
            Loading workspace…
          </div>
        </div>
      ) : error || !problem ? (
        <div className="mx-auto max-w-xl px-4 py-16 text-center">
          <p className="text-lg font-semibold text-white">Problem not found</p>
          <p className="mt-2 text-sm text-slate-400">{error}</p>
          <Link
            to="/problems"
            className="mt-5 inline-flex items-center gap-2 rounded-lg border border-white/10 px-4 py-2 text-sm text-slate-200 hover:bg-white/[0.05]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Problems
          </Link>
        </div>
      ) : (
        <div className="flex h-[calc(100vh-56px)] flex-col overflow-hidden">
          {/* Workspace Sub-toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] bg-[#0D0F16] px-4 py-2">
            <div className="flex items-center gap-3">
              <Link
                to="/problems"
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-400 transition hover:bg-white/[0.05] hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Problems
              </Link>
              <span className="h-4 w-px bg-white/10" />
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs text-slate-500">#{problem.number}</span>
                <span className="text-sm font-semibold text-white">{problem.title}</span>
                <DifficultyBadge difficulty={problem.difficulty} />
                {problem.solved && (
                  <span className="hidden items-center gap-1 rounded-md border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-400 sm:inline-flex">
                    <CheckCircle2 className="h-3 w-3" /> Solved
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {validationIsSimulated && (
                <span className="hidden items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-300 lg:inline-flex">
                  <FlaskConical className="h-3.5 w-3.5" />
                  Simulated Validation (AST)
                </span>
              )}
              <button
                type="button"
                onClick={() => void handleBookmark()}
                className={`rounded-lg border border-white/10 p-1.5 transition hover:bg-white/[0.06] ${
                  problem.bookmarked ? 'text-violet-400' : 'text-slate-400'
                }`}
                title="Bookmark problem"
              >
                <Bookmark className="h-4 w-4" fill={problem.bookmarked ? 'currentColor' : 'none'} />
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-white/[0.05] hover:text-white"
                title="Reset starter template"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Reset</span>
              </button>
              <button
                type="button"
                disabled={executing !== null}
                onClick={() => void handleRun()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-1.5 text-xs font-semibold text-sky-300 transition hover:bg-sky-500/20 disabled:opacity-50"
              >
                {executing === 'run' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Play className="h-3.5 w-3.5" />
                )}
                Run
              </button>
              <button
                type="button"
                disabled={executing !== null}
                onClick={() => void handleSubmit()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-sky-500 to-violet-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-lg shadow-violet-600/20 transition hover:brightness-110 disabled:opacity-50"
              >
                {executing === 'submit' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                Submit
              </button>
            </div>
          </div>

          {/* Mobile / Tablet Pane Switcher (< 1024px) */}
          <div className="grid grid-cols-2 border-b border-white/[0.07] bg-[#0B0D13] p-1 lg:hidden">
            <button
              type="button"
              onClick={() => setMobilePane('problem')}
              className={`rounded-lg py-1.5 text-xs font-medium transition ${
                mobilePane === 'problem' ? 'bg-white/[0.1] text-white' : 'text-slate-400'
              }`}
            >
              Problem
            </button>
            <button
              type="button"
              onClick={() => setMobilePane('code')}
              className={`rounded-lg py-1.5 text-xs font-medium transition ${
                mobilePane === 'code' ? 'bg-white/[0.1] text-white' : 'text-slate-400'
              }`}
            >
              Code Editor
            </button>
          </div>

          {/* Main Split Workspace */}
          <div className="flex flex-1 flex-col overflow-hidden lg:flex-row">
            {/* Left Panel: Problem Description */}
            <aside
              className={`${
                !isDesktop && mobilePane !== 'problem' ? 'hidden' : 'flex'
              } min-h-0 flex-1 flex-col overflow-hidden border-b border-white/[0.07] bg-[#0B0D13] lg:flex lg:flex-none lg:border-b-0 lg:border-r`}
              style={{ width: isDesktop ? `${splitPercent}%` : '100%' }}
            >
              <div className="flex items-center gap-1 border-b border-white/[0.07] px-3 py-2">
                <button
                  type="button"
                  onClick={() => setLeftTab('description')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    leftTab === 'description'
                      ? 'bg-white/[0.08] text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Description
                </button>
                <button
                  type="button"
                  onClick={() => setLeftTab('submissions')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    leftTab === 'submissions'
                      ? 'bg-white/[0.08] text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <History className="h-3.5 w-3.5" />
                  Submissions
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5 text-sm leading-relaxed">
                {leftTab === 'description' ? (
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                      <span className="rounded-md border border-white/10 bg-white/[0.03] px-2 py-0.5 text-slate-300">
                        {problem.topic}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-sky-400" />
                        {problem.timeLimitMs} ms
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Cpu className="h-3.5 w-3.5 text-violet-400" />
                        {problem.memoryLimitMb} MB
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Lock className="h-3.5 w-3.5 text-slate-500" />
                        {problem.hiddenTestCount} hidden tests
                      </span>
                    </div>

                    <div className="whitespace-pre-line text-slate-200">{problem.description}</div>

                    <div className="grid gap-3 rounded-xl border border-white/[0.07] bg-[#10121B] p-4 text-xs">
                      <div>
                        <p className="font-semibold uppercase tracking-wider text-sky-400">
                          Input Format
                        </p>
                        <p className="mt-1 whitespace-pre-line text-slate-300">
                          {problem.inputFormat}
                        </p>
                      </div>
                      <div className="border-t border-white/[0.06] pt-3">
                        <p className="font-semibold uppercase tracking-wider text-violet-400">
                          Output Format
                        </p>
                        <p className="mt-1 whitespace-pre-line text-slate-300">
                          {problem.outputFormat}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Examples
                      </h3>
                      {problem.examples.map((ex, idx) => (
                        <div
                          key={idx}
                          className="rounded-xl border border-white/[0.07] bg-[#10121B] p-3.5 font-mono text-xs"
                        >
                          <p className="mb-1.5 font-sans text-[11px] font-semibold text-slate-400">
                            Example {idx + 1}
                          </p>
                          <p className="text-slate-500">Input:</p>
                          <pre className="mt-0.5 rounded-lg bg-[#0A0B0F] p-2 text-slate-200">
                            {ex.input}
                          </pre>
                          <p className="mt-2 text-slate-500">Output:</p>
                          <pre className="mt-0.5 rounded-lg bg-[#0A0B0F] p-2 text-emerald-300">
                            {ex.output}
                          </pre>
                          {ex.explanation && (
                            <p className="mt-2 font-sans text-xs text-slate-400">
                              <strong className="text-slate-300">Explanation:</strong>{' '}
                              {ex.explanation}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>

                    <div>
                      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Constraints
                      </h3>
                      <ul className="space-y-1 font-mono text-xs text-slate-300">
                        {problem.constraints.map((c, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-violet-400" />
                            {c}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ) : !user ? (
                  <div className="py-12 text-center text-xs text-slate-400">
                    <Link to="/auth" className="text-sky-400 hover:underline">
                      Sign in
                    </Link>{' '}
                    to view your submission history for this problem.
                  </div>
                ) : submissions.length === 0 ? (
                  <p className="py-12 text-center text-xs text-slate-400">
                    No submissions for this problem yet.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {submissions.map((sub) => (
                      <div
                        key={sub.id}
                        className="rounded-xl border border-white/[0.07] bg-[#10121B] p-3 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <StatusBadge verdict={sub.verdict} compact />
                          <span className="font-mono uppercase text-slate-400">{sub.language}</span>
                        </div>
                        <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400 tabular-nums">
                          <span>
                            {sub.passedCount}/{sub.totalCount} passed
                            {sub.isSimulated ? ' · Simulated' : ''}
                          </span>
                          <span>
                            {sub.executionTimeMs !== null ? `${sub.executionTimeMs} ms` : '—'} ·{' '}
                            {new Date(sub.createdAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </aside>

            {/* Draggable divider (desktop) */}
            <div
              onMouseDown={startResize}
              className="hidden w-1 cursor-col-resize bg-transparent transition hover:bg-violet-500/40 lg:block"
              role="separator"
              aria-orientation="vertical"
            />

            {/* Right Panel: Monaco Editor + Console */}
            <section
              className={`${
                !isDesktop && mobilePane !== 'code' ? 'hidden' : 'flex'
              } min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-[#0C0E14] lg:flex`}
            >
              {/* Language Selector bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] bg-[#10121B] px-3 py-2">
                <div className="flex items-center gap-2">
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value as LanguageKey)}
                    className="rounded-lg border border-white/10 bg-[#0A0B0F] px-2.5 py-1 text-xs font-medium text-slate-100 outline-none focus:border-violet-500/50"
                    aria-label="Select programming language"
                  >
                    {LANG_OPTIONS.map((opt) => {
                      const avail = langAvailabilityList.find((l) => l.id === opt.id);
                      const suffix = avail ? ` — ${avail.statusLabel}` : '';
                      return (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                          {suffix}
                        </option>
                      );
                    })}
                  </select>
                  <span className="font-mono text-[11px] text-slate-500">
                    {currentLangMeta.file}
                  </span>
                  {currentLangAvailability && (
                    <span
                      className={`hidden rounded border px-1.5 py-0.5 text-[10px] font-medium sm:inline-flex ${
                        currentLangAvailability.mode === 'judge0'
                          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                          : currentLangAvailability.mode === 'simulated'
                            ? 'border-amber-500/30 bg-amber-500/10 text-amber-300'
                            : 'border-slate-500/30 bg-slate-500/15 text-slate-300'
                      }`}
                      title={currentLangAvailability.note}
                    >
                      {currentLangAvailability.statusLabel}
                    </span>
                  )}
                </div>
                <span className="hidden font-mono text-[11px] text-slate-500 sm:inline">
                  UTF-8 · 4 spaces
                </span>
              </div>

              {/* Editor */}
              <div className="min-h-[260px] flex-1">
                <Editor
                  height="100%"
                  language={currentLangMeta.monaco}
                  value={codeByLang[language]}
                  onChange={(value) =>
                    setCodeByLang((prev) => ({ ...prev, [language]: value ?? '' }))
                  }
                  onMount={handleEditorMount}
                  theme="codearena-dark"
                  options={{
                    fontSize: 13.5,
                    fontFamily: "'JetBrains Mono', monospace",
                    fontLigatures: true,
                    minimap: { enabled: false },
                    scrollBeyondLastLine: false,
                    automaticLayout: true,
                    padding: { top: 14, bottom: 14 },
                    smoothScrolling: true,
                    cursorBlinking: 'smooth',
                    tabSize: 4,
                  }}
                />
              </div>

              {/* Results / Custom Input Console */}
              <div className="flex h-64 flex-col border-t border-white/[0.08] bg-[#0B0D13]">
                <div className="flex items-center justify-between border-b border-white/[0.07] px-3 py-1.5">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setBottomTab('results')}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                        bottomTab === 'results'
                          ? 'bg-white/[0.08] text-white'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Terminal className="h-3.5 w-3.5" />
                      Test Results
                    </button>
                    <button
                      type="button"
                      onClick={() => setBottomTab('custom')}
                      className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                        bottomTab === 'custom'
                          ? 'bg-white/[0.08] text-white'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Custom Input
                    </button>
                  </div>

                  {result && (
                    <div className="flex items-center gap-3 text-[11px] font-mono text-slate-400 tabular-nums">
                      {result.executionTimeMs !== null && (
                        <span>{result.executionTimeMs} ms</span>
                      )}
                      {result.memoryKb !== null && (
                        <span>{(result.memoryKb / 1024).toFixed(1)} MB</span>
                      )}
                      <StatusBadge verdict={result.verdict} compact />
                    </div>
                  )}
                </div>

                <div className="flex-1 overflow-y-auto p-3.5 text-xs">
                  {bottomTab === 'custom' ? (
                    <div className="space-y-2.5">
                      <label className="inline-flex cursor-pointer items-center gap-2 text-slate-300">
                        <input
                          type="checkbox"
                          checked={useCustomInput}
                          onChange={(e) => setUseCustomInput(e.target.checked)}
                          className="rounded border-white/20 bg-[#0A0B0F] accent-violet-500"
                        />
                        Use custom stdin when clicking <strong>Run</strong>
                      </label>
                      <textarea
                        value={customInput}
                        onChange={(e) => setCustomInput(e.target.value)}
                        rows={5}
                        placeholder="Enter stdin for custom test run…"
                        className="w-full rounded-xl border border-white/10 bg-[#0A0B0F] p-3 font-mono text-xs text-slate-200 outline-none focus:border-violet-500/50"
                      />
                    </div>
                  ) : !result ? (
                    <div className="flex h-full flex-col items-center justify-center text-center text-slate-500">
                      <Terminal className="mb-2 h-5 w-5" />
                      <p>
                        Click <strong className="text-slate-300">Run</strong> to test sample cases
                        or <strong className="text-slate-300">Submit</strong> to grade all tests.
                      </p>
                      {validationIsSimulated && (
                        <p className="mt-1.5 text-[11px] text-amber-300/80">
                          Python 3 uses AST syntax checking + deterministic simulation (no code executed).
                          Java &amp; C++ report <strong className="font-medium">Validation Unavailable</strong> without an isolated runtime.
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {(result.isSimulated || result.executionMode === 'unavailable') && result.demoNotice && (
                        <div className="flex items-start gap-2 rounded-lg border border-amber-500/25 bg-amber-500/[0.07] px-3 py-2 text-[11px] text-amber-200">
                          <FlaskConical className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                          <span>{result.demoNotice}</span>
                        </div>
                      )}

                      {result.compileOutput && (
                        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3">
                          <p className="mb-1 font-semibold text-amber-300">Syntax / Compilation Output</p>
                          <pre className="whitespace-pre-wrap font-mono text-[11px] text-amber-100">
                            {result.compileOutput}
                          </pre>
                        </div>
                      )}

                      {result.stderr && (
                        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3">
                          <p className="mb-1 font-semibold text-rose-300">Validation / Error Output</p>
                          <pre className="whitespace-pre-wrap font-mono text-[11px] text-rose-100">
                            {result.stderr}
                          </pre>
                        </div>
                      )}

                      {result.totalCount > 0 && (
                        <div className="flex flex-wrap items-center justify-between gap-2 text-slate-300">
                          <span>
                            Passed{' '}
                            <strong className="text-emerald-300 tabular-nums">
                              {result.passedCount}
                            </strong>
                            {' · '}Failed{' '}
                            <strong className={result.failedCount > 0 ? 'text-rose-300 tabular-nums' : 'text-slate-300 tabular-nums'}>
                              {result.failedCount}
                            </strong>
                            {' · '}Total{' '}
                            <strong className="text-white tabular-nums">{result.totalCount}</strong>
                            {!result.savedToHistory && (
                              <span className="ml-2 text-[11px] text-slate-500">
                                (not saved to history)
                              </span>
                            )}
                          </span>
                          {result.newlySolved && (
                            <span className="font-medium text-emerald-400">
                              +{result.pointsAwarded} pts awarded
                            </span>
                          )}
                        </div>
                      )}

                      {result.results.length > 0 ? (
                        <div className="grid gap-2 sm:grid-cols-2">
                          {result.results.map((tc, idx) => (
                            <div
                              key={tc.id}
                              className={`rounded-xl border p-2.5 ${
                                tc.passed
                                  ? 'border-emerald-500/20 bg-emerald-500/[0.05]'
                                  : 'border-rose-500/25 bg-rose-500/[0.06]'
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <span className="inline-flex items-center gap-1.5 font-medium text-slate-200">
                                  {tc.passed ? (
                                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                                  ) : (
                                    <XCircle className="h-3.5 w-3.5 text-rose-400" />
                                  )}
                                  {tc.isHidden ? `Hidden Case ${idx + 1}` : `Sample Case ${idx + 1}`}
                                </span>
                                <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                                  {tc.executionTimeMs !== null ? `${tc.executionTimeMs} ms` : '—'}
                                </span>
                              </div>
                              {!tc.isHidden && tc.input !== undefined && (
                                <div className="mt-2 space-y-1 font-mono text-[11px]">
                                  <p className="text-slate-500">
                                    Expected:{' '}
                                    <span className="text-emerald-300">{tc.expectedOutput}</span>
                                  </p>
                                  {tc.actualOutput !== undefined && (
                                    <p className="text-slate-500">
                                      Output:{' '}
                                      <span
                                        className={tc.passed ? 'text-slate-200' : 'text-rose-300'}
                                      >
                                        {tc.actualOutput || '(empty)'}
                                      </span>
                                    </p>
                                  )}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      ) : result.stdout ? (
                        <div className="rounded-lg border border-white/10 bg-[#0A0B0F] p-3">
                          <p className="mb-1 text-slate-500">Stdout</p>
                          <pre className="whitespace-pre-wrap font-mono text-emerald-300">
                            {result.stdout}
                          </pre>
                        </div>
                      ) : null}
                    </div>
                  )}
                </div>
              </div>
            </section>
          </div>
        </div>
      )}
    </Layout>
  );
};

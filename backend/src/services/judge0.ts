import { env, isJudge0Configured } from '../config/env.js';
import { HttpError } from '../middleware/errorHandler.js';
import type {
  LanguageKey,
  ProblemRecord,
  TestCase,
  TestCaseResult,
  Verdict,
} from '../types/index.js';

export const LANGUAGE_META: Record<
  LanguageKey,
  { label: string; judge0Id: number; monacoLang: string; fileName: string }
> = {
  python: {
    label: 'Python 3',
    judge0Id: env.judge0PythonId,
    monacoLang: 'python',
    fileName: 'main.py',
  },
  java: {
    label: 'Java',
    judge0Id: env.judge0JavaId,
    monacoLang: 'java',
    fileName: 'Main.java',
  },
  cpp: {
    label: 'C++ 17',
    judge0Id: env.judge0CppId,
    monacoLang: 'cpp',
    fileName: 'main.cpp',
  },
};

export const formatJudge0ProviderError = (status: number, rawBody: string, endpoint: string): string => {
  const isHtml = /<!doctype html|<html/i.test(rawBody);
  const compact = isHtml ? '' : rawBody.replace(/\s+/g, ' ').trim().slice(0, 200);

  if (status === 401 || status === 403) {
    return `Judge0 provider at ${endpoint} rejected authentication (HTTP ${status}). Verify JUDGE0_API_KEY / JUDGE0_AUTH_TOKEN in backend/.env.`;
  }
  if (status === 429) {
    return `Judge0 provider at ${endpoint} rate-limited the request (HTTP 429). Please wait before submitting again.`;
  }
  if (status === 502 || status === 503 || status === 504) {
    return `Code execution provider (${endpoint}) is temporarily unavailable (HTTP ${status}). No fake verdict was returned. Please try again later or point JUDGE0_API_URL to a self-hosted Judge0 CE instance.`;
  }
  return `Judge0 request to ${endpoint} failed (HTTP ${status})${compact ? `: ${compact}` : '.'}`;
};

const fetchWithTimeout = async (
  url: string,
  init: RequestInit,
  timeoutMs = 10000,
): Promise<Response> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new HttpError(
        504,
        `Code execution provider timed out after ${timeoutMs} ms. No fake verdict was returned.`,
      );
    }
    throw new HttpError(
      503,
      `Unable to reach code execution provider (${env.judge0ApiUrl}). Verify network connectivity and JUDGE0_API_URL.`,
    );
  } finally {
    clearTimeout(timer);
  }
};

interface Judge0SubmissionResponse {
  token?: string;
  stdout?: string | null;
  stderr?: string | null;
  compile_output?: string | null;
  message?: string | null;
  time?: string | null;
  memory?: number | null;
  status?: { id: number; description: string };
}

const encodeB64 = (value: string): string => Buffer.from(value, 'utf8').toString('base64');

const decodeB64 = (value: string | null | undefined): string => {
  if (!value) return '';
  try {
    return Buffer.from(value, 'base64').toString('utf8');
  } catch {
    return value;
  }
};

export const normalizeOutput = (value: string): string =>
  value
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trimEnd())
    .join('\n')
    .trim();

export const mapJudge0StatusToVerdict = (statusId: number | undefined): Verdict => {
  switch (statusId) {
    case 1:
    case 2:
      return 'Pending';
    case 3:
      return 'Accepted';
    case 4:
      return 'Wrong Answer';
    case 5:
      return 'Time Limit Exceeded';
    case 6:
      return 'Compilation Error';
    case 7:
    case 8:
    case 9:
    case 10:
    case 11:
    case 12:
      return 'Runtime Error';
    default:
      return 'Internal Error';
  }
};

const getJudge0Headers = (): Record<string, string> => {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (env.judge0ApiKey) {
    headers['X-RapidAPI-Key'] = env.judge0ApiKey;
  }
  if (env.judge0ApiHost) {
    headers['X-RapidAPI-Host'] = env.judge0ApiHost;
  }
  if (env.judge0AuthToken) {
    headers['X-Auth-Token'] = env.judge0AuthToken;
  }
  return headers;
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const fetchJudge0SubmissionByToken = async (
  token: string,
): Promise<Judge0SubmissionResponse> => {
  if (!isJudge0Configured()) {
    throw new HttpError(503, 'Judge0 API is not configured. Set JUDGE0_API_URL in backend/.env.');
  }

  const url = `${env.judge0ApiUrl}/submissions/${encodeURIComponent(token)}?base64_encoded=true`;
  const response = await fetchWithTimeout(
    url,
    {
      method: 'GET',
      headers: getJudge0Headers(),
    },
    Math.min(env.judge0TimeoutMs, 10000),
  );

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    const statusCode = response.status >= 500 || response.status === 429 ? 503 : response.status;
    throw new HttpError(
      statusCode,
      formatJudge0ProviderError(response.status, body, env.judge0ApiUrl),
    );
  }

  return (await response.json()) as Judge0SubmissionResponse;
};

const executeSingleWithJudge0 = async (params: {
  sourceCode: string;
  language: LanguageKey;
  stdin: string;
  expectedOutput?: string;
  cpuTimeLimitSec?: number;
  memoryLimitKb?: number;
}): Promise<{
  token?: string;
  status: Verdict;
  stdout: string;
  stderr: string;
  compileOutput: string;
  executionTimeMs: number | null;
  memoryKb: number | null;
}> => {
  const langMeta = LANGUAGE_META[params.language];
  const createUrl = `${env.judge0ApiUrl}/submissions?base64_encoded=true&wait=false`;

  const payload: Record<string, unknown> = {
    source_code: encodeB64(params.sourceCode),
    language_id: langMeta.judge0Id,
    stdin: encodeB64(params.stdin),
    cpu_time_limit: params.cpuTimeLimitSec ?? 2,
    memory_limit: params.memoryLimitKb ?? 262144,
  };

  if (params.expectedOutput !== undefined) {
    payload.expected_output = encodeB64(params.expectedOutput);
  }

  const createRes = await fetchWithTimeout(
    createUrl,
    {
      method: 'POST',
      headers: getJudge0Headers(),
      body: JSON.stringify(payload),
    },
    Math.min(env.judge0TimeoutMs, 10000),
  );

  if (!createRes.ok) {
    const text = await createRes.text().catch(() => '');
    const statusCode = createRes.status >= 500 || createRes.status === 429 ? 503 : createRes.status;
    throw new HttpError(
      statusCode,
      formatJudge0ProviderError(createRes.status, text, env.judge0ApiUrl),
    );
  }

  const created = (await createRes.json()) as { token?: string };
  if (!created.token) {
    throw new HttpError(502, 'Judge0 did not return a submission token.');
  }

  const startedAt = Date.now();
  let latest: Judge0SubmissionResponse | null = null;

  while (Date.now() - startedAt < env.judge0TimeoutMs) {
    latest = await fetchJudge0SubmissionByToken(created.token);
    const sid = latest.status?.id ?? 0;
    if (sid >= 3) break;
    await sleep(env.judge0PollIntervalMs);
  }

  if (!latest || (latest.status?.id ?? 0) < 3) {
    return {
      token: created.token,
      status: 'Time Limit Exceeded',
      stdout: '',
      stderr: 'Timed out waiting for Judge0 execution result.',
      compileOutput: '',
      executionTimeMs: null,
      memoryKb: null,
    };
  }

  const stdout = decodeB64(latest.stdout);
  const stderr = decodeB64(latest.stderr);
  const compileOutput = decodeB64(latest.compile_output);
  const executionTimeMs = latest.time ? Math.round(Number(latest.time) * 1000) : null;
  const memoryKb = typeof latest.memory === 'number' ? latest.memory : null;
  let status = mapJudge0StatusToVerdict(latest.status?.id);

  // Double-check trimmed equality server-side for whitespace/newline consistency
  if (params.expectedOutput !== undefined) {
    const actualNorm = normalizeOutput(stdout);
    const expectedNorm = normalizeOutput(params.expectedOutput);
    if (status === 'Wrong Answer' && actualNorm === expectedNorm) {
      status = 'Accepted';
    } else if (status === 'Accepted' && actualNorm !== expectedNorm) {
      status = 'Wrong Answer';
    }
  }

  return {
    token: created.token,
    status,
    stdout,
    stderr: stderr || (latest.message ?? ''),
    compileOutput,
    executionTimeMs,
    memoryKb,
  };
};

export interface BatchExecutionResult {
  verdict: Verdict;
  passedCount: number;
  totalCount: number;
  executionTimeMs: number | null;
  memoryKb: number | null;
  stdout: string;
  stderr: string;
  compileOutput: string;
  results: TestCaseResult[];
  judge0Token?: string;
  isDemo: boolean;
  executionMode: 'judge0' | 'demo';
  demoNotice?: string;
}

const DEMO_NOTICE =
  'Demo Evaluation Mode: Judge0 API is not configured on this server. Results below are predetermined sample evaluations — NOT real code execution. Configure JUDGE0_API_URL in backend/.env to enable live Python, Java, and C++ execution.';

/**
 * Safe demo simulator when Judge0 is not configured.
 * NEVER executes user code on the Express server.
 */
const runDemoEvaluation = (
  code: string,
  language: LanguageKey,
  testCases: TestCase[],
  customInput?: string,
): BatchExecutionResult => {
  const trimmed = code.trim();

  if (customInput !== undefined) {
    const sample = testCases[0];
    return {
      verdict: 'Accepted',
      passedCount: 0,
      totalCount: 0,
      executionTimeMs: 42,
      memoryKb: 9420,
      stdout:
        sample?.expectedOutput ??
        `[DEMO OUTPUT] Custom input received (${customInput.length} chars). Connect Judge0 to execute ${LANGUAGE_META[language].label} code for real.`,
      stderr: '',
      compileOutput: '',
      results: [],
      isDemo: true,
      executionMode: 'demo',
      demoNotice: DEMO_NOTICE,
    };
  }

  if (trimmed.length < 15) {
    return {
      verdict: 'Wrong Answer',
      passedCount: 0,
      totalCount: testCases.length,
      executionTimeMs: 18,
      memoryKb: 8192,
      stdout: '',
      stderr: '',
      compileOutput: '',
      results: testCases.map((tc) => ({
        id: tc.id,
        isHidden: tc.isHidden,
        passed: false,
        status: 'Wrong Answer',
        input: tc.isHidden ? undefined : tc.input,
        expectedOutput: tc.isHidden ? undefined : tc.expectedOutput,
        actualOutput: tc.isHidden ? undefined : '[DEMO] Empty or incomplete solution',
        executionTimeMs: 18,
        memoryKb: 8192,
      })),
      isDemo: true,
      executionMode: 'demo',
      demoNotice: DEMO_NOTICE,
    };
  }

  // Deterministic predetermined sample outcomes for easy UI verification
  if (/SYNTAX_ERROR|compile_error/i.test(trimmed)) {
    const msg = `[DEMO] Simulated ${LANGUAGE_META[language].label} compilation error (triggered by SYNTAX_ERROR marker).`;
    return {
      verdict: 'Compilation Error',
      passedCount: 0,
      totalCount: testCases.length,
      executionTimeMs: null,
      memoryKb: null,
      stdout: '',
      stderr: '',
      compileOutput: msg,
      results: testCases.map((tc) => ({
        id: tc.id,
        isHidden: tc.isHidden,
        passed: false,
        status: 'Compilation Error',
        input: tc.isHidden ? undefined : tc.input,
        expectedOutput: tc.isHidden ? undefined : tc.expectedOutput,
        compileOutput: msg,
        executionTimeMs: null,
        memoryKb: null,
      })),
      isDemo: true,
      executionMode: 'demo',
      demoNotice: DEMO_NOTICE,
    };
  }

  if (/RUNTIME_ERROR|ZeroDivisionError/i.test(trimmed)) {
    const msg = `[DEMO] Simulated ${LANGUAGE_META[language].label} runtime error.`;
    return {
      verdict: 'Runtime Error',
      passedCount: 0,
      totalCount: testCases.length,
      executionTimeMs: 24,
      memoryKb: 10240,
      stdout: '',
      stderr: msg,
      compileOutput: '',
      results: testCases.map((tc) => ({
        id: tc.id,
        isHidden: tc.isHidden,
        passed: false,
        status: 'Runtime Error',
        input: tc.isHidden ? undefined : tc.input,
        expectedOutput: tc.isHidden ? undefined : tc.expectedOutput,
        stderr: msg,
        executionTimeMs: 24,
        memoryKb: 10240,
      })),
      isDemo: true,
      executionMode: 'demo',
      demoNotice: DEMO_NOTICE,
    };
  }

  if (/WRONG_ANSWER/i.test(trimmed)) {
    const results: TestCaseResult[] = testCases.map((tc, idx) => {
      const passed = idx === 0;
      return {
        id: tc.id,
        isHidden: tc.isHidden,
        passed,
        status: passed ? 'Accepted' : 'Wrong Answer',
        input: tc.isHidden ? undefined : tc.input,
        expectedOutput: tc.isHidden ? undefined : tc.expectedOutput,
        actualOutput: tc.isHidden
          ? undefined
          : passed
            ? tc.expectedOutput
            : '[DEMO] Sample mismatch output',
        executionTimeMs: 31 + idx * 5,
        memoryKb: 11200 + idx * 128,
      };
    });
    const passedCount = results.filter((r) => r.passed).length;
    return {
      verdict: 'Wrong Answer',
      passedCount,
      totalCount: testCases.length,
      executionTimeMs: 36,
      memoryKb: 11328,
      stdout: testCases[0]?.expectedOutput ?? '',
      stderr: '',
      compileOutput: '',
      results,
      isDemo: true,
      executionMode: 'demo',
      demoNotice: DEMO_NOTICE,
    };
  }

  const results: TestCaseResult[] = testCases.map((tc, idx) => ({
    id: tc.id,
    isHidden: tc.isHidden,
    passed: true,
    status: 'Accepted',
    input: tc.isHidden ? undefined : tc.input,
    expectedOutput: tc.isHidden ? undefined : tc.expectedOutput,
    actualOutput: tc.isHidden ? undefined : tc.expectedOutput,
    executionTimeMs: 28 + idx * 6,
    memoryKb: 10840 + idx * 256,
  }));

  return {
    verdict: 'Accepted',
    passedCount: testCases.length,
    totalCount: testCases.length,
    executionTimeMs: 34,
    memoryKb: 11096,
    stdout: testCases[0]?.expectedOutput ?? '',
    stderr: '',
    compileOutput: '',
    results,
    isDemo: true,
    executionMode: 'demo',
    demoNotice: DEMO_NOTICE,
  };
};

export const executeProblemCode = async (params: {
  problem: ProblemRecord;
  code: string;
  language: LanguageKey;
  mode: 'run' | 'submit';
  customInput?: string;
}): Promise<BatchExecutionResult> => {
  const { problem, code, language, mode, customInput } = params;

  const selectedTestCases =
    mode === 'run'
      ? problem.testCases.filter((tc) => !tc.isHidden)
      : problem.testCases;

  if (!isJudge0Configured()) {
    return runDemoEvaluation(code, language, selectedTestCases, customInput);
  }

  // Real Judge0 execution — custom input path
  if (customInput !== undefined && mode === 'run') {
    const res = await executeSingleWithJudge0({
      sourceCode: code,
      language,
      stdin: customInput,
      cpuTimeLimitSec: Math.max(1, Math.ceil(problem.timeLimitMs / 1000)),
      memoryLimitKb: problem.memoryLimitMb * 1024,
    });

    return {
      verdict: res.status === 'Wrong Answer' ? 'Accepted' : res.status,
      passedCount: 0,
      totalCount: 0,
      executionTimeMs: res.executionTimeMs,
      memoryKb: res.memoryKb,
      stdout: res.stdout,
      stderr: res.stderr,
      compileOutput: res.compileOutput,
      results: [],
      judge0Token: res.token,
      isDemo: false,
      executionMode: 'judge0',
    };
  }

  // Execute all selected test cases via Judge0
  const results: TestCaseResult[] = [];
  let maxTime = 0;
  let maxMem = 0;
  let firstToken: string | undefined;
  let firstStdout = '';
  let firstStderr = '';
  let firstCompile = '';
  let overallVerdict: Verdict = 'Accepted';

  for (const tc of selectedTestCases) {
    const single = await executeSingleWithJudge0({
      sourceCode: code,
      language,
      stdin: tc.input,
      expectedOutput: tc.expectedOutput,
      cpuTimeLimitSec: Math.max(1, Math.ceil(problem.timeLimitMs / 1000)),
      memoryLimitKb: problem.memoryLimitMb * 1024,
    });

    if (!firstToken) firstToken = single.token;
    if (!firstStdout && single.stdout) firstStdout = single.stdout;
    if (!firstStderr && single.stderr) firstStderr = single.stderr;
    if (!firstCompile && single.compileOutput) firstCompile = single.compileOutput;
    if (single.executionTimeMs !== null) maxTime = Math.max(maxTime, single.executionTimeMs);
    if (single.memoryKb !== null) maxMem = Math.max(maxMem, single.memoryKb);

    const passed = single.status === 'Accepted';
    if (!passed && overallVerdict === 'Accepted') {
      overallVerdict = single.status;
    }

    results.push({
      id: tc.id,
      isHidden: tc.isHidden,
      passed,
      status: single.status,
      input: tc.isHidden ? undefined : tc.input,
      expectedOutput: tc.isHidden ? undefined : tc.expectedOutput,
      actualOutput: tc.isHidden ? undefined : normalizeOutput(single.stdout),
      stderr: single.stderr || undefined,
      compileOutput: single.compileOutput || undefined,
      executionTimeMs: single.executionTimeMs,
      memoryKb: single.memoryKb,
    });

    // Stop early on compilation errors to save Judge0 quota
    if (single.status === 'Compilation Error') {
      break;
    }
  }

  const passedCount = results.filter((r) => r.passed).length;

  return {
    verdict: overallVerdict,
    passedCount,
    totalCount: selectedTestCases.length,
    executionTimeMs: maxTime || null,
    memoryKb: maxMem || null,
    stdout: firstStdout,
    stderr: firstStderr,
    compileOutput: firstCompile,
    results,
    judge0Token: firstToken,
    isDemo: false,
    executionMode: 'judge0',
  };
};

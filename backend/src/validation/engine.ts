import { isJudge0Configured } from '../config/env.js';
import { executeProblemCode, LANGUAGE_META } from '../services/judge0.js';
import type { LanguageAvailability, LanguageKey, ProblemRecord } from '../types/index.js';
import { selectTestCasesForMode } from './testCases.js';
import {
  buildUnavailableLanguageResult,
  runSimulatedPythonValidation,
  type EngineValidationOutput,
} from './simulator.js';

/**
 * Returns accurate real-time validation availability for each language.
 * Frontend uses this to accurately communicate what is genuine, simulated, or unavailable.
 */
export const getLanguageAvailabilities = (): LanguageAvailability[] => {
  const judge0Active = isJudge0Configured();

  return (Object.keys(LANGUAGE_META) as LanguageKey[]).map((key) => {
    const meta = LANGUAGE_META[key];
    if (judge0Active) {
      return {
        id: key,
        label: meta.label,
        monacoLang: meta.monacoLang,
        fileName: meta.fileName,
        available: true,
        mode: 'judge0',
        statusLabel: 'Isolated Runtime',
        note: 'Executes remotely via configured Judge0 instance.',
        judge0LanguageId: meta.judge0Id,
      };
    }

    if (key === 'python') {
      return {
        id: key,
        label: meta.label,
        monacoLang: meta.monacoLang,
        fileName: meta.fileName,
        available: true,
        mode: 'simulated',
        statusLabel: 'AST + Simulated',
        note: 'Syntax checked with Python AST parser (zero code executed). Output evaluation is simulated until an isolated runtime is connected.',
        judge0LanguageId: meta.judge0Id,
      };
    }

    return {
      id: key,
      label: meta.label,
      monacoLang: meta.monacoLang,
      fileName: meta.fileName,
      available: false,
      mode: 'unavailable',
      statusLabel: 'Unavailable',
      note: `Requires an isolated ${meta.label} runtime (configure JUDGE0_API_URL or self-hosted Docker).`,
      judge0LanguageId: meta.judge0Id,
    };
  });
};

/**
 * Primary CodeArena validation engine entrypoint.
 *
 * 1. If an isolated Judge0 runtime is configured (`JUDGE0_API_URL`), delegates to Judge0
 *    for genuine sandboxed compilation, execution, and server-side output comparison.
 * 2. Otherwise:
 *    - Python 3: genuine AST syntax verification (zero execution) + deterministic simulated validation.
 *    - Java / C++ 17: returns honest `Validation Unavailable` (never fakes Accepted results).
 */
export const validateSubmission = async (params: {
  problem: ProblemRecord;
  code: string;
  language: LanguageKey;
  mode: 'run' | 'submit';
  customInput?: string;
}): Promise<EngineValidationOutput> => {
  const { problem, code, language, mode, customInput } = params;
  const selectedTestCases = selectTestCasesForMode(problem, mode);

  if (isJudge0Configured()) {
    const res = await executeProblemCode({
      problem,
      code,
      language,
      mode,
      customInput,
    });
    const failedCount = Math.max(0, res.totalCount - res.passedCount);
    return {
      verdict: res.verdict,
      passedCount: res.passedCount,
      failedCount,
      totalCount: res.totalCount,
      executionTimeMs: res.executionTimeMs,
      memoryKb: res.memoryKb,
      stdout: res.stdout,
      stderr: res.stderr,
      compileOutput: res.compileOutput,
      results: res.results,
      judge0Token: res.judge0Token,
      isDemo: false,
      isSimulated: false,
      executionMode: 'judge0',
      validationMessage: 'Executed in isolated Judge0 runtime with server-side output comparison.',
    };
  }

  if (language === 'python') {
    return runSimulatedPythonValidation(
      code,
      selectedTestCases,
      mode === 'run' ? customInput : undefined,
      problem,
    );
  }

  return buildUnavailableLanguageResult(language, selectedTestCases);
};

import type {
  ExecutionMode,
  LanguageKey,
  ProblemRecord,
  TestCase,
  TestCaseResult,
  Verdict,
} from '../types/index.js';
import { analyzePythonCode, detectDeterministicPythonOutcome } from './pythonValidator.js';
import { evaluatePythonAgainstProblem } from './problemMatchers.js';
import { sanitizeTestCaseResult } from './testCases.js';
import { aggregateVerdict } from './verdictGenerator.js';

export interface EngineValidationOutput {
  verdict: Verdict;
  passedCount: number;
  failedCount: number;
  totalCount: number;
  executionTimeMs: number | null;
  memoryKb: number | null;
  stdout: string;
  stderr: string;
  compileOutput: string;
  results: TestCaseResult[];
  judge0Token?: string;
  isDemo: boolean;
  isSimulated: boolean;
  syntaxVerified?: boolean;
  executionMode: ExecutionMode;
  demoNotice?: string;
  validationMessage?: string;
}

const SIMULATED_PYTHON_NOTICE =
  'Static / Simulated Validation Mode: Python syntax and structure are verified using AST parsing (zero user code executed). Output correctness is NOT genuinely executed without an isolated runtime container (e.g., Judge0 Docker). Runtime and memory metrics are intentionally omitted.';

const UNAVAILABLE_LANG_NOTICE = (language: LanguageKey): string =>
  `${language === 'java' ? 'Java' : 'C++ 17'} validation is currently unavailable: no isolated execution runtime (Judge0 / Docker) is configured on this server. Only Python 3 supports local AST-checked static validation without an external runtime. No fake verdict was returned.`;

/**
 * Deterministic, problem-aware Python static validator (never random, never executes user code).
 *
 * Returns:
 * - `Compilation Error`       when Python AST syntax check fails.
 * - `Time Limit Exceeded`     on obvious infinite loop (`while True:` without exit) or marker.
 * - `Runtime Error`           on division by zero, `raise`, or marker.
 * - `Wrong Answer`            on empty code, placeholder stubs, hardcoded wrong literals,
 *                             missing stdin/stdout, inverted arithmetic, or wrong operators.
 * - `Accepted` (simulated)    ONLY when code matches the problem's recognizable solution pattern.
 * - `Validation Inconclusive` when code is syntactically valid & non-broken, but cannot be
 *                             reliably proven correct statically (NEVER falsely marks Accepted!).
 */
export const runSimulatedPythonValidation = async (
  code: string,
  testCases: TestCase[],
  customInput?: string,
  problem?: ProblemRecord,
): Promise<EngineValidationOutput> => {
  const ast = await analyzePythonCode(code);

  // 1. Genuine Python AST Syntax Check
  if (!ast.valid) {
    const compileMsg = ast.errorMessage ?? 'SyntaxError: invalid Python syntax.';
    const results = testCases.map((tc) =>
      sanitizeTestCaseResult(tc, {
        passed: false,
        status: 'Compilation Error',
        compileOutput: compileMsg,
        executionTimeMs: null,
        memoryKb: null,
      }),
    );
    const agg = aggregateVerdict(results, testCases.length, 'Compilation Error');
    return {
      ...agg,
      stdout: '',
      stderr: '',
      compileOutput: compileMsg,
      results,
      isDemo: true,
      isSimulated: true,
      syntaxVerified: true,
      executionMode: 'simulated',
      demoNotice: SIMULATED_PYTHON_NOTICE,
      validationMessage:
        ast.verifiedBy === 'python-ast'
          ? 'Python 3.12 AST parser detected a syntax error without executing your code.'
          : 'Structural syntax checker detected a syntax error without executing your code.',
    };
  }

  // 2. Deterministic static risk / runtime / empty / infinite loop checks
  const risk = detectDeterministicPythonOutcome(code, ast);

  if (customInput !== undefined) {
    const isError =
      risk.verdict === 'Runtime Error' ||
      risk.verdict === 'Time Limit Exceeded' ||
      risk.verdict === 'Wrong Answer';
    return {
      verdict: risk.verdict ?? 'Validation Inconclusive',
      passedCount: 0,
      failedCount: 0,
      totalCount: 0,
      executionTimeMs: null,
      memoryKb: null,
      stdout: isError
        ? ''
        : `[STATIC CHECK] Syntax verified (${ast.verifiedBy}). Custom input (${customInput.length} chars) was NOT executed because no isolated runtime is configured.`,
      stderr: isError ? risk.message ?? '' : '',
      compileOutput: '',
      results: [],
      isDemo: true,
      isSimulated: true,
      syntaxVerified: true,
      executionMode: 'simulated',
      demoNotice: SIMULATED_PYTHON_NOTICE,
      validationMessage:
        risk.message ?? 'Syntax verified; custom input output requires an isolated runtime.',
    };
  }

  if (risk.verdict === 'Time Limit Exceeded' || risk.verdict === 'Runtime Error') {
    const results = testCases.map((tc) =>
      sanitizeTestCaseResult(tc, {
        passed: false,
        status: risk.verdict!,
        stderr: risk.message,
        executionTimeMs: null,
        memoryKb: null,
      }),
    );
    const agg = aggregateVerdict(results, testCases.length, risk.verdict);
    return {
      ...agg,
      stdout: '',
      stderr: risk.message ?? '',
      compileOutput: '',
      results,
      isDemo: true,
      isSimulated: true,
      syntaxVerified: true,
      executionMode: 'simulated',
      demoNotice: SIMULATED_PYTHON_NOTICE,
      validationMessage: risk.message,
    };
  }

  if (risk.verdict === 'Wrong Answer') {
    const results = testCases.map((tc, idx) => {
      const explicitMarker = /WRONG_ANSWER/i.test(code);
      const passed = explicitMarker && idx === 0 && !tc.isHidden;
      return sanitizeTestCaseResult(tc, {
        passed,
        status: passed ? 'Accepted' : 'Wrong Answer',
        actualOutput: passed
          ? `[SIMULATED] ${tc.expectedOutput}`
          : `[STATIC CHECK FAILED] ${risk.message ?? 'Incomplete or incorrect solution'}`,
        executionTimeMs: null,
        memoryKb: null,
      });
    });
    const agg = aggregateVerdict(results, testCases.length, 'Wrong Answer');
    return {
      ...agg,
      stdout: '',
      stderr: risk.message ?? '',
      compileOutput: '',
      results,
      isDemo: true,
      isSimulated: true,
      syntaxVerified: true,
      executionMode: 'simulated',
      demoNotice: SIMULATED_PYTHON_NOTICE,
      validationMessage: risk.message,
    };
  }

  // 3. Problem-aware deterministic AST validation
  if (problem) {
    const match = evaluatePythonAgainstProblem(problem, code, ast);

    if (match.outcome === 'wrong') {
      const results = testCases.map((tc) =>
        sanitizeTestCaseResult(tc, {
          passed: false,
          status: 'Wrong Answer',
          actualOutput: '[STATIC CHECK] Detected incorrect implementation pattern',
          stderr: tc.isHidden ? undefined : match.reason,
          executionTimeMs: null,
          memoryKb: null,
        }),
      );
      const agg = aggregateVerdict(results, testCases.length, 'Wrong Answer');
      return {
        ...agg,
        stdout: '',
        stderr: match.reason,
        compileOutput: '',
        results,
        isDemo: true,
        isSimulated: true,
        syntaxVerified: true,
        executionMode: 'simulated',
        demoNotice: SIMULATED_PYTHON_NOTICE,
        validationMessage: match.reason,
      };
    }

    if (match.outcome === 'inconclusive') {
      const results = testCases.map((tc) =>
        sanitizeTestCaseResult(tc, {
          passed: false,
          status: 'Validation Inconclusive',
          stderr: tc.isHidden ? undefined : match.reason,
          executionTimeMs: null,
          memoryKb: null,
        }),
      );
      const agg = aggregateVerdict(results, testCases.length, 'Validation Inconclusive');
      return {
        ...agg,
        stdout: '',
        stderr: match.reason,
        compileOutput: '',
        results,
        isDemo: true,
        isSimulated: true,
        syntaxVerified: true,
        executionMode: 'simulated',
        demoNotice: SIMULATED_PYTHON_NOTICE,
        validationMessage: match.reason,
      };
    }

    // Recognized solution pattern -> clearly labelled Simulated Accepted
    const results = testCases.map((tc) =>
      sanitizeTestCaseResult(tc, {
        passed: true,
        status: 'Accepted',
        actualOutput: `[SIMULATED] ${tc.expectedOutput}`,
        executionTimeMs: null,
        memoryKb: null,
      }),
    );
    const agg = aggregateVerdict(results, testCases.length, 'Accepted');
    return {
      ...agg,
      stdout: testCases[0] ? `[SIMULATED] ${testCases[0].expectedOutput}` : '',
      stderr: '',
      compileOutput: '',
      results,
      isDemo: true,
      isSimulated: true,
      syntaxVerified: true,
      executionMode: 'simulated',
      demoNotice: SIMULATED_PYTHON_NOTICE,
      validationMessage: `${match.reason} (Syntax verified via ${ast.verifiedBy}; NOT genuinely executed.)`,
    };
  }

  // Without problem context, never falsely claim Accepted from syntax alone!
  const inconclusiveMsg =
    'Syntax verified, but correctness cannot be reliably determined without problem-specific rules or an isolated runtime.';
  const results = testCases.map((tc) =>
    sanitizeTestCaseResult(tc, {
      passed: false,
      status: 'Validation Inconclusive',
      executionTimeMs: null,
      memoryKb: null,
    }),
  );
  const agg = aggregateVerdict(results, testCases.length, 'Validation Inconclusive');
  return {
    ...agg,
    stdout: '',
    stderr: inconclusiveMsg,
    compileOutput: '',
    results,
    isDemo: true,
    isSimulated: true,
    syntaxVerified: true,
    executionMode: 'simulated',
    demoNotice: SIMULATED_PYTHON_NOTICE,
    validationMessage: inconclusiveMsg,
  };
};

/**
 * Honest `Validation Unavailable` response for languages requiring an isolated
 * compiler/runtime (Java, C++17) when no external/containerized runtime is configured.
 */
export const buildUnavailableLanguageResult = (
  language: LanguageKey,
  testCases: TestCase[],
): EngineValidationOutput => {
  const message = UNAVAILABLE_LANG_NOTICE(language);
  const results = testCases.map((tc) =>
    sanitizeTestCaseResult(tc, {
      passed: false,
      status: 'Validation Unavailable',
      stderr: message,
      executionTimeMs: null,
      memoryKb: null,
    }),
  );
  return {
    verdict: 'Validation Unavailable',
    passedCount: 0,
    failedCount: testCases.length,
    totalCount: testCases.length,
    executionTimeMs: null,
    memoryKb: null,
    stdout: '',
    stderr: message,
    compileOutput: '',
    results,
    isDemo: false,
    isSimulated: false,
    executionMode: 'unavailable',
    demoNotice: message,
    validationMessage: message,
  };
};

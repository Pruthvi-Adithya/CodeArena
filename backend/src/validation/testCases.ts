import type { ProblemRecord, TestCase, TestCaseResult, Verdict } from '../types/index.js';

/**
 * Selects which test cases should run for a given mode:
 * - `run`    -> public sample test cases only
 * - `submit` -> all test cases (sample + hidden)
 */
export const selectTestCasesForMode = (
  problem: ProblemRecord,
  mode: 'run' | 'submit',
): TestCase[] =>
  mode === 'run' ? problem.testCases.filter((tc) => !tc.isHidden) : problem.testCases;

/**
 * Sanitizes a single test case result so hidden inputs, expected outputs,
 * and actual outputs NEVER leave the backend server.
 */
export const sanitizeTestCaseResult = (
  testCase: TestCase,
  data: {
    passed: boolean;
    status: Verdict;
    actualOutput?: string;
    stderr?: string;
    compileOutput?: string;
    executionTimeMs: number | null;
    memoryKb: number | null;
  },
): TestCaseResult => {
  if (testCase.isHidden) {
    return {
      id: testCase.id,
      isHidden: true,
      passed: data.passed,
      status: data.status,
      // Explicitly omit input, expectedOutput, and actualOutput for hidden tests
      stderr: data.stderr ? 'Hidden test case encountered an error.' : undefined,
      compileOutput: data.compileOutput || undefined,
      executionTimeMs: data.executionTimeMs,
      memoryKb: data.memoryKb,
    };
  }

  return {
    id: testCase.id,
    isHidden: false,
    passed: data.passed,
    status: data.status,
    input: testCase.input,
    expectedOutput: testCase.expectedOutput,
    actualOutput: data.actualOutput,
    stderr: data.stderr || undefined,
    compileOutput: data.compileOutput || undefined,
    executionTimeMs: data.executionTimeMs,
    memoryKb: data.memoryKb,
  };
};

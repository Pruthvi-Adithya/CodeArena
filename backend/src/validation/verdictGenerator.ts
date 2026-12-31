import type { TestCaseResult, Verdict } from '../types/index.js';

export interface VerdictAggregation {
  verdict: Verdict;
  passedCount: number;
  failedCount: number;
  totalCount: number;
  executionTimeMs: number | null;
  memoryKb: number | null;
}

const VERDICT_PRIORITY: Verdict[] = [
  'Validation Unavailable',
  'Compilation Error',
  'Time Limit Exceeded',
  'Runtime Error',
  'Internal Error',
  'Wrong Answer',
  'Validation Inconclusive',
];

/**
 * Aggregates individual test case results into a single final verdict
 * using deterministic severity priority and accurate counts.
 */
export const aggregateVerdict = (
  results: TestCaseResult[],
  totalExpectedCount: number,
  explicitVerdict?: Verdict,
): VerdictAggregation => {
  const totalCount = totalExpectedCount;
  const passedCount = results.filter((r) => r.passed).length;
  const failedCount = Math.max(0, totalCount - passedCount);

  const times = results
    .map((r) => r.executionTimeMs)
    .filter((v): v is number => v !== null && Number.isFinite(v));
  const memories = results
    .map((r) => r.memoryKb)
    .filter((v): v is number => v !== null && Number.isFinite(v));

  const executionTimeMs = times.length > 0 ? Math.max(...times) : null;
  const memoryKb = memories.length > 0 ? Math.max(...memories) : null;

  if (explicitVerdict) {
    return {
      verdict: explicitVerdict,
      passedCount,
      failedCount,
      totalCount,
      executionTimeMs,
      memoryKb,
    };
  }

  if (totalCount === 0) {
    return {
      verdict: 'Accepted',
      passedCount: 0,
      failedCount: 0,
      totalCount: 0,
      executionTimeMs,
      memoryKb,
    };
  }

  for (const candidate of VERDICT_PRIORITY) {
    if (results.some((r) => r.status === candidate)) {
      return {
        verdict: candidate,
        passedCount,
        failedCount,
        totalCount,
        executionTimeMs,
        memoryKb,
      };
    }
  }

  const verdict: Verdict = passedCount === totalCount ? 'Accepted' : 'Wrong Answer';
  return {
    verdict,
    passedCount,
    failedCount,
    totalCount,
    executionTimeMs,
    memoryKb,
  };
};

import { dataStore } from '../services/firestore.js';
import { applyAcceptedSubmissionToProfile, calculatePointsForProblem } from '../services/scoring.js';
import type { AuthUser, ExecutionSummary, LanguageKey, ProblemRecord } from '../types/index.js';
import { validateSubmission } from './engine.js';

/**
 * Handles `RUN` requests:
 * - Validates user code against public sample test cases (or custom input).
 * - NEVER saves a submission record.
 * - NEVER mutates user profile, points, streaks, or dashboard statistics.
 */
export const handleRunRequest = async (params: {
  problem: ProblemRecord;
  language: LanguageKey;
  code: string;
  customInput?: string;
}): Promise<ExecutionSummary> => {
  const result = await validateSubmission({
    problem: params.problem,
    code: params.code,
    language: params.language,
    mode: 'run',
    customInput: params.customInput,
  });

  return {
    submissionId: 'preview',
    problemSlug: params.problem.slug,
    problemTitle: params.problem.title,
    language: params.language,
    verdict: result.verdict,
    passedCount: result.passedCount,
    failedCount: result.failedCount,
    totalCount: result.totalCount,
    executionTimeMs: result.executionTimeMs,
    memoryKb: result.memoryKb,
    stdout: result.stdout,
    stderr: result.stderr,
    compileOutput: result.compileOutput,
    results: result.results,
    judge0Token: result.judge0Token,
    isDemo: result.isDemo,
    isSimulated: result.isSimulated,
    syntaxVerified: result.syntaxVerified,
    executionMode: result.executionMode,
    demoNotice: result.demoNotice,
    validationMessage: result.validationMessage,
    pointsAwarded: 0,
    newlySolved: false,
    savedToHistory: false,
    createdAt: new Date().toISOString(),
  };
};

/**
 * Handles `SUBMIT` requests:
 * - Validates user code against ALL test cases (sample + hidden).
 * - Saves submission history and updates dashboard stats ONLY when validation ran
 *   (`Validation Unavailable` is NOT recorded as a graded failure or awarded points).
 */
export const handleSubmitRequest = async (params: {
  problem: ProblemRecord;
  language: LanguageKey;
  code: string;
  user?: AuthUser;
}): Promise<ExecutionSummary> => {
  const result = await validateSubmission({
    problem: params.problem,
    code: params.code,
    language: params.language,
    mode: 'submit',
  });

  let pointsAwarded = 0;
  let newlySolved = false;
  let savedToHistory = false;
  let submissionId = `temp_${Date.now()}`;
  const nowIso = new Date().toISOString();

  const shouldPersist =
    Boolean(params.user) &&
    result.verdict !== 'Validation Unavailable' &&
    result.verdict !== 'Validation Inconclusive';

  if (shouldPersist && params.user) {
    const profile = await dataStore.getOrCreateUserProfile(params.user);
    if (result.verdict === 'Accepted') {
      const update = applyAcceptedSubmissionToProfile(
        profile,
        params.problem.slug,
        params.problem.difficulty,
        calculatePointsForProblem(params.problem.difficulty),
        result.isSimulated,
      );
      newlySolved = update.newlySolved;
      pointsAwarded = update.pointsAwarded;
      await dataStore.saveUserProfile(update.updated);
    } else {
      await dataStore.saveUserProfile({
        ...profile,
        totalSubmissions: profile.totalSubmissions + 1,
        updatedAt: nowIso,
      });
    }

    const saved = await dataStore.recordSubmission({
      userId: params.user.uid,
      userName: profile.displayName,
      problemId: params.problem.id,
      problemSlug: params.problem.slug,
      problemTitle: params.problem.title,
      difficulty: params.problem.difficulty,
      topic: params.problem.topic,
      language: params.language,
      code: params.code,
      verdict: result.verdict,
      passedCount: result.passedCount,
      failedCount: result.failedCount,
      totalCount: result.totalCount,
      executionTimeMs: result.executionTimeMs,
      memoryKb: result.memoryKb,
      pointsAwarded,
      isDemo: result.isDemo,
      isSimulated: result.isSimulated,
      executionMode: result.executionMode,
      createdAt: nowIso,
    });

    submissionId = saved.id;
    savedToHistory = true;
  }

  return {
    submissionId,
    problemSlug: params.problem.slug,
    problemTitle: params.problem.title,
    language: params.language,
    verdict: result.verdict,
    passedCount: result.passedCount,
    failedCount: result.failedCount,
    totalCount: result.totalCount,
    executionTimeMs: result.executionTimeMs,
    memoryKb: result.memoryKb,
    stdout: result.stdout,
    stderr: result.stderr,
    compileOutput: result.compileOutput,
    results: result.results,
    judge0Token: result.judge0Token,
    isDemo: result.isDemo,
    isSimulated: result.isSimulated,
    syntaxVerified: result.syntaxVerified,
    executionMode: result.executionMode,
    demoNotice: result.demoNotice,
    validationMessage: result.validationMessage,
    pointsAwarded,
    newlySolved,
    savedToHistory,
    createdAt: nowIso,
  };
};

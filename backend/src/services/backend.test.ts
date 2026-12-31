import assert from 'node:assert/strict';
import test from 'node:test';
import { PROBLEMS, toPublicProblem } from '../data/problems.js';
import { normalizeUserProfile } from './firestore.js';
import {
  formatJudge0ProviderError,
  mapJudge0StatusToVerdict,
  normalizeOutput,
} from '../services/judge0.js';
import {
  applyAcceptedSubmissionToProfile,
  computeUpdatedStreak,
} from '../services/scoring.js';
import type { UserProfileRecord } from '../types/index.js';

test('problem library contains at least 20 curated problems with hidden tests', () => {
  assert.ok(PROBLEMS.length >= 20, `Expected >= 20 problems, got ${PROBLEMS.length}`);
  for (const problem of PROBLEMS) {
    assert.ok(problem.slug && problem.title && problem.description);
    assert.ok(problem.starterCode.python && problem.starterCode.java && problem.starterCode.cpp);
    assert.ok(problem.testCases.length >= 3, `${problem.slug} needs at least 3 test cases`);
    assert.ok(
      problem.testCases.some((tc) => tc.isHidden),
      `${problem.slug} must include at least one hidden test case`,
    );
  }
});

test('toPublicProblem never leaks hidden test cases', () => {
  const twoSum = PROBLEMS[0];
  const pub = toPublicProblem(twoSum);
  assert.equal('testCases' in pub, false);
  assert.equal(pub.hiddenTestCount, twoSum.testCases.filter((t) => t.isHidden).length);
  assert.ok(pub.sampleTestCases.length >= 1);
});

test('mapJudge0StatusToVerdict maps all standard Judge0 statuses', () => {
  assert.equal(mapJudge0StatusToVerdict(1), 'Pending');
  assert.equal(mapJudge0StatusToVerdict(3), 'Accepted');
  assert.equal(mapJudge0StatusToVerdict(4), 'Wrong Answer');
  assert.equal(mapJudge0StatusToVerdict(5), 'Time Limit Exceeded');
  assert.equal(mapJudge0StatusToVerdict(6), 'Compilation Error');
  assert.equal(mapJudge0StatusToVerdict(11), 'Runtime Error');
});

test('formatJudge0ProviderError strips HTML and explains 502/429/401 cleanly', () => {
  const err502 = formatJudge0ProviderError(502, '<!DOCTYPE html><html>Bad gateway</html>', 'https://ce.judge0.com');
  assert.match(err502, /temporarily unavailable/i);
  assert.match(err502, /no fake verdict/i);
  assert.doesNotMatch(err502, /DOCTYPE/i);

  const err429 = formatJudge0ProviderError(429, 'Too many requests', 'https://ce.judge0.com');
  assert.match(err429, /rate-limited/i);

  const err401 = formatJudge0ProviderError(401, '', 'https://ce.judge0.com');
  assert.match(err401, /rejected authentication/i);
});

test('normalizeOutput trims trailing spaces and CRLF line endings', () => {
  assert.equal(normalizeOutput('0 1  \r\n\n'), '0 1');
});

test('computeUpdatedStreak increments consecutive days and resets after gap', () => {
  const s1 = computeUpdatedStreak(3, 5, '2026-12-29', '2026-12-30');
  assert.equal(s1.streak, 4);
  assert.equal(s1.longestStreak, 5);

  const s2 = computeUpdatedStreak(3, 5, '2026-12-27', '2026-12-30');
  assert.equal(s2.streak, 1);
  assert.equal(s2.longestStreak, 5);
});

test('normalizeUserProfile repairs partial Firestore user documents safely', () => {
  const { profile, needsRepair } = normalizeUserProfile(
    { uid: 'fb-1', email: 'new@codearena.dev', displayName: 'New User' },
    {
      uid: 'fb-1',
      email: 'new@codearena.dev',
      displayName: 'New User',
      photoURL: '',
      updatedAt: '2026-12-31T00:00:00Z',
    },
  );
  assert.equal(needsRepair, true);
  assert.deepEqual(profile.solvedProblemSlugs, []);
  assert.deepEqual(profile.bookmarkedProblemSlugs, []);
  assert.equal(profile.points, 0);
  assert.equal(profile.streak, 0);
  assert.equal(profile.totalSubmissions, 0);
  assert.equal(profile.photoURL, '');

  const second = normalizeUserProfile(
    { uid: 'fb-1', email: 'new@codearena.dev', displayName: 'New User' },
    profile,
  );
  assert.equal(second.needsRepair, false);
});

test('applyAcceptedSubmissionToProfile awards points only on first solve', () => {
  const base: UserProfileRecord = {
    uid: 'u1',
    email: 'test@codearena.dev',
    displayName: 'Test User',
    points: 0,
    solvedProblemSlugs: [],
    bookmarkedProblemSlugs: [],
    streak: 0,
    longestStreak: 0,
    lastSolvedDate: null,
    easySolved: 0,
    mediumSolved: 0,
    hardSolved: 0,
    totalSubmissions: 0,
    acceptedSubmissions: 0,
    createdAt: '2026-12-30T00:00:00Z',
    updatedAt: '2026-12-30T00:00:00Z',
  };

  const first = applyAcceptedSubmissionToProfile(base, 'two-sum', 'Easy', 100, false);
  assert.equal(first.newlySolved, true);
  assert.equal(first.pointsAwarded, 100);
  assert.equal(first.updated.easySolved, 1);

  const second = applyAcceptedSubmissionToProfile(first.updated, 'two-sum', 'Easy', 100, false);
  assert.equal(second.newlySolved, false);
  assert.equal(second.pointsAwarded, 0);
  assert.equal(second.updated.points, 100);
  assert.equal(second.updated.totalSubmissions, 2);
});

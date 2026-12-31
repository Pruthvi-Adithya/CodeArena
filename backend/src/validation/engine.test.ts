import assert from 'node:assert/strict';
import test from 'node:test';
import { PROBLEMS } from '../data/problems.js';
import { compareOutputs, normalizeProgramOutput } from './outputComparator.js';
import {
  analyzePythonCode,
  checkPythonSyntaxFallback,
  detectDeterministicPythonOutcome,
  verifyPythonSyntax,
} from './pythonValidator.js';
import { sanitizeTestCaseResult, selectTestCasesForMode } from './testCases.js';
import { aggregateVerdict } from './verdictGenerator.js';
import { getLanguageAvailabilities, validateSubmission } from './engine.js';
import { handleRunRequest, handleSubmitRequest } from './submissionHandler.js';
import { dataStore, setForceMemoryStore } from '../services/firestore.js';

// Unit tests must stay hermetic and never write test docs to production Firestore
setForceMemoryStore(true);

const twoSum = PROBLEMS.find((p) => p.slug === 'two-sum')!;
const climbingStairs = PROBLEMS.find((p) => p.slug === 'climbing-stairs')!;
const maxSubarray = PROBLEMS.find((p) => p.slug === 'maximum-subarray')!;
const houseRobber = PROBLEMS.find((p) => p.slug === 'house-robber')!;
const kthLargest = PROBLEMS.find((p) => p.slug === 'kth-largest-element')!;
const containsDup = PROBLEMS.find((p) => p.slug === 'contains-duplicate')!;

test('selectTestCasesForMode separates sample vs full test suite', () => {
  const sample = selectTestCasesForMode(twoSum, 'run');
  const full = selectTestCasesForMode(twoSum, 'submit');
  assert.ok(sample.length > 0 && sample.every((t) => !t.isHidden));
  assert.ok(full.length > sample.length);
  assert.ok(full.some((t) => t.isHidden));
});

test('sanitizeTestCaseResult keeps hidden inputs and expected outputs private', () => {
  const hidden = twoSum.testCases.find((t) => t.isHidden)!;
  const sanitized = sanitizeTestCaseResult(hidden, {
    passed: false,
    status: 'Wrong Answer',
    actualOutput: 'secret-output',
    stderr: 'secret-traceback',
    executionTimeMs: null,
    memoryKb: null,
  });
  assert.equal(sanitized.isHidden, true);
  assert.equal(sanitized.input, undefined);
  assert.equal(sanitized.expectedOutput, undefined);
  assert.equal(sanitized.actualOutput, undefined);
  assert.equal(sanitized.stderr, 'Hidden test case encountered an error.');
});

test('outputComparator handles CRLF and trailing spaces deterministically', () => {
  assert.equal(normalizeProgramOutput('0 1  \r\n\n'), '0 1');
  assert.equal(compareOutputs('0 1 \r\n', '0 1').matches, true);
  assert.equal(compareOutputs('1 0', '0 1').matches, false);
});

test('verifyPythonSyntax catches invalid Python syntax without executing user code', async () => {
  const bad = await verifyPythonSyntax('def broken(\n    print("oops")');
  assert.equal(bad.valid, false);
  assert.ok(bad.errorMessage?.includes('SyntaxError'));

  const good = await verifyPythonSyntax('def ok(x):\n    print(x)\n');
  assert.equal(good.valid, true);

  // Confirm malicious code is parsed ONLY (never executed)
  const safeParse = await verifyPythonSyntax('raise RuntimeError("MUST NOT EXECUTE")');
  assert.equal(safeParse.valid, true);
});

test('checkPythonSyntaxFallback catches unmatched brackets and unterminated quotes', () => {
  assert.equal(checkPythonSyntaxFallback('print("hello)').valid, false);
  assert.equal(checkPythonSyntaxFallback('arr = [1, 2, 3').valid, false);
  assert.equal(checkPythonSyntaxFallback('print(1 + 2)').valid, true);
});

test('detectDeterministicPythonOutcome catches empty code, runtime errors, and infinite loops', async () => {
  const emptyAst = await analyzePythonCode('def solve():\n    pass\n');
  assert.equal(detectDeterministicPythonOutcome('def solve():\n    pass\n', emptyAst).verdict, 'Wrong Answer');
  assert.equal(detectDeterministicPythonOutcome('x = 1 + 2').verdict, 'Wrong Answer');
  assert.equal(detectDeterministicPythonOutcome('print(1/0)').verdict, 'Runtime Error');
  assert.equal(detectDeterministicPythonOutcome('while True:\n    print(1)').verdict, 'Time Limit Exceeded');
  assert.equal(detectDeterministicPythonOutcome('# WRONG_ANSWER\nprint(1)').verdict, 'Wrong Answer');
});

test('incorrect arithmetic and hardcoded outputs NEVER return Accepted', async () => {
  // Two Sum: target + x instead of target - x
  const badTwoSum = twoSum.starterCode.python.replace('target - x', 'target + x');
  const r1 = await validateSubmission({ problem: twoSum, code: badTwoSum, language: 'python', mode: 'run' });
  assert.equal(r1.verdict, 'Wrong Answer');

  // Climbing Stairs: a - b instead of a + b
  const badStairs = climbingStairs.starterCode.python.replace('a + b', 'a - b');
  const r2 = await validateSubmission({ problem: climbingStairs, code: badStairs, language: 'python', mode: 'run' });
  assert.equal(r2.verdict, 'Wrong Answer');

  // Maximum Subarray: cur - x instead of cur + x
  const badKadane = maxSubarray.starterCode.python.replace('cur + x', 'cur - x');
  const r3 = await validateSubmission({ problem: maxSubarray, code: badKadane, language: 'python', mode: 'run' });
  assert.equal(r3.verdict, 'Wrong Answer');

  // House Robber: prev2 - x instead of prev2 + x
  const badRobber = houseRobber.starterCode.python.replace('prev2 + x', 'prev2 - x');
  const r4 = await validateSubmission({ problem: houseRobber, code: badRobber, language: 'python', mode: 'run' });
  assert.equal(r4.verdict, 'Wrong Answer');

  // Kth Largest: nums[k + 1] instead of nums[k - 1]
  const badKth = kthLargest.starterCode.python.replace('k - 1', 'k + 1');
  const r5 = await validateSubmission({ problem: kthLargest, code: badKth, language: 'python', mode: 'run' });
  assert.equal(r5.verdict, 'Wrong Answer');

  // Contains Duplicate: inverted len(set(nums)) > n
  const badDup = containsDup.starterCode.python.replace('< n', '> n');
  const r6 = await validateSubmission({ problem: containsDup, code: badDup, language: 'python', mode: 'run' });
  assert.equal(r6.verdict, 'Wrong Answer');

  // Hardcoded fake print(0 1) -> never reads stdin -> Wrong Answer
  const fakeHardcoded = await validateSubmission({
    problem: twoSum,
    code: 'print("0 1") # fake answer ignoring input',
    language: 'python',
    mode: 'submit',
  });
  assert.equal(fakeHardcoded.verdict, 'Wrong Answer');

  // Unrecognized valid code that reads stdin & prints junk -> Validation Inconclusive (NOT Accepted!)
  const unrecognized = await validateSubmission({
    problem: twoSum,
    code: 'import sys\ndata = sys.stdin.read()\nprint(len(data))',
    language: 'python',
    mode: 'run',
  });
  assert.equal(unrecognized.verdict, 'Validation Inconclusive');
  assert.notEqual(unrecognized.verdict, 'Accepted');
});

test('REGRESSION: deliberately incorrect code NEVER returns Accepted for ANY of the 23 problems', async () => {
  for (const problem of PROBLEMS) {
    // Case A: Hardcoded wrong literal output
    const wrongLiteral = await validateSubmission({
      problem,
      code: 'print("WRONG_LITERAL_OUTPUT_12345")',
      language: 'python',
      mode: 'run',
    });
    assert.notEqual(
      wrongLiteral.verdict,
      'Accepted',
      `${problem.slug} falsely Accepted hardcoded wrong literal!`,
    );

    // Case B: Empty implementation
    const emptyImpl = await validateSubmission({
      problem,
      code: 'def solve():\n    pass\n\nsolve()',
      language: 'python',
      mode: 'run',
    });
    assert.equal(
      emptyImpl.verdict,
      'Wrong Answer',
      `${problem.slug} should return Wrong Answer on empty implementation`,
    );

    // Case C: Invalid syntax
    const badSyntax = await validateSubmission({
      problem,
      code: 'def solve(:\n    print(1)',
      language: 'python',
      mode: 'run',
    });
    assert.equal(
      badSyntax.verdict,
      'Compilation Error',
      `${problem.slug} should return Compilation Error on invalid syntax`,
    );

    // Case D: Unrelated arithmetic ignoring problem input
    const badArith = await validateSubmission({
      problem,
      code: 'a = 10\nb = 5\nprint(a - b)',
      language: 'python',
      mode: 'run',
    });
    assert.notEqual(
      badArith.verdict,
      'Accepted',
      `${problem.slug} falsely Accepted unrelated arithmetic!`,
    );
  }
});

test('stub placeholder starter templates return Wrong Answer (not Accepted)', async () => {
  const stubs = [
    'best-time-to-buy-and-sell-stock',
    'product-of-array-except-self',
    'minimum-window-substring',
    'search-in-rotated-sorted-array',
    'edit-distance',
  ];
  for (const slug of stubs) {
    const problem = PROBLEMS.find((p) => p.slug === slug)!;
    const res = await validateSubmission({
      problem,
      code: problem.starterCode.python,
      language: 'python',
      mode: 'submit',
    });
    assert.equal(res.verdict, 'Wrong Answer', `Stub ${slug} must NOT return Accepted!`);
  }
});

test('aggregateVerdict computes accurate passed/failed counts and verdict priority', () => {
  const agg = aggregateVerdict(
    [
      { id: '1', isHidden: false, passed: true, status: 'Accepted', executionTimeMs: null, memoryKb: null },
      { id: '2', isHidden: true, passed: false, status: 'Wrong Answer', executionTimeMs: null, memoryKb: null },
    ],
    2,
  );
  assert.equal(agg.verdict, 'Wrong Answer');
  assert.equal(agg.passedCount, 1);
  assert.equal(agg.failedCount, 1);
  assert.equal(agg.totalCount, 2);
});

test('getLanguageAvailabilities reports Python simulated and Java/C++ unavailable when Judge0 unset', () => {
  const list = getLanguageAvailabilities();
  const py = list.find((l) => l.id === 'python')!;
  const java = list.find((l) => l.id === 'java')!;
  const cpp = list.find((l) => l.id === 'cpp')!;
  assert.equal(py.available, true);
  assert.equal(py.mode, 'simulated');
  assert.equal(java.available, false);
  assert.equal(java.mode, 'unavailable');
  assert.equal(cpp.available, false);
  assert.equal(cpp.mode, 'unavailable');
});

test('handleRunRequest NEVER saves history; Validation Inconclusive & Unavailable do NOT award points', async () => {
  const testUser = {
    uid: `val-test-strict-${Date.now()}`,
    email: 'val@codearena.dev',
    displayName: 'Validator Test',
    isDemo: true,
  };

  // RUN should NOT save
  const runRes = await handleRunRequest({
    problem: twoSum,
    language: 'python',
    code: twoSum.starterCode.python,
  });
  assert.equal(runRes.verdict, 'Accepted');
  assert.equal(runRes.savedToHistory, false);
  assert.equal(runRes.isSimulated, true);
  assert.equal(runRes.executionTimeMs, null);
  assert.equal((await dataStore.listUserSubmissions(testUser.uid)).length, 0);

  // Validation Inconclusive should NOT save or award points
  const incRes = await handleSubmitRequest({
    problem: twoSum,
    language: 'python',
    code: 'import sys\ndata = sys.stdin.read()\nprint(len(data))',
    user: testUser,
  });
  assert.equal(incRes.verdict, 'Validation Inconclusive');
  assert.equal(incRes.savedToHistory, false);
  assert.equal(incRes.pointsAwarded, 0);
  assert.equal((await dataStore.listUserSubmissions(testUser.uid)).length, 0);

  // Java Validation Unavailable should NOT save
  const unavailRes = await handleSubmitRequest({
    problem: twoSum,
    language: 'java',
    code: twoSum.starterCode.java,
    user: testUser,
  });
  assert.equal(unavailRes.verdict, 'Validation Unavailable');
  assert.equal(unavailRes.savedToHistory, false);

  // Recognized Two Sum solution SHOULD save and award points (clearly simulated)
  const submitRes = await handleSubmitRequest({
    problem: twoSum,
    language: 'python',
    code: twoSum.starterCode.python,
    user: testUser,
  });
  assert.equal(submitRes.verdict, 'Accepted');
  assert.equal(submitRes.isSimulated, true);
  assert.equal(submitRes.savedToHistory, true);
  assert.equal(submitRes.newlySolved, true);
  assert.equal(submitRes.pointsAwarded, 100);
  const subs = await dataStore.listUserSubmissions(testUser.uid);
  assert.equal(subs.length, 1);
  const profile = await dataStore.getOrCreateUserProfile(testUser);
  assert.equal(profile.solvedProblemSlugs.includes('two-sum'), true);
});

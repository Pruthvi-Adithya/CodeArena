import type { ProblemRecord } from '../types/index.js';
import type { PythonAstAnalysis } from './pythonValidator.js';

export interface ProblemMatchResult {
  outcome: 'recognized' | 'wrong' | 'inconclusive';
  reason: string;
}

const normalizeCode = (s: string): string =>
  s
    .split('\n')
    .map((line) => line.replace(/#.*$/, '').trim())
    .filter(Boolean)
    .join('\n');

const hasCall = (ast: PythonAstAnalysis, ...names: string[]): boolean =>
  names.some((n) => ast.calls.includes(n));

const hasBinOp = (ast: PythonAstAnalysis, op: string): boolean => ast.binOps.includes(op);

const hasAnyOp = (ast: PythonAstAnalysis, ops: string[]): boolean =>
  ops.some((op) => ast.binOps.includes(op) || ast.augOps.includes(op));

/**
 * Starter code slugs whose default Python template is an incomplete placeholder stub.
 */
const STUB_STARTER_SLUGS = new Set([
  'best-time-to-buy-and-sell-stock',
  'product-of-array-except-self',
  'minimum-window-substring',
  'search-in-rotated-sorted-array',
  'edit-distance',
]);

/**
 * Evaluates problem-specific deterministic checks for Python code.
 *
 * SECURITY & HONESTY:
 * - Never executes user code.
 * - Returns `wrong` for known bugs, inverted arithmetic, stubs, or impossible logic.
 * - Returns `recognized` ONLY when code clearly exhibits the problem's algorithmic structure.
 * - Returns `inconclusive` whenever static analysis cannot prove correctness reliably.
 */
export const evaluatePythonAgainstProblem = (
  problem: ProblemRecord,
  code: string,
  ast: PythonAstAnalysis,
): ProblemMatchResult => {
  const normCode = normalizeCode(code);
  const normStarter = normalizeCode(problem.starterCode.python);
  const stripped = code
    .split('\n')
    .filter((l) => !l.trim().startsWith('#'))
    .join('\n');

  // 1. Unmodified placeholder starter template
  if (STUB_STARTER_SLUGS.has(problem.slug) && normCode === normStarter) {
    return {
      outcome: 'wrong',
      reason: `Unmodified starter-code placeholder detected for "${problem.title}". Implement the solution before running or submitting.`,
    };
  }

  // 2. Hardcoded constant-only output (e.g., print(0), print(12345), print("hello"), print(2 + 3))
  if (ast.allPrintsLiteral) {
    const lit = ast.printCalls[0]?.literalText;
    const expectedList = problem.testCases.filter((t) => !t.isHidden).map((t) => t.expectedOutput.trim());
    if (lit !== null && lit !== undefined && !expectedList.every((e) => e === lit)) {
      return {
        outcome: 'wrong',
        reason: `Hardcoded constant output "${lit}" does not match all sample outputs (${expectedList.map((e) => `"${e}"`).join(', ')}).`,
      };
    }
    return {
      outcome: 'wrong',
      reason: 'Solution only prints constant literal values and ignores input data.',
    };
  }

  // 3. Solution never reads stdin input
  if (!ast.hasInputRead) {
    return {
      outcome: 'wrong',
      reason:
        'Solution does not read input from stdin (`sys.stdin` or `input()`). Competitive programming solutions must read test case input.',
    };
  }

  // 4. Problem-specific semantic checks across all 23 curated problems
  switch (problem.slug) {
    case 'two-sum': {
      if (/\btarget\s*\+\s*\w+/.test(stripped) && !/\btarget\s*-\s*\w+/.test(stripped)) {
        return {
          outcome: 'wrong',
          reason: 'Incorrect arithmetic: found `target + x` instead of `target - x` complement lookup.',
        };
      }
      if (/\b\w+\s*-\s*\w+\s*==\s*target/.test(stripped)) {
        return {
          outcome: 'wrong',
          reason: 'Incorrect arithmetic: subtracting pair elements instead of adding them to match `target`.',
        };
      }
      const usesHashComplement = ast.hasDictOrSet && hasBinOp(ast, 'Sub') && ast.hasLoop;
      const usesNestedSum = ast.loopCount >= 2 && hasBinOp(ast, 'Add') && ast.compareOps.includes('Eq');
      if (usesHashComplement || usesNestedSum) {
        return {
          outcome: 'recognized',
          reason: 'Matches recognizable Two Sum complement hash-map or pair-sum search pattern.',
        };
      }
      return {
        outcome: 'inconclusive',
        reason:
          'Static analysis could not verify Two Sum pair-index logic (expected hash-map complement `target - x` or nested pair-sum check).',
      };
    }

    case 'maximum-subarray': {
      if (/\bcur\s*-\s*x\b|\bcur\s*-=\s*x\b/.test(stripped)) {
        return {
          outcome: 'wrong',
          reason: 'Incorrect arithmetic: subtracting elements (`cur - x`) instead of accumulating subarray sum (`cur + x`).',
        };
      }
      if (/\bmin\s*\(/.test(stripped) && !/\bmax\s*\(/.test(stripped)) {
        return {
          outcome: 'wrong',
          reason: 'Incorrect aggregation: uses `min()` instead of `max()` for maximum subarray sum.',
        };
      }
      if (ast.hasLoop && hasCall(ast, 'max') && hasAnyOp(ast, ['Add'])) {
        return {
          outcome: 'recognized',
          reason: 'Matches recognizable Kadane / maximum-sum loop pattern.',
        };
      }
      return {
        outcome: 'inconclusive',
        reason: 'Could not statically verify maximum subarray algorithm.',
      };
    }

    case 'best-time-to-buy-and-sell-stock': {
      if (/^\s*print\s*\(\s*0\s*\)\s*$/m.test(stripped) && !hasCall(ast, 'max')) {
        return {
          outcome: 'wrong',
          reason: 'Placeholder `print(0)` does not compute maximum profit across prices.',
        };
      }
      if (ast.hasLoop && hasCall(ast, 'max') && (hasCall(ast, 'min') || hasBinOp(ast, 'Sub'))) {
        return {
          outcome: 'recognized',
          reason: 'Matches recognizable greedy buy-low/sell-high profit tracking pattern.',
        };
      }
      return {
        outcome: 'inconclusive',
        reason: 'Could not statically verify stock profit calculation.',
      };
    }

    case 'product-of-array-except-self': {
      if (!hasAnyOp(ast, ['Mult'])) {
        return {
          outcome: 'wrong',
          reason: 'Missing multiplication operator for computing product of array except self.',
        };
      }
      if (ast.hasLoop && hasAnyOp(ast, ['Mult'])) {
        return {
          outcome: 'recognized',
          reason: 'Matches recognizable prefix/suffix product computation pattern.',
        };
      }
      return {
        outcome: 'inconclusive',
        reason: 'Could not statically verify product-except-self logic.',
      };
    }

    case 'contains-duplicate': {
      if (/len\s*\(\s*set\s*\([^)]+\)\s*\)\s*>\s*/.test(stripped)) {
        return {
          outcome: 'wrong',
          reason: 'Incorrect comparison: `len(set(nums)) > n` is always false; use `< n` or `== n`.',
        };
      }
      if (ast.hasDictOrSet && (ast.compareOps.includes('Lt') || ast.compareOps.includes('In') || ast.compareOps.includes('NotEq'))) {
        return {
          outcome: 'recognized',
          reason: 'Matches recognizable hash-set duplicate detection pattern.',
        };
      }
      return {
        outcome: 'inconclusive',
        reason: 'Could not statically verify duplicate detection logic.',
      };
    }

    case 'valid-palindrome': {
      if (/\bfiltered\s*!=\s*filtered\[::-1\]/.test(stripped)) {
        return {
          outcome: 'wrong',
          reason: 'Inverted palindrome comparison (`!=` instead of `==`).',
        };
      }
      if ((ast.hasSliceReverse || ast.loopCount >= 1) && hasCall(ast, 'lower', 'isalnum')) {
        return {
          outcome: 'recognized',
          reason: 'Matches recognizable alphanumeric normalization + palindrome comparison.',
        };
      }
      return {
        outcome: 'inconclusive',
        reason: 'Could not statically verify palindrome filtering and comparison.',
      };
    }

    case 'valid-anagram': {
      if (/Counter\s*\([^)]+\)\s*!=\s*Counter/.test(stripped)) {
        return {
          outcome: 'wrong',
          reason: 'Inverted frequency comparison (`Counter(s) != Counter(t)`).',
        };
      }
      if (hasCall(ast, 'Counter', 'sorted') || (ast.hasDictOrSet && ast.hasLoop)) {
        return {
          outcome: 'recognized',
          reason: 'Matches recognizable frequency-count or sorting anagram check.',
        };
      }
      return {
        outcome: 'inconclusive',
        reason: 'Could not statically verify anagram comparison logic.',
      };
    }

    case 'longest-substring-without-repeating-characters': {
      if (/\bmin\s*\(/.test(stripped) && !/\bmax\s*\(/.test(stripped)) {
        return {
          outcome: 'wrong',
          reason: 'Uses `min()` instead of `max()` when tracking longest unique substring.',
        };
      }
      if (ast.hasLoop && ast.hasDictOrSet && hasCall(ast, 'max')) {
        return {
          outcome: 'recognized',
          reason: 'Matches recognizable sliding-window unique substring pattern.',
        };
      }
      return {
        outcome: 'inconclusive',
        reason: 'Could not statically verify sliding-window logic.',
      };
    }

    case 'valid-parentheses': {
      if (ast.hasLoop && hasCall(ast, 'append') && hasCall(ast, 'pop')) {
        return {
          outcome: 'recognized',
          reason: 'Matches recognizable stack-based bracket matching pattern.',
        };
      }
      return {
        outcome: 'wrong',
        reason: 'Expected stack push/pop bracket matching logic (`append` and `pop`).',
      };
    }

    case 'minimum-window-substring': {
      if (/^\s*print\s*\(\s*["']NONE["']\s*\)\s*$/m.test(stripped) && !ast.hasLoop) {
        return {
          outcome: 'wrong',
          reason: 'Placeholder `print("NONE")` does not compute minimum window substring.',
        };
      }
      if (ast.hasLoop && ast.hasDictOrSet) {
        return {
          outcome: 'recognized',
          reason: 'Matches recognizable sliding-window character frequency pattern.',
        };
      }
      return {
        outcome: 'inconclusive',
        reason: 'Could not statically verify minimum window substring logic.',
      };
    }

    case 'merge-intervals': {
      if (ast.hasLoop && hasCall(ast, 'sort', 'sorted') && hasCall(ast, 'max')) {
        return {
          outcome: 'recognized',
          reason: 'Matches recognizable sort-and-merge intervals pattern.',
        };
      }
      return {
        outcome: 'inconclusive',
        reason: 'Could not statically verify interval sorting and overlap merging.',
      };
    }

    case 'sort-colors': {
      if (ast.hasLoop && (ast.compareOps.includes('Eq') || hasCall(ast, 'sort', 'sorted'))) {
        return {
          outcome: 'recognized',
          reason: 'Matches recognizable 3-way partition or sorting pattern.',
        };
      }
      return {
        outcome: 'inconclusive',
        reason: 'Could not statically verify in-place color sorting.',
      };
    }

    case 'kth-largest-element': {
      if (/nums\[\s*k\s*\+\s*1\s*\]/.test(stripped)) {
        return {
          outcome: 'wrong',
          reason: 'Incorrect index arithmetic: `nums[k + 1]` is off by two; expected `nums[k - 1]` (or min-heap root).',
        };
      }
      if (hasCall(ast, 'sort', 'sorted', 'nlargest', 'heappush', 'heappop')) {
        return {
          outcome: 'recognized',
          reason: 'Matches recognizable sorting or heap selection pattern for kth largest.',
        };
      }
      return {
        outcome: 'inconclusive',
        reason: 'Could not statically verify kth largest selection logic.',
      };
    }

    case 'binary-search':
    case 'search-in-rotated-sorted-array': {
      if (/^\s*print\s*\(\s*-1\s*\)\s*$/m.test(stripped) && !ast.hasLoop) {
        return {
          outcome: 'wrong',
          reason: 'Placeholder `print(-1)` does not perform binary search.',
        };
      }
      if (/\bmid\s*=\s*\(\s*lo\s*-\s*hi\s*\)/.test(stripped)) {
        return {
          outcome: 'wrong',
          reason: 'Incorrect midpoint formula: `(lo - hi) // 2` instead of `(lo + hi) // 2`.',
        };
      }
      if (ast.hasLoop && (hasBinOp(ast, 'FloorDiv') || ast.compareOps.includes('Eq'))) {
        return {
          outcome: 'recognized',
          reason: 'Matches recognizable binary search midpoint pattern.',
        };
      }
      return {
        outcome: 'inconclusive',
        reason: 'Could not statically verify binary search boundary logic.',
      };
    }

    case 'find-minimum-in-rotated-sorted-array': {
      if (ast.hasLoop && hasBinOp(ast, 'FloorDiv') && (ast.compareOps.includes('Gt') || ast.compareOps.includes('Lt'))) {
        return {
          outcome: 'recognized',
          reason: 'Matches recognizable rotated-array binary search pattern.',
        };
      }
      return {
        outcome: 'inconclusive',
        reason: 'Could not statically verify rotated minimum search logic.',
      };
    }

    case 'palindrome-number': {
      if (/s\s*!=\s*s\[::-1\]/.test(stripped)) {
        return {
          outcome: 'wrong',
          reason: 'Inverted palindrome comparison (`s != s[::-1]`).',
        };
      }
      if (ast.hasSliceReverse || (ast.hasLoop && hasAnyOp(ast, ['Mod', 'FloorDiv']))) {
        return {
          outcome: 'recognized',
          reason: 'Matches recognizable digit-reversal or string-reverse palindrome check.',
        };
      }
      return {
        outcome: 'inconclusive',
        reason: 'Could not statically verify palindrome number check.',
      };
    }

    case 'count-primes': {
      if (ast.hasLoop && (hasCall(ast, 'sum') || hasBinOp(ast, 'Mod'))) {
        return {
          outcome: 'recognized',
          reason: 'Matches recognizable Sieve of Eratosthenes or primality counting loop.',
        };
      }
      return {
        outcome: 'inconclusive',
        reason: 'Could not statically verify prime counting logic.',
      };
    }

    case 'fast-exponentiation': {
      if (hasCall(ast, 'pow') && (hasBinOp(ast, 'Mod') || /\bpow\s*\([^,]+,[^,]+,[^)]+\)/.test(stripped))) {
        return {
          outcome: 'recognized',
          reason: 'Matches recognizable modular exponentiation `pow(a, b, m)` pattern.',
        };
      }
      if (ast.hasLoop && hasAnyOp(ast, ['Mod']) && hasAnyOp(ast, ['Mult'])) {
        return {
          outcome: 'recognized',
          reason: 'Matches recognizable iterative binary exponentiation modulo m pattern.',
        };
      }
      return {
        outcome: 'wrong',
        reason: 'Missing modular exponentiation (`pow(a, b, m)` or binary exponentiation loop with `% m`).',
      };
    }

    case 'climbing-stairs': {
      if (/\ba\s*-\s*b\b|\bb\s*-\s*a\b/.test(stripped)) {
        return {
          outcome: 'wrong',
          reason: 'Incorrect arithmetic: subtracting previous step counts instead of adding (`a + b`).',
        };
      }
      if (/\ba\s*\*\s*b\b/.test(stripped)) {
        return {
          outcome: 'wrong',
          reason: 'Incorrect arithmetic: multiplying previous step counts instead of adding (`a + b`).',
        };
      }
      if (ast.hasLoop && hasAnyOp(ast, ['Add'])) {
        return {
          outcome: 'recognized',
          reason: 'Matches recognizable Fibonacci/DP transition (`a + b`).',
        };
      }
      return {
        outcome: 'inconclusive',
        reason: 'Could not statically verify Climbing Stairs DP recurrence.',
      };
    }

    case 'coin-change': {
      if (/\bmax\s*\(\s*dp\[/.test(stripped) && !/\bmin\s*\(/.test(stripped)) {
        return {
          outcome: 'wrong',
          reason: 'Incorrect DP transition: uses `max()` instead of `min()` when minimizing coin count.',
        };
      }
      if (ast.loopCount >= 2 && hasCall(ast, 'min') && hasAnyOp(ast, ['Add', 'Sub'])) {
        return {
          outcome: 'recognized',
          reason: 'Matches recognizable unbounded-knapsack minimum coin DP pattern.',
        };
      }
      return {
        outcome: 'inconclusive',
        reason: 'Could not statically verify Coin Change DP logic.',
      };
    }

    case 'house-robber': {
      if (/prev2\s*-\s*x\b/.test(stripped)) {
        return {
          outcome: 'wrong',
          reason: 'Incorrect arithmetic: subtracting house value (`prev2 - x`) instead of adding (`prev2 + x`).',
        };
      }
      if (/\bmin\s*\(\s*prev1/.test(stripped)) {
        return {
          outcome: 'wrong',
          reason: 'Incorrect DP transition: uses `min()` instead of `max()` when maximizing robbed amount.',
        };
      }
      if (ast.hasLoop && hasCall(ast, 'max') && hasAnyOp(ast, ['Add'])) {
        return {
          outcome: 'recognized',
          reason: 'Matches recognizable House Robber linear DP pattern.',
        };
      }
      return {
        outcome: 'inconclusive',
        reason: 'Could not statically verify House Robber DP recurrence.',
      };
    }

    case 'edit-distance': {
      if (/^\s*print\s*\(\s*0\s*\)\s*$/m.test(stripped) && ast.loopCount < 2) {
        return {
          outcome: 'wrong',
          reason: 'Placeholder `print(0)` does not compute Levenshtein edit distance.',
        };
      }
      if (ast.loopCount >= 2 && hasCall(ast, 'min')) {
        return {
          outcome: 'recognized',
          reason: 'Matches recognizable 2D Levenshtein DP pattern.',
        };
      }
      return {
        outcome: 'inconclusive',
        reason: 'Could not statically verify Edit Distance 2D DP table.',
      };
    }

    default:
      return {
        outcome: 'inconclusive',
        reason: 'No deterministic static rule exists for this problem yet.',
      };
  }
};

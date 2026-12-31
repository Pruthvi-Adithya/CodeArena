import type { Difficulty, LanguageKey, ProblemRecord, PublicProblem } from '../types/index.js';

export const DIFFICULTY_POINTS: Record<Difficulty, number> = {
  Easy: 100,
  Medium: 200,
  Hard: 350,
};

const tpl = (
  pyBody: string,
  javaBody: string,
  cppBody: string,
): Record<LanguageKey, string> => ({
  python: pyBody.trim() + '\n',
  java: javaBody.trim() + '\n',
  cpp: cppBody.trim() + '\n',
});

export const PROBLEMS: ProblemRecord[] = [
  // ===================== ARRAYS =====================
  {
    id: 'prob-001',
    number: 1,
    slug: 'two-sum',
    title: 'Two Sum',
    difficulty: 'Easy',
    topic: 'Arrays',
    tags: ['Hash Map', 'Arrays'],
    points: 100,
    acceptanceRate: 54.8,
    timeLimitMs: 2000,
    memoryLimitMb: 256,
    description:
      'Given an array of integers `nums` and an integer `target`, find the indices of the two distinct numbers such that they add up to `target`.\n\nEach input has exactly one valid solution, and you may not use the same element twice. Output the two 0-based indices in ascending order separated by a single space.',
    inputFormat:
      'First line: integer `n` (length of array).\nSecond line: `n` space-separated integers `nums[i]`.\nThird line: integer `target`.',
    outputFormat: 'Two space-separated 0-based indices `i j` with `i < j`.',
    constraints: [
      '2 <= n <= 10^5',
      '-10^9 <= nums[i] <= 10^9',
      '-10^9 <= target <= 10^9',
      'Exactly one valid answer exists.',
    ],
    examples: [
      {
        input: '4\n2 7 11 15\n9',
        output: '0 1',
        explanation: 'nums[0] + nums[1] = 2 + 7 = 9.',
      },
      {
        input: '3\n3 2 4\n6',
        output: '1 2',
        explanation: 'nums[1] + nums[2] = 2 + 4 = 6.',
      },
    ],
    starterCode: tpl(
      `import sys

def solve():
    data = sys.stdin.read().split()
    n = int(data[0])
    nums = list(map(int, data[1:1+n]))
    target = int(data[1+n])
    seen = {}
    for i, x in enumerate(nums):
        comp = target - x
        if comp in seen:
            print(seen[comp], i)
            return
        seen[x] = i

if __name__ == "__main__":
    solve()`,
      `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int[] nums = new int[n];
        for (int i = 0; i < n; i++) nums[i] = sc.nextInt();
        int target = sc.nextInt();
        Map<Integer, Integer> seen = new HashMap<>();
        for (int i = 0; i < n; i++) {
            int comp = target - nums[i];
            if (seen.containsKey(comp)) {
                System.out.println(seen.get(comp) + " " + i);
                return;
            }
            seen.put(nums[i], i);
        }
    }
}`,
      `#include <iostream>
#include <unordered_map>
#include <vector>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<long long> nums(n);
    for (int i = 0; i < n; i++) cin >> nums[i];
    long long target;
    cin >> target;
    unordered_map<long long, int> seen;
    for (int i = 0; i < n; i++) {
        long long comp = target - nums[i];
        if (seen.count(comp)) {
            cout << seen[comp] << " " << i << "\\n";
            return 0;
        }
        seen[nums[i]] = i;
    }
    return 0;
}`,
    ),
    testCases: [
      { id: 'tc-1', input: '4\n2 7 11 15\n9', expectedOutput: '0 1', isHidden: false },
      { id: 'tc-2', input: '3\n3 2 4\n6', expectedOutput: '1 2', isHidden: false },
      { id: 'tc-3', input: '2\n3 3\n6', expectedOutput: '0 1', isHidden: true },
      { id: 'tc-4', input: '5\n-1 -2 -3 -4 -5\n-8', expectedOutput: '2 4', isHidden: true },
    ],
  },
  {
    id: 'prob-002',
    number: 2,
    slug: 'maximum-subarray',
    title: 'Maximum Subarray',
    difficulty: 'Medium',
    topic: 'Arrays',
    tags: ['Kadane', 'Dynamic Programming', 'Arrays'],
    points: 200,
    acceptanceRate: 51.3,
    timeLimitMs: 2000,
    memoryLimitMb: 256,
    description:
      'Given an integer array `nums`, find the contiguous non-empty subarray with the largest sum and output that maximum sum.\n\nCan you solve it in O(n) time using Kadane’s algorithm?',
    inputFormat: 'First line: integer `n`.\nSecond line: `n` space-separated integers.',
    outputFormat: 'A single integer representing the maximum subarray sum.',
    constraints: ['1 <= n <= 10^5', '-10^4 <= nums[i] <= 10^4'],
    examples: [
      {
        input: '9\n-2 1 -3 4 -1 2 1 -5 4',
        output: '6',
        explanation: 'The subarray [4, -1, 2, 1] has the largest sum 6.',
      },
      {
        input: '1\n1',
        output: '1',
      },
    ],
    starterCode: tpl(
      `import sys

def solve():
    data = sys.stdin.read().split()
    n = int(data[0])
    nums = list(map(int, data[1:1+n]))
    # Write Kadane's algorithm here
    best = cur = nums[0]
    for x in nums[1:]:
        cur = max(x, cur + x)
        best = max(best, cur)
    print(best)

if __name__ == "__main__":
    solve()`,
      `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        long best = sc.nextLong();
        long cur = best;
        for (int i = 1; i < n; i++) {
            long x = sc.nextLong();
            cur = Math.max(x, cur + x);
            best = Math.max(best, cur);
        }
        System.out.println(best);
    }
}`,
      `#include <algorithm>
#include <iostream>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    long long x, cur, best;
    cin >> x;
    cur = best = x;
    for (int i = 1; i < n; i++) {
        cin >> x;
        cur = max(x, cur + x);
        best = max(best, cur);
    }
    cout << best << "\\n";
    return 0;
}`,
    ),
    testCases: [
      { id: 'tc-1', input: '9\n-2 1 -3 4 -1 2 1 -5 4', expectedOutput: '6', isHidden: false },
      { id: 'tc-2', input: '1\n1', expectedOutput: '1', isHidden: false },
      { id: 'tc-3', input: '5\n5 4 -1 7 8', expectedOutput: '23', isHidden: true },
      { id: 'tc-4', input: '4\n-5 -2 -9 -1', expectedOutput: '-1', isHidden: true },
    ],
  },
  {
    id: 'prob-003',
    number: 3,
    slug: 'best-time-to-buy-and-sell-stock',
    title: 'Best Time to Buy and Sell Stock',
    difficulty: 'Easy',
    topic: 'Arrays',
    tags: ['Greedy', 'Arrays'],
    points: 100,
    acceptanceRate: 56.1,
    timeLimitMs: 2000,
    memoryLimitMb: 256,
    description:
      'You are given an array `prices` where `prices[i]` is the price of a stock on day `i`. Maximize your profit by choosing one day to buy and a later day to sell.\n\nIf no profit is possible, output `0`.',
    inputFormat: 'First line: integer `n`.\nSecond line: `n` space-separated stock prices.',
    outputFormat: 'Single integer: maximum achievable profit.',
    constraints: ['1 <= n <= 10^5', '0 <= prices[i] <= 10^5'],
    examples: [
      {
        input: '6\n7 1 5 3 6 4',
        output: '5',
        explanation: 'Buy on day 1 (price = 1) and sell on day 4 (price = 6), profit = 5.',
      },
      {
        input: '5\n7 6 4 3 1',
        output: '0',
        explanation: 'Prices only decrease, so no profitable transaction exists.',
      },
    ],
    starterCode: tpl(
      `import sys

def solve():
    data = sys.stdin.read().split()
    n = int(data[0])
    prices = list(map(int, data[1:1+n]))
    # Implement your solution
    print(0)

if __name__ == "__main__":
    solve()`,
      `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int[] prices = new int[n];
        for (int i = 0; i < n; i++) prices[i] = sc.nextInt();
        // Implement your solution
        System.out.println(0);
    }
}`,
      `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> prices(n);
    for (int i = 0; i < n; i++) cin >> prices[i];
    // Implement your solution
    cout << 0 << "\\n";
    return 0;
}`,
    ),
    testCases: [
      { id: 'tc-1', input: '6\n7 1 5 3 6 4', expectedOutput: '5', isHidden: false },
      { id: 'tc-2', input: '5\n7 6 4 3 1', expectedOutput: '0', isHidden: false },
      { id: 'tc-3', input: '2\n1 100', expectedOutput: '99', isHidden: true },
      { id: 'tc-4', input: '4\n2 4 1 7', expectedOutput: '6', isHidden: true },
    ],
  },
  {
    id: 'prob-004',
    number: 4,
    slug: 'product-of-array-except-self',
    title: 'Product of Array Except Self',
    difficulty: 'Medium',
    topic: 'Arrays',
    tags: ['Prefix Sum', 'Arrays'],
    points: 200,
    acceptanceRate: 66.2,
    timeLimitMs: 2000,
    memoryLimitMb: 256,
    description:
      'Given an integer array `nums`, output an array `answer` such that `answer[i]` equals the product of all elements of `nums` except `nums[i]`.\n\nSolve it in O(n) time without using the division operator.',
    inputFormat: 'First line: integer `n`.\nSecond line: `n` space-separated integers.',
    outputFormat: '`n` space-separated integers representing `answer`.',
    constraints: ['2 <= n <= 10^5', '-30 <= nums[i] <= 30'],
    examples: [
      { input: '4\n1 2 3 4', output: '24 12 8 6' },
      { input: '5\n-1 1 0 -3 3', output: '0 0 9 0 0' },
    ],
    starterCode: tpl(
      `import sys

def solve():
    data = sys.stdin.read().split()
    n = int(data[0])
    nums = list(map(int, data[1:1+n]))
    # Write your O(n) solution without division
    pass

if __name__ == "__main__":
    solve()`,
      `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int[] nums = new int[n];
        for (int i = 0; i < n; i++) nums[i] = sc.nextInt();
        // Write your O(n) solution without division
    }
}`,
      `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> nums(n);
    for (int i = 0; i < n; i++) cin >> nums[i];
    // Write your O(n) solution without division
    return 0;
}`,
    ),
    testCases: [
      { id: 'tc-1', input: '4\n1 2 3 4', expectedOutput: '24 12 8 6', isHidden: false },
      { id: 'tc-2', input: '5\n-1 1 0 -3 3', expectedOutput: '0 0 9 0 0', isHidden: false },
      { id: 'tc-3', input: '3\n2 0 0', expectedOutput: '0 0 0', isHidden: true },
      { id: 'tc-4', input: '3\n-2 -3 -4', expectedOutput: '12 8 6', isHidden: true },
    ],
  },
  {
    id: 'prob-005',
    number: 5,
    slug: 'contains-duplicate',
    title: 'Contains Duplicate',
    difficulty: 'Easy',
    topic: 'Arrays',
    tags: ['Hash Set', 'Arrays'],
    points: 100,
    acceptanceRate: 62.7,
    timeLimitMs: 2000,
    memoryLimitMb: 256,
    description:
      'Given an integer array `nums`, output `true` if any value appears at least twice in the array, and `false` if every element is distinct.',
    inputFormat: 'First line: integer `n`.\nSecond line: `n` space-separated integers.',
    outputFormat: 'Print `true` or `false`.',
    constraints: ['1 <= n <= 10^5', '-10^9 <= nums[i] <= 10^9'],
    examples: [
      { input: '4\n1 2 3 1', output: 'true' },
      { input: '4\n1 2 3 4', output: 'false' },
    ],
    starterCode: tpl(
      `import sys

def solve():
    data = sys.stdin.read().split()
    n = int(data[0])
    nums = list(map(int, data[1:1+n]))
    print("true" if len(set(nums)) < n else "false")

if __name__ == "__main__":
    solve()`,
      `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        Set<Integer> seen = new HashSet<>();
        boolean dup = false;
        for (int i = 0; i < n; i++) {
            if (!seen.add(sc.nextInt())) dup = true;
        }
        System.out.println(dup ? "true" : "false");
    }
}`,
      `#include <iostream>
#include <unordered_set>
using namespace std;

int main() {
    int n;
    cin >> n;
    unordered_set<long long> seen;
    bool dup = false;
    for (int i = 0; i < n; i++) {
        long long x;
        cin >> x;
        if (!seen.insert(x).second) dup = true;
    }
    cout << (dup ? "true" : "false") << "\\n";
    return 0;
}`,
    ),
    testCases: [
      { id: 'tc-1', input: '4\n1 2 3 1', expectedOutput: 'true', isHidden: false },
      { id: 'tc-2', input: '4\n1 2 3 4', expectedOutput: 'false', isHidden: false },
      { id: 'tc-3', input: '1\n99', expectedOutput: 'false', isHidden: true },
      { id: 'tc-4', input: '6\n10 20 30 40 50 10', expectedOutput: 'true', isHidden: true },
    ],
  },

  // ===================== STRINGS =====================
  {
    id: 'prob-006',
    number: 6,
    slug: 'valid-palindrome',
    title: 'Valid Palindrome',
    difficulty: 'Easy',
    topic: 'Strings',
    tags: ['Two Pointers', 'Strings'],
    points: 100,
    acceptanceRate: 48.9,
    timeLimitMs: 2000,
    memoryLimitMb: 256,
    description:
      'A phrase is a palindrome if, after converting all uppercase letters into lowercase letters and removing all non-alphanumeric characters, it reads the same forward and backward.\n\nGiven a string `s`, output `true` if it is a palindrome, or `false` otherwise.',
    inputFormat: 'A single line containing string `s`.',
    outputFormat: 'Print `true` or `false`.',
    constraints: ['1 <= |s| <= 2 * 10^5', 's consists only of printable ASCII characters.'],
    examples: [
      { input: 'A man, a plan, a canal: Panama', output: 'true' },
      { input: 'race a car', output: 'false' },
    ],
    starterCode: tpl(
      `import sys

def solve():
    s = sys.stdin.readline().rstrip("\\n")
    filtered = [c.lower() for c in s if c.isalnum()]
    print("true" if filtered == filtered[::-1] else "false")

if __name__ == "__main__":
    solve()`,
      `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        String s = sc.nextLine().toLowerCase();
        // Implement two-pointer check
        System.out.println("true");
    }
}`,
      `#include <cctype>
#include <iostream>
#include <string>
using namespace std;

int main() {
    string s;
    getline(cin, s);
    // Implement two-pointer check
    cout << "true\\n";
    return 0;
}`,
    ),
    testCases: [
      { id: 'tc-1', input: 'A man, a plan, a canal: Panama', expectedOutput: 'true', isHidden: false },
      { id: 'tc-2', input: 'race a car', expectedOutput: 'false', isHidden: false },
      { id: 'tc-3', input: '0P', expectedOutput: 'false', isHidden: true },
      { id: 'tc-4', input: 'Was it a car or a cat I saw?', expectedOutput: 'true', isHidden: true },
    ],
  },
  {
    id: 'prob-007',
    number: 7,
    slug: 'valid-anagram',
    title: 'Valid Anagram',
    difficulty: 'Easy',
    topic: 'Strings',
    tags: ['Hash Map', 'Frequency Count', 'Strings'],
    points: 100,
    acceptanceRate: 65.4,
    timeLimitMs: 2000,
    memoryLimitMb: 256,
    description:
      'Given two strings `s` and `t`, output `true` if `t` is an anagram of `s`, and `false` otherwise.',
    inputFormat: 'First line: string `s`.\nSecond line: string `t`.',
    outputFormat: 'Print `true` or `false`.',
    constraints: ['1 <= |s|, |t| <= 5 * 10^4', 's and t consist of lowercase English letters.'],
    examples: [
      { input: 'anagram\nnagaram', output: 'true' },
      { input: 'rat\ncar', output: 'false' },
    ],
    starterCode: tpl(
      `import sys
from collections import Counter

def solve():
    lines = sys.stdin.read().splitlines()
    s, t = lines[0].strip(), lines[1].strip()
    print("true" if Counter(s) == Counter(t) else "false")

if __name__ == "__main__":
    solve()`,
      `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        String s = sc.nextLine().trim();
        String t = sc.nextLine().trim();
        // Compare character frequencies
        System.out.println("false");
    }
}`,
      `#include <iostream>
#include <string>
using namespace std;

int main() {
    string s, t;
    cin >> s >> t;
    // Compare character frequencies
    cout << "false\\n";
    return 0;
}`,
    ),
    testCases: [
      { id: 'tc-1', input: 'anagram\nnagaram', expectedOutput: 'true', isHidden: false },
      { id: 'tc-2', input: 'rat\ncar', expectedOutput: 'false', isHidden: false },
      { id: 'tc-3', input: 'listen\nsilent', expectedOutput: 'true', isHidden: true },
      { id: 'tc-4', input: 'ab\na', expectedOutput: 'false', isHidden: true },
    ],
  },
  {
    id: 'prob-008',
    number: 8,
    slug: 'longest-substring-without-repeating-characters',
    title: 'Longest Substring Without Repeating Characters',
    difficulty: 'Medium',
    topic: 'Strings',
    tags: ['Sliding Window', 'Hash Map', 'Strings'],
    points: 200,
    acceptanceRate: 36.1,
    timeLimitMs: 2000,
    memoryLimitMb: 256,
    description:
      'Given a string `s`, find the length of the longest substring that contains no duplicate characters.',
    inputFormat: 'A single line containing string `s`.',
    outputFormat: 'A single integer: maximum length of a substring with all unique characters.',
    constraints: ['0 <= |s| <= 5 * 10^4', 's consists of ASCII characters.'],
    examples: [
      { input: 'abcabcbb', output: '3', explanation: 'The answer is "abc", length 3.' },
      { input: 'bbbbb', output: '1', explanation: 'The answer is "b", length 1.' },
    ],
    starterCode: tpl(
      `import sys

def solve():
    s = sys.stdin.readline().rstrip("\\n")
    # Sliding window approach
    last = {}
    left = ans = 0
    for right, ch in enumerate(s):
        if ch in last and last[ch] >= left:
            left = last[ch] + 1
        last[ch] = right
        ans = max(ans, right - left + 1)
    print(ans)

if __name__ == "__main__":
    solve()`,
      `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        String s = sc.hasNextLine() ? sc.nextLine() : "";
        // Sliding window approach
        System.out.println(0);
    }
}`,
      `#include <iostream>
#include <string>
using namespace std;

int main() {
    string s;
    getline(cin, s);
    // Sliding window approach
    cout << 0 << "\\n";
    return 0;
}`,
    ),
    testCases: [
      { id: 'tc-1', input: 'abcabcbb', expectedOutput: '3', isHidden: false },
      { id: 'tc-2', input: 'bbbbb', expectedOutput: '1', isHidden: false },
      { id: 'tc-3', input: 'pwwkew', expectedOutput: '3', isHidden: true },
      { id: 'tc-4', input: 'abcdefg', expectedOutput: '7', isHidden: true },
    ],
  },
  {
    id: 'prob-009',
    number: 9,
    slug: 'valid-parentheses',
    title: 'Valid Parentheses',
    difficulty: 'Easy',
    topic: 'Strings',
    tags: ['Stack', 'Strings'],
    points: 100,
    acceptanceRate: 41.5,
    timeLimitMs: 2000,
    memoryLimitMb: 256,
    description:
      'Given a string `s` containing only the characters `(`, `)`, `{`, `}`, `[` and `]`, determine if the input string is valid.\n\nOpen brackets must be closed by the same type of brackets and in the correct order.',
    inputFormat: 'A single line containing bracket string `s`.',
    outputFormat: 'Print `true` if valid, otherwise `false`.',
    constraints: ['1 <= |s| <= 10^4'],
    examples: [
      { input: '()[]{}', output: 'true' },
      { input: '(]', output: 'false' },
    ],
    starterCode: tpl(
      `import sys

def solve():
    s = sys.stdin.readline().strip()
    pairs = {')': '(', ']': '[', '}': '{'}
    stack = []
    for ch in s:
        if ch in pairs:
            if not stack or stack.pop() != pairs[ch]:
                print("false")
                return
        else:
            stack.append(ch)
    print("true" if not stack else "false")

if __name__ == "__main__":
    solve()`,
      `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        String s = sc.nextLine().trim();
        // Use a Deque/Stack to validate brackets
        System.out.println("false");
    }
}`,
      `#include <iostream>
#include <stack>
#include <string>
using namespace std;

int main() {
    string s;
    cin >> s;
    // Use stack to validate brackets
    cout << "false\\n";
    return 0;
}`,
    ),
    testCases: [
      { id: 'tc-1', input: '()[]{}', expectedOutput: 'true', isHidden: false },
      { id: 'tc-2', input: '(]', expectedOutput: 'false', isHidden: false },
      { id: 'tc-3', input: '{[()]}', expectedOutput: 'true', isHidden: true },
      { id: 'tc-4', input: '((({', expectedOutput: 'false', isHidden: true },
    ],
  },
  {
    id: 'prob-010',
    number: 10,
    slug: 'minimum-window-substring',
    title: 'Minimum Window Substring',
    difficulty: 'Hard',
    topic: 'Strings',
    tags: ['Sliding Window', 'Hash Map', 'Strings'],
    points: 350,
    acceptanceRate: 43.2,
    timeLimitMs: 2500,
    memoryLimitMb: 256,
    description:
      'Given two strings `s` and `t`, return the minimum window substring of `s` such that every character in `t` (including duplicates) is included in the window.\n\nIf no such substring exists, output `NONE`.',
    inputFormat: 'First line: string `s`.\nSecond line: string `t`.',
    outputFormat: 'The shortest matching substring, or `NONE` if impossible.',
    constraints: ['1 <= |s|, |t| <= 10^5', 's and t consist of English letters.'],
    examples: [
      { input: 'ADOBECODEBANC\nABC', output: 'BANC' },
      { input: 'a\naa', output: 'NONE' },
    ],
    starterCode: tpl(
      `import sys

def solve():
    lines = sys.stdin.read().splitlines()
    s, t = lines[0].strip(), lines[1].strip()
    # Implement O(|s| + |t|) sliding window
    print("NONE")

if __name__ == "__main__":
    solve()`,
      `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        String s = sc.nextLine().trim();
        String t = sc.nextLine().trim();
        // Implement O(|s| + |t|) sliding window
        System.out.println("NONE");
    }
}`,
      `#include <iostream>
#include <string>
using namespace std;

int main() {
    string s, t;
    cin >> s >> t;
    // Implement O(|s| + |t|) sliding window
    cout << "NONE\\n";
    return 0;
}`,
    ),
    testCases: [
      { id: 'tc-1', input: 'ADOBECODEBANC\nABC', expectedOutput: 'BANC', isHidden: false },
      { id: 'tc-2', input: 'a\naa', expectedOutput: 'NONE', isHidden: false },
      { id: 'tc-3', input: 'a\na', expectedOutput: 'a', isHidden: true },
      { id: 'tc-4', input: 'abczabxyc\nabc', expectedOutput: 'abc', isHidden: true },
    ],
  },

  // ===================== SORTING =====================
  {
    id: 'prob-011',
    number: 11,
    slug: 'merge-intervals',
    title: 'Merge Intervals',
    difficulty: 'Medium',
    topic: 'Sorting',
    tags: ['Intervals', 'Sorting'],
    points: 200,
    acceptanceRate: 48.2,
    timeLimitMs: 2000,
    memoryLimitMb: 256,
    description:
      'Given a collection of intervals `[start, end]`, merge all overlapping intervals and output the resulting non-overlapping intervals sorted by start time.',
    inputFormat: 'First line: integer `n`.\nNext `n` lines: two integers `start end`.',
    outputFormat: 'Each merged interval on its own line as `start end`.',
    constraints: ['1 <= n <= 10^4', '0 <= start <= end <= 10^6'],
    examples: [
      { input: '4\n1 3\n2 6\n8 10\n15 18', output: '1 6\n8 10\n15 18' },
      { input: '2\n1 4\n4 5', output: '1 5' },
    ],
    starterCode: tpl(
      `import sys

def solve():
    data = sys.stdin.read().split()
    n = int(data[0])
    intervals = []
    idx = 1
    for _ in range(n):
        intervals.append([int(data[idx]), int(data[idx+1])])
        idx += 2
    intervals.sort()
    merged = []
    for s, e in intervals:
        if not merged or s > merged[-1][1]:
            merged.append([s, e])
        else:
            merged[-1][1] = max(merged[-1][1], e)
    for s, e in merged:
        print(s, e)

if __name__ == "__main__":
    solve()`,
      `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int[][] intervals = new int[n][2];
        for (int i = 0; i < n; i++) {
            intervals[i][0] = sc.nextInt();
            intervals[i][1] = sc.nextInt();
        }
        // Sort by start and merge overlaps
    }
}`,
      `#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<pair<int,int>> intervals(n);
    for (int i = 0; i < n; i++) cin >> intervals[i].first >> intervals[i].second;
    // Sort by start and merge overlaps
    return 0;
}`,
    ),
    testCases: [
      { id: 'tc-1', input: '4\n1 3\n2 6\n8 10\n15 18', expectedOutput: '1 6\n8 10\n15 18', isHidden: false },
      { id: 'tc-2', input: '2\n1 4\n4 5', expectedOutput: '1 5', isHidden: false },
      { id: 'tc-3', input: '3\n1 10\n2 3\n4 8', expectedOutput: '1 10', isHidden: true },
    ],
  },
  {
    id: 'prob-012',
    number: 12,
    slug: 'sort-colors',
    title: 'Sort Colors',
    difficulty: 'Medium',
    topic: 'Sorting',
    tags: ['Dutch National Flag', 'Two Pointers', 'Sorting'],
    points: 200,
    acceptanceRate: 64.9,
    timeLimitMs: 2000,
    memoryLimitMb: 256,
    description:
      'Given an array `nums` containing only `0` (red), `1` (white), and `2` (blue), sort them in-place so objects of the same color are adjacent in the order `0`, `1`, `2`.',
    inputFormat: 'First line: integer `n`.\nSecond line: `n` integers in `{0, 1, 2}`.',
    outputFormat: 'Single line of `n` sorted integers separated by spaces.',
    constraints: ['1 <= n <= 10^5', 'nums[i] is 0, 1, or 2'],
    examples: [
      { input: '6\n2 0 2 1 1 0', output: '0 0 1 1 2 2' },
      { input: '3\n2 0 1', output: '0 1 2' },
    ],
    starterCode: tpl(
      `import sys

def solve():
    data = sys.stdin.read().split()
    n = int(data[0])
    nums = list(map(int, data[1:1+n]))
    # Dutch National Flag algorithm
    lo, mid, hi = 0, 0, n - 1
    while mid <= hi:
        if nums[mid] == 0:
            nums[lo], nums[mid] = nums[mid], nums[lo]
            lo += 1; mid += 1
        elif nums[mid] == 1:
            mid += 1
        else:
            nums[mid], nums[hi] = nums[hi], nums[mid]
            hi -= 1
    print(*nums)

if __name__ == "__main__":
    solve()`,
      `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int[] nums = new int[n];
        for (int i = 0; i < n; i++) nums[i] = sc.nextInt();
        // Sort in-place using 3 pointers
    }
}`,
      `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> nums(n);
    for (int i = 0; i < n; i++) cin >> nums[i];
    // Sort in-place using 3 pointers
    return 0;
}`,
    ),
    testCases: [
      { id: 'tc-1', input: '6\n2 0 2 1 1 0', expectedOutput: '0 0 1 1 2 2', isHidden: false },
      { id: 'tc-2', input: '3\n2 0 1', expectedOutput: '0 1 2', isHidden: false },
      { id: 'tc-3', input: '5\n2 2 1 0 0', expectedOutput: '0 0 1 2 2', isHidden: true },
    ],
  },
  {
    id: 'prob-013',
    number: 13,
    slug: 'kth-largest-element',
    title: 'Kth Largest Element in an Array',
    difficulty: 'Medium',
    topic: 'Sorting',
    tags: ['Heap', 'Quickselect', 'Sorting'],
    points: 200,
    acceptanceRate: 67.1,
    timeLimitMs: 2000,
    memoryLimitMb: 256,
    description:
      'Given an integer array `nums` and an integer `k`, return the `k`-th largest element in the array (in sorted order, counting duplicates).',
    inputFormat: 'First line: integers `n` and `k`.\nSecond line: `n` space-separated integers.',
    outputFormat: 'A single integer representing the `k`-th largest element.',
    constraints: ['1 <= k <= n <= 10^5', '-10^9 <= nums[i] <= 10^9'],
    examples: [
      { input: '6 2\n3 2 1 5 6 4', output: '5' },
      { input: '9 4\n3 2 3 1 2 4 5 5 6', output: '4' },
    ],
    starterCode: tpl(
      `import sys

def solve():
    data = sys.stdin.read().split()
    n, k = int(data[0]), int(data[1])
    nums = list(map(int, data[2:2+n]))
    nums.sort(reverse=True)
    print(nums[k - 1])

if __name__ == "__main__":
    solve()`,
      `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt(), k = sc.nextInt();
        int[] nums = new int[n];
        for (int i = 0; i < n; i++) nums[i] = sc.nextInt();
        // Find kth largest element
    }
}`,
      `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, k;
    cin >> n >> k;
    vector<int> nums(n);
    for (int i = 0; i < n; i++) cin >> nums[i];
    // Find kth largest element
    return 0;
}`,
    ),
    testCases: [
      { id: 'tc-1', input: '6 2\n3 2 1 5 6 4', expectedOutput: '5', isHidden: false },
      { id: 'tc-2', input: '9 4\n3 2 3 1 2 4 5 5 6', expectedOutput: '4', isHidden: false },
      { id: 'tc-3', input: '5 1\n-1 -5 -2 -9 -3', expectedOutput: '-1', isHidden: true },
    ],
  },

  // ===================== SEARCHING =====================
  {
    id: 'prob-014',
    number: 14,
    slug: 'binary-search',
    title: 'Binary Search',
    difficulty: 'Easy',
    topic: 'Searching',
    tags: ['Binary Search', 'Searching'],
    points: 100,
    acceptanceRate: 58.6,
    timeLimitMs: 2000,
    memoryLimitMb: 256,
    description:
      'Given an array of integers `nums` sorted in ascending order and an integer `target`, write a function to search `target` in `nums`. Output its 0-based index if found, otherwise output `-1`.',
    inputFormat: 'First line: integer `n`.\nSecond line: `n` sorted integers.\nThird line: integer `target`.',
    outputFormat: '0-based index of `target`, or `-1`.',
    constraints: ['1 <= n <= 10^5', 'All values in nums are unique.'],
    examples: [
      { input: '6\n-1 0 3 5 9 12\n9', output: '4' },
      { input: '6\n-1 0 3 5 9 12\n2', output: '-1' },
    ],
    starterCode: tpl(
      `import sys

def solve():
    data = sys.stdin.read().split()
    n = int(data[0])
    nums = list(map(int, data[1:1+n]))
    target = int(data[1+n])
    lo, hi = 0, n - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if nums[mid] == target:
            print(mid)
            return
        elif nums[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    print(-1)

if __name__ == "__main__":
    solve()`,
      `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int[] nums = new int[n];
        for (int i = 0; i < n; i++) nums[i] = sc.nextInt();
        int target = sc.nextInt();
        // Implement O(log n) binary search
        System.out.println(-1);
    }
}`,
      `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> nums(n);
    for (int i = 0; i < n; i++) cin >> nums[i];
    int target;
    cin >> target;
    // Implement O(log n) binary search
    cout << -1 << "\\n";
    return 0;
}`,
    ),
    testCases: [
      { id: 'tc-1', input: '6\n-1 0 3 5 9 12\n9', expectedOutput: '4', isHidden: false },
      { id: 'tc-2', input: '6\n-1 0 3 5 9 12\n2', expectedOutput: '-1', isHidden: false },
      { id: 'tc-3', input: '1\n5\n5', expectedOutput: '0', isHidden: true },
    ],
  },
  {
    id: 'prob-015',
    number: 15,
    slug: 'search-in-rotated-sorted-array',
    title: 'Search in Rotated Sorted Array',
    difficulty: 'Medium',
    topic: 'Searching',
    tags: ['Binary Search', 'Arrays', 'Searching'],
    points: 200,
    acceptanceRate: 41.9,
    timeLimitMs: 2000,
    memoryLimitMb: 256,
    description:
      'A sorted array of distinct integers has been rotated at an unknown pivot. Given the rotated array `nums` and an integer `target`, return the 0-based index of `target` in O(log n) time, or `-1` if it is not present.',
    inputFormat: 'First line: integer `n`.\nSecond line: `n` space-separated integers.\nThird line: integer `target`.',
    outputFormat: 'Index of `target` or `-1`.',
    constraints: ['1 <= n <= 10^5', 'All values are unique.'],
    examples: [
      { input: '7\n4 5 6 7 0 1 2\n0', output: '4' },
      { input: '7\n4 5 6 7 0 1 2\n3', output: '-1' },
    ],
    starterCode: tpl(
      `import sys

def solve():
    data = sys.stdin.read().split()
    n = int(data[0])
    nums = list(map(int, data[1:1+n]))
    target = int(data[1+n])
    # Modified binary search in O(log n)
    print(-1)

if __name__ == "__main__":
    solve()`,
      `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int[] nums = new int[n];
        for (int i = 0; i < n; i++) nums[i] = sc.nextInt();
        int target = sc.nextInt();
        System.out.println(-1);
    }
}`,
      `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> nums(n);
    for (int i = 0; i < n; i++) cin >> nums[i];
    int target;
    cin >> target;
    cout << -1 << "\\n";
    return 0;
}`,
    ),
    testCases: [
      { id: 'tc-1', input: '7\n4 5 6 7 0 1 2\n0', expectedOutput: '4', isHidden: false },
      { id: 'tc-2', input: '7\n4 5 6 7 0 1 2\n3', expectedOutput: '-1', isHidden: false },
      { id: 'tc-3', input: '3\n5 1 3\n5', expectedOutput: '0', isHidden: true },
    ],
  },
  {
    id: 'prob-016',
    number: 16,
    slug: 'find-minimum-in-rotated-sorted-array',
    title: 'Find Minimum in Rotated Sorted Array',
    difficulty: 'Medium',
    topic: 'Searching',
    tags: ['Binary Search', 'Searching'],
    points: 200,
    acceptanceRate: 51.6,
    timeLimitMs: 2000,
    memoryLimitMb: 256,
    description:
      'Suppose an array of length `n` sorted in ascending order is rotated between `1` and `n` times. Find the minimum element in the array in O(log n) time.',
    inputFormat: 'First line: integer `n`.\nSecond line: `n` distinct integers.',
    outputFormat: 'Single integer: the minimum element.',
    constraints: ['1 <= n <= 10^5', 'All values are unique.'],
    examples: [
      { input: '5\n3 4 5 1 2', output: '1' },
      { input: '7\n4 5 6 7 0 1 2', output: '0' },
    ],
    starterCode: tpl(
      `import sys

def solve():
    data = sys.stdin.read().split()
    n = int(data[0])
    nums = list(map(int, data[1:1+n]))
    lo, hi = 0, n - 1
    while lo < hi:
        mid = (lo + hi) // 2
        if nums[mid] > nums[hi]:
            lo = mid + 1
        else:
            hi = mid
    print(nums[lo])

if __name__ == "__main__":
    solve()`,
      `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int[] nums = new int[n];
        for (int i = 0; i < n; i++) nums[i] = sc.nextInt();
        // Binary search for pivot minimum
    }
}`,
      `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> nums(n);
    for (int i = 0; i < n; i++) cin >> nums[i];
    // Binary search for pivot minimum
    return 0;
}`,
    ),
    testCases: [
      { id: 'tc-1', input: '5\n3 4 5 1 2', expectedOutput: '1', isHidden: false },
      { id: 'tc-2', input: '7\n4 5 6 7 0 1 2', expectedOutput: '0', isHidden: false },
      { id: 'tc-3', input: '4\n11 13 15 17', expectedOutput: '11', isHidden: true },
    ],
  },

  // ===================== MATHEMATICS =====================
  {
    id: 'prob-017',
    number: 17,
    slug: 'palindrome-number',
    title: 'Palindrome Number',
    difficulty: 'Easy',
    topic: 'Mathematics',
    tags: ['Math', 'Digits'],
    points: 100,
    acceptanceRate: 57.9,
    timeLimitMs: 2000,
    memoryLimitMb: 256,
    description:
      'Given an integer `x`, output `true` if `x` is a palindrome number, and `false` otherwise. Negative integers are not palindromes.',
    inputFormat: 'A single integer `x`.',
    outputFormat: 'Print `true` or `false`.',
    constraints: ['-2^31 <= x <= 2^31 - 1'],
    examples: [
      { input: '121', output: 'true' },
      { input: '-121', output: 'false' },
    ],
    starterCode: tpl(
      `import sys

def solve():
    x = int(sys.stdin.read().strip())
    if x < 0:
        print("false")
        return
    s = str(x)
    print("true" if s == s[::-1] else "false")

if __name__ == "__main__":
    solve()`,
      `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        long x = sc.nextLong();
        // Reverse half the number or compare digits
        System.out.println("false");
    }
}`,
      `#include <iostream>
using namespace std;

int main() {
    long long x;
    cin >> x;
    // Reverse digits safely
    cout << "false\\n";
    return 0;
}`,
    ),
    testCases: [
      { id: 'tc-1', input: '121', expectedOutput: 'true', isHidden: false },
      { id: 'tc-2', input: '-121', expectedOutput: 'false', isHidden: false },
      { id: 'tc-3', input: '10', expectedOutput: 'false', isHidden: true },
      { id: 'tc-4', input: '1234321', expectedOutput: 'true', isHidden: true },
    ],
  },
  {
    id: 'prob-018',
    number: 18,
    slug: 'count-primes',
    title: 'Count Primes',
    difficulty: 'Medium',
    topic: 'Mathematics',
    tags: ['Sieve of Eratosthenes', 'Number Theory'],
    points: 200,
    acceptanceRate: 34.8,
    timeLimitMs: 2500,
    memoryLimitMb: 256,
    description:
      'Given an integer `n`, return the number of prime numbers strictly less than `n`. Use the Sieve of Eratosthenes for optimal performance.',
    inputFormat: 'A single integer `n`.',
    outputFormat: 'A single integer: count of primes strictly less than `n`.',
    constraints: ['0 <= n <= 5 * 10^6'],
    examples: [
      { input: '10', output: '4', explanation: 'Primes less than 10 are 2, 3, 5, 7.' },
      { input: '0', output: '0' },
    ],
    starterCode: tpl(
      `import sys

def solve():
    n = int(sys.stdin.read().strip())
    if n <= 2:
        print(0)
        return
    is_prime = bytearray([1]) * n
    is_prime[0] = is_prime[1] = 0
    for i in range(2, int(n ** 0.5) + 1):
        if is_prime[i]:
            is_prime[i*i:n:i] = bytearray(len(range(i*i, n, i)))
    print(sum(is_prime))

if __name__ == "__main__":
    solve()`,
      `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        // Implement Sieve of Eratosthenes
        System.out.println(0);
    }
}`,
      `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    cin >> n;
    // Implement Sieve of Eratosthenes
    cout << 0 << "\\n";
    return 0;
}`,
    ),
    testCases: [
      { id: 'tc-1', input: '10', expectedOutput: '4', isHidden: false },
      { id: 'tc-2', input: '0', expectedOutput: '0', isHidden: false },
      { id: 'tc-3', input: '100', expectedOutput: '25', isHidden: true },
      { id: 'tc-4', input: '2', expectedOutput: '0', isHidden: true },
    ],
  },
  {
    id: 'prob-019',
    number: 19,
    slug: 'fast-exponentiation',
    title: 'Modular Exponentiation',
    difficulty: 'Medium',
    topic: 'Mathematics',
    tags: ['Binary Exponentiation', 'Modulo', 'Math'],
    points: 200,
    acceptanceRate: 44.1,
    timeLimitMs: 2000,
    memoryLimitMb: 256,
    description:
      'Given three integers `a`, `b`, and `m`, compute `(a^b) mod m` efficiently using binary exponentiation in O(log b) time.',
    inputFormat: 'Single line with three space-separated integers `a b m`.',
    outputFormat: 'Single integer: `(a^b) mod m`.',
    constraints: ['0 <= a <= 10^12', '0 <= b <= 10^18', '1 <= m <= 10^9 + 7'],
    examples: [
      { input: '2 10 1000', output: '24' },
      { input: '3 13 1000000007', output: '1594323' },
    ],
    starterCode: tpl(
      `import sys

def solve():
    a, b, m = map(int, sys.stdin.read().split())
    print(pow(a, b, m))

if __name__ == "__main__":
    solve()`,
      `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        long a = sc.nextLong(), b = sc.nextLong(), m = sc.nextLong();
        // Implement binary exponentiation modulo m
        System.out.println(0);
    }
}`,
      `#include <iostream>
using namespace std;

int main() {
    long long a, b, m;
    cin >> a >> b >> m;
    // Implement binary exponentiation modulo m
    cout << 0 << "\\n";
    return 0;
}`,
    ),
    testCases: [
      { id: 'tc-1', input: '2 10 1000', expectedOutput: '24', isHidden: false },
      { id: 'tc-2', input: '3 13 1000000007', expectedOutput: '1594323', isHidden: false },
      { id: 'tc-3', input: '7 0 13', expectedOutput: '1', isHidden: true },
    ],
  },

  // ===================== DYNAMIC PROGRAMMING =====================
  {
    id: 'prob-020',
    number: 20,
    slug: 'climbing-stairs',
    title: 'Climbing Stairs',
    difficulty: 'Easy',
    topic: 'Dynamic Programming',
    tags: ['Fibonacci', 'DP'],
    points: 100,
    acceptanceRate: 53.2,
    timeLimitMs: 2000,
    memoryLimitMb: 256,
    description:
      'You are climbing a staircase with `n` steps. Each time you can climb either `1` or `2` steps. In how many distinct ways can you reach the top?',
    inputFormat: 'A single integer `n`.',
    outputFormat: 'A single integer: number of distinct ways.',
    constraints: ['1 <= n <= 90'],
    examples: [
      { input: '2', output: '2', explanation: '(1+1) or (2).' },
      { input: '3', output: '3', explanation: '(1+1+1), (1+2), or (2+1).' },
    ],
    starterCode: tpl(
      `import sys

def solve():
    n = int(sys.stdin.read().strip())
    a, b = 1, 1
    for _ in range(n - 1):
        a, b = b, a + b
    print(b)

if __name__ == "__main__":
    solve()`,
      `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        long a = 1, b = 1;
        for (int i = 1; i < n; i++) {
            long tmp = a + b;
            a = b;
            b = tmp;
        }
        System.out.println(b);
    }
}`,
      `#include <iostream>
using namespace std;

int main() {
    int n;
    cin >> n;
    long long a = 1, b = 1;
    for (int i = 1; i < n; i++) {
        long long tmp = a + b;
        a = b;
        b = tmp;
    }
    cout << b << "\\n";
    return 0;
}`,
    ),
    testCases: [
      { id: 'tc-1', input: '2', expectedOutput: '2', isHidden: false },
      { id: 'tc-2', input: '3', expectedOutput: '3', isHidden: false },
      { id: 'tc-3', input: '10', expectedOutput: '89', isHidden: true },
      { id: 'tc-4', input: '1', expectedOutput: '1', isHidden: true },
    ],
  },
  {
    id: 'prob-021',
    number: 21,
    slug: 'coin-change',
    title: 'Coin Change',
    difficulty: 'Medium',
    topic: 'Dynamic Programming',
    tags: ['Unbounded Knapsack', 'DP'],
    points: 200,
    acceptanceRate: 45.4,
    timeLimitMs: 2500,
    memoryLimitMb: 256,
    description:
      'You are given an integer array `coins` representing coin denominations and an integer `amount`. Return the fewest number of coins needed to make up that amount. If impossible, output `-1`.',
    inputFormat: 'First line: integers `n` and `amount`.\nSecond line: `n` coin denominations.',
    outputFormat: 'Minimum number of coins, or `-1`.',
    constraints: ['1 <= n <= 12', '0 <= amount <= 10^4', '1 <= coins[i] <= 10^4'],
    examples: [
      { input: '3 11\n1 2 5', output: '3', explanation: '11 = 5 + 5 + 1.' },
      { input: '1 3\n2', output: '-1' },
    ],
    starterCode: tpl(
      `import sys

def solve():
    data = sys.stdin.read().split()
    n, amount = int(data[0]), int(data[1])
    coins = list(map(int, data[2:2+n]))
    INF = amount + 1
    dp = [INF] * (amount + 1)
    dp[0] = 0
    for a in range(1, amount + 1):
        for c in coins:
            if c <= a:
                dp[a] = min(dp[a], dp[a - c] + 1)
    print(-1 if dp[amount] == INF else dp[amount])

if __name__ == "__main__":
    solve()`,
      `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt(), amount = sc.nextInt();
        int[] coins = new int[n];
        for (int i = 0; i < n; i++) coins[i] = sc.nextInt();
        // Bottom-up DP
        System.out.println(-1);
    }
}`,
      `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, amount;
    cin >> n >> amount;
    vector<int> coins(n);
    for (int i = 0; i < n; i++) cin >> coins[i];
    // Bottom-up DP
    cout << -1 << "\\n";
    return 0;
}`,
    ),
    testCases: [
      { id: 'tc-1', input: '3 11\n1 2 5', expectedOutput: '3', isHidden: false },
      { id: 'tc-2', input: '1 3\n2', expectedOutput: '-1', isHidden: false },
      { id: 'tc-3', input: '3 0\n1 2 5', expectedOutput: '0', isHidden: true },
    ],
  },
  {
    id: 'prob-022',
    number: 22,
    slug: 'house-robber',
    title: 'House Robber',
    difficulty: 'Medium',
    topic: 'Dynamic Programming',
    tags: ['Linear DP', 'DP'],
    points: 200,
    acceptanceRate: 51.8,
    timeLimitMs: 2000,
    memoryLimitMb: 256,
    description:
      'You are given a list of non-negative integers representing the amount of money in each house along a street. Adjacent houses cannot both be robbed. Output the maximum amount of money you can collect.',
    inputFormat: 'First line: integer `n`.\nSecond line: `n` non-negative integers.',
    outputFormat: 'Single integer: maximum money collectible.',
    constraints: ['1 <= n <= 10^5', '0 <= nums[i] <= 10^4'],
    examples: [
      { input: '4\n1 2 3 1', output: '4', explanation: 'Pick house 0 (1) and house 2 (3).' },
      { input: '5\n2 7 9 3 1', output: '12', explanation: 'Pick 2 + 9 + 1 = 12.' },
    ],
    starterCode: tpl(
      `import sys

def solve():
    data = sys.stdin.read().split()
    n = int(data[0])
    nums = list(map(int, data[1:1+n]))
    prev2 = prev1 = 0
    for x in nums:
        prev2, prev1 = prev1, max(prev1, prev2 + x)
    print(prev1)

if __name__ == "__main__":
    solve()`,
      `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        long prev2 = 0, prev1 = 0;
        for (int i = 0; i < n; i++) {
            long x = sc.nextLong();
            long cur = Math.max(prev1, prev2 + x);
            prev2 = prev1;
            prev1 = cur;
        }
        System.out.println(prev1);
    }
}`,
      `#include <algorithm>
#include <iostream>
using namespace std;

int main() {
    int n;
    cin >> n;
    long long prev2 = 0, prev1 = 0;
    for (int i = 0; i < n; i++) {
        long long x;
        cin >> x;
        long long cur = max(prev1, prev2 + x);
        prev2 = prev1;
        prev1 = cur;
    }
    cout << prev1 << "\\n";
    return 0;
}`,
    ),
    testCases: [
      { id: 'tc-1', input: '4\n1 2 3 1', expectedOutput: '4', isHidden: false },
      { id: 'tc-2', input: '5\n2 7 9 3 1', expectedOutput: '12', isHidden: false },
      { id: 'tc-3', input: '4\n2 1 1 2', expectedOutput: '4', isHidden: true },
    ],
  },
  {
    id: 'prob-023',
    number: 23,
    slug: 'edit-distance',
    title: 'Edit Distance',
    difficulty: 'Hard',
    topic: 'Dynamic Programming',
    tags: ['2D DP', 'Strings', 'DP'],
    points: 350,
    acceptanceRate: 57.4,
    timeLimitMs: 2500,
    memoryLimitMb: 256,
    description:
      'Given two strings `word1` and `word2`, return the minimum number of operations required to convert `word1` to `word2`. Allowed operations are insert a character, delete a character, or replace a character.',
    inputFormat: 'First line: `word1`.\nSecond line: `word2`.',
    outputFormat: 'Single integer: minimum edit distance.',
    constraints: ['0 <= |word1|, |word2| <= 500'],
    examples: [
      { input: 'horse\nros', output: '3', explanation: 'horse -> rorse -> rose -> ros.' },
      { input: 'intention\nexecution', output: '5' },
    ],
    starterCode: tpl(
      `import sys

def solve():
    lines = sys.stdin.read().splitlines()
    a = lines[0].strip() if len(lines) > 0 else ""
    b = lines[1].strip() if len(lines) > 1 else ""
    # Implement 2D Levenshtein DP
    print(0)

if __name__ == "__main__":
    solve()`,
      `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        String a = sc.nextLine().trim();
        String b = sc.nextLine().trim();
        // Implement 2D Levenshtein DP
        System.out.println(0);
    }
}`,
      `#include <iostream>
#include <string>
using namespace std;

int main() {
    string a, b;
    cin >> a >> b;
    // Implement 2D Levenshtein DP
    cout << 0 << "\\n";
    return 0;
}`,
    ),
    testCases: [
      { id: 'tc-1', input: 'horse\nros', expectedOutput: '3', isHidden: false },
      { id: 'tc-2', input: 'intention\nexecution', expectedOutput: '5', isHidden: false },
      { id: 'tc-3', input: 'kitten\nsitting', expectedOutput: '3', isHidden: true },
    ],
  },
];

export const toPublicProblem = (problem: ProblemRecord): PublicProblem => ({
  id: problem.id,
  number: problem.number,
  slug: problem.slug,
  title: problem.title,
  difficulty: problem.difficulty,
  topic: problem.topic,
  tags: problem.tags,
  points: problem.points,
  acceptanceRate: problem.acceptanceRate,
  timeLimitMs: problem.timeLimitMs,
  memoryLimitMb: problem.memoryLimitMb,
  description: problem.description,
  inputFormat: problem.inputFormat,
  outputFormat: problem.outputFormat,
  constraints: problem.constraints,
  examples: problem.examples,
  starterCode: problem.starterCode,
  sampleTestCases: problem.testCases
    .filter((tc) => !tc.isHidden)
    .map(({ id, input, expectedOutput }) => ({ id, input, expectedOutput })),
  hiddenTestCount: problem.testCases.filter((tc) => tc.isHidden).length,
});

export const findProblemBySlug = (slug: string): ProblemRecord | undefined =>
  PROBLEMS.find((p) => p.slug === slug);

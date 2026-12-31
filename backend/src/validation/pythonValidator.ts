import { spawn } from 'node:child_process';

export interface PrintCallInfo {
  isLiteralOnly: boolean;
  literalText: string | null;
  argCount: number;
}

export interface PythonAstAnalysis {
  valid: boolean;
  verifiedBy: 'python-ast' | 'structural-fallback';
  errorMessage?: string;
  hasInputRead: boolean;
  hasPrintOrStdout: boolean;
  isEmptyBody: boolean;
  allPrintsLiteral: boolean;
  printCalls: PrintCallInfo[];
  hasInfiniteLoop: boolean;
  hasRaiseStmt: boolean;
  hasDivByZero: boolean;
  hasReturnOnlyLiteral: boolean;
  hasLoop: boolean;
  loopCount: number;
  hasDictOrSet: boolean;
  hasSliceReverse: boolean;
  hasRecursion: boolean;
  calls: string[];
  binOps: string[];
  augOps: string[];
  compareOps: string[];
  nonCommentLength: number;
}

const emptyAnalysis = (
  valid: boolean,
  verifiedBy: 'python-ast' | 'structural-fallback',
  code: string,
  errorMessage?: string,
): PythonAstAnalysis => {
  const nonComment = code
    .split('\n')
    .filter((l) => !l.trim().startsWith('#'))
    .join('\n')
    .trim();
  const hasPrint = /\bprint\s*\(/.test(nonComment) || /sys\.stdout\.write\s*\(/.test(nonComment);
  const hasInput = /\b(sys\.stdin|input\s*\(|open\s*\(\s*0)/.test(nonComment);
  return {
    valid,
    verifiedBy,
    errorMessage,
    hasInputRead: hasInput,
    hasPrintOrStdout: hasPrint,
    isEmptyBody: nonComment.length < 10 || /^(pass|\.\.\.)\s*$/.test(nonComment),
    allPrintsLiteral: false,
    printCalls: [],
    hasInfiniteLoop:
      /while\s+(True|1)\s*:/i.test(nonComment) &&
      !/\b(break|return|sys\.exit|exit\s*\()\b/.test(nonComment),
    hasRaiseStmt: /\braise\b/.test(nonComment),
    hasDivByZero: /\/{1,2}\s*0(?!\d|\.)|%\s*0(?!\d|\.)/.test(nonComment),
    hasReturnOnlyLiteral: false,
    hasLoop: /\b(for|while)\b/.test(nonComment),
    loopCount: (nonComment.match(/\b(for|while)\b/g) ?? []).length,
    hasDictOrSet: /(\{\s*\}|\bset\s*\(|\bdict\s*\(|\bCounter\s*\()/.test(nonComment),
    hasSliceReverse: /\[::-1\]/.test(nonComment),
    hasRecursion: false,
    calls: [],
    binOps: [],
    augOps: [],
    compareOps: [],
    nonCommentLength: nonComment.length,
  };
};

/**
 * Pure structural fallback syntax check in TypeScript (no subprocess).
 */
export const checkPythonSyntaxFallback = (
  code: string,
): { valid: boolean; verifiedBy: 'structural-fallback'; errorMessage?: string } => {
  if (/SYNTAX_ERROR|compile_error/i.test(code)) {
    return {
      valid: false,
      verifiedBy: 'structural-fallback',
      errorMessage: 'SyntaxError: invalid syntax (detected SYNTAX_ERROR marker).',
    };
  }

  const stack: string[] = [];
  const pairs: Record<string, string> = { ')': '(', ']': '[', '}': '{' };
  let inString: string | null = null;
  let escape = false;

  for (let i = 0; i < code.length; i++) {
    const ch = code[i];
    if (inString) {
      if (escape) {
        escape = false;
      } else if (ch === '\\') {
        escape = true;
      } else if (ch === inString) {
        inString = null;
      }
      continue;
    }

    if (ch === '#') {
      while (i < code.length && code[i] !== '\n') i++;
      continue;
    }
    if (ch === '"' || ch === "'") {
      inString = ch;
      continue;
    }
    if (ch === '(' || ch === '[' || ch === '{') {
      stack.push(ch);
    } else if (ch === ')' || ch === ']' || ch === '}') {
      if (stack.pop() !== pairs[ch]) {
        return {
          valid: false,
          verifiedBy: 'structural-fallback',
          errorMessage: `SyntaxError: unmatched '${ch}'.`,
        };
      }
    }
  }

  if (inString) {
    return {
      valid: false,
      verifiedBy: 'structural-fallback',
      errorMessage: 'SyntaxError: unterminated string literal.',
    };
  }
  if (stack.length > 0) {
    return {
      valid: false,
      verifiedBy: 'structural-fallback',
      errorMessage: `SyntaxError: unclosed '${stack[stack.length - 1]}'.`,
    };
  }

  return { valid: true, verifiedBy: 'structural-fallback' };
};

const AST_ANALYZER_SCRIPT = `
import ast, json, sys

src = sys.stdin.read()
try:
    tree = ast.parse(src, filename="main.py")
except SyntaxError as e:
    line = f"line {e.lineno}" if e.lineno else "unknown line"
    text = (e.text or "").rstrip()
    print(f"SyntaxError ({line}): {e.msg}" + (f"\\n  {text}" if text else ""), file=sys.stderr)
    sys.exit(2)

def is_pure_const(node):
    if isinstance(node, ast.Constant):
        return True
    if isinstance(node, ast.UnaryOp) and isinstance(node.op, (ast.UAdd, ast.USub, ast.Not)):
        return is_pure_const(node.operand)
    if isinstance(node, ast.BinOp):
        return is_pure_const(node.left) and is_pure_const(node.right)
    return False

def eval_const_safe(node):
    if isinstance(node, ast.Constant):
        return node.value
    if isinstance(node, ast.UnaryOp):
        val = eval_const_safe(node.operand)
        if isinstance(node.op, ast.USub) and isinstance(val, (int, float)):
            return -val
        if isinstance(node.op, ast.UAdd) and isinstance(val, (int, float)):
            return +val
        if isinstance(node.op, ast.Not):
            return not val
    return None

def is_boilerplate_stmt(stmt):
    if isinstance(stmt, (ast.Pass, ast.Import, ast.ImportFrom)):
        return True
    if isinstance(stmt, ast.Expr) and isinstance(stmt.value, ast.Constant):
        return True
    return False

def is_main_guard(stmt):
    if not isinstance(stmt, ast.If):
        return False
    t = stmt.test
    return (
        isinstance(t, ast.Compare)
        and isinstance(t.left, ast.Name)
        and t.left.id == "__name__"
    )

def is_empty_body(stmts):
    meaningful = []
    for s in stmts:
        if is_boilerplate_stmt(s):
            continue
        if is_main_guard(s):
            continue
        if isinstance(s, ast.FunctionDef):
            if not is_empty_body(s.body):
                meaningful.append(s)
            continue
        meaningful.append(s)
    return len(meaningful) == 0

def call_name(node):
    if isinstance(node.func, ast.Name):
        return node.func.id
    if isinstance(node.func, ast.Attribute):
        return node.func.attr
    return ""

calls = set()
bin_ops = set()
aug_ops = set()
compare_ops = set()
print_calls = []
has_input = False
has_print_or_stdout = False
has_infinite_loop = False
has_raise = False
has_div_by_zero = False
has_loop = False
loop_count = 0
has_dict_or_set = False
has_slice_reverse = False
has_recursion = False
has_non_literal_return = False
return_count = 0

for node in ast.walk(tree):
    if isinstance(node, ast.Name) and node.id == "input":
        pass
    if isinstance(node, ast.Attribute) and node.attr == "stdin":
        has_input = True
    if isinstance(node, ast.Attribute) and node.attr == "stdout":
        has_print_or_stdout = True
    if isinstance(node, (ast.Dict, ast.Set, ast.DictComp, ast.SetComp)):
        has_dict_or_set = True
    if isinstance(node, ast.Raise):
        has_raise = True
    if isinstance(node, ast.Return):
        return_count += 1
        if node.value is not None and not is_pure_const(node.value):
            has_non_literal_return = True
    if isinstance(node, ast.Subscript) and isinstance(node.slice, ast.Slice):
        sl = node.slice
        if (
            sl.lower is None
            and sl.upper is None
            and isinstance(sl.step, ast.UnaryOp)
            and isinstance(sl.step.op, ast.USub)
            and isinstance(sl.step.operand, ast.Constant)
            and sl.step.operand.value == 1
        ):
            has_slice_reverse = True
    if isinstance(node, (ast.For, ast.AsyncFor)):
        has_loop = True
        loop_count += 1
    if isinstance(node, ast.While):
        has_loop = True
        loop_count += 1
        cond_true = (
            (isinstance(node.test, ast.Constant) and bool(node.test.value) is True)
        )
        if cond_true:
            has_exit = False
            for inner in ast.walk(node):
                if isinstance(inner, (ast.Break, ast.Return, ast.Raise)):
                    has_exit = True
                    break
                if isinstance(inner, ast.Call) and call_name(inner) in ("exit", "quit"):
                    has_exit = True
                    break
            if not has_exit:
                has_infinite_loop = True
    if isinstance(node, ast.BinOp):
        bin_ops.add(type(node.op).__name__)
        if isinstance(node.op, (ast.Div, ast.FloorDiv, ast.Mod)):
            val = eval_const_safe(node.right)
            if val == 0 and type(val) in (int, float):
                has_div_by_zero = True
    if isinstance(node, ast.AugAssign):
        aug_ops.add(type(node.op).__name__)
        if isinstance(node.op, (ast.Div, ast.FloorDiv, ast.Mod)):
            val = eval_const_safe(node.value)
            if val == 0 and type(val) in (int, float):
                has_div_by_zero = True
    if isinstance(node, ast.Compare):
        for op in node.ops:
            compare_ops.add(type(op).__name__)
    if isinstance(node, ast.FunctionDef):
        for inner in ast.walk(node):
            if isinstance(inner, ast.Call) and isinstance(inner.func, ast.Name) and inner.func.id == node.name:
                has_recursion = True
    if isinstance(node, ast.Call):
        cname = call_name(node)
        if cname:
            calls.add(cname)
        if cname in ("dict", "set", "Counter", "defaultdict"):
            has_dict_or_set = True
        if cname == "input":
            has_input = True
        if cname == "open" and node.args and isinstance(node.args[0], ast.Constant) and node.args[0].value == 0:
            has_input = True
        if cname == "print":
            has_print_or_stdout = True
            lit_only = all(is_pure_const(a) for a in node.args) and len(node.args) > 0
            lit_text = None
            if lit_only:
                parts = []
                for a in node.args:
                    v = eval_const_safe(a)
                    parts.append("" if v is None else str(v))
                lit_text = " ".join(parts)
            print_calls.append({
                "isLiteralOnly": lit_only,
                "literalText": lit_text,
                "argCount": len(node.args),
            })

all_prints_literal = len(print_calls) > 0 and all(p["isLiteralOnly"] for p in print_calls)

print(json.dumps({
    "valid": True,
    "hasInputRead": has_input,
    "hasPrintOrStdout": has_print_or_stdout,
    "isEmptyBody": is_empty_body(tree.body),
    "allPrintsLiteral": all_prints_literal,
    "printCalls": print_calls,
    "hasInfiniteLoop": has_infinite_loop,
    "hasRaiseStmt": has_raise,
    "hasDivByZero": has_div_by_zero,
    "hasReturnOnlyLiteral": return_count > 0 and not has_non_literal_return,
    "hasLoop": has_loop,
    "loopCount": loop_count,
    "hasDictOrSet": has_dict_or_set,
    "hasSliceReverse": has_slice_reverse,
    "hasRecursion": has_recursion,
    "calls": sorted(calls),
    "binOps": sorted(bin_ops),
    "augOps": sorted(aug_ops),
    "compareOps": sorted(compare_ops),
}))
`;

/**
 * Safely parses & statically analyzes Python code using `python -I -S` + `ast.parse` ONLY.
 *
 * SECURITY:
 * - Zero user code is EVER executed (pure AST parsing and tree inspection).
 * - Isolated mode (`-I`), no site import (`-S`), empty env, `shell: false`, 2s timeout.
 */
export const analyzePythonCode = (code: string): Promise<PythonAstAnalysis> => {
  if (/SYNTAX_ERROR|compile_error/i.test(code)) {
    return Promise.resolve(
      emptyAnalysis(
        false,
        'python-ast',
        code,
        'SyntaxError: invalid syntax (explicit SYNTAX_ERROR marker detected).',
      ),
    );
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = (analysis: PythonAstAnalysis) => {
      if (!settled) {
        settled = true;
        resolve(analysis);
      }
    };

    try {
      const child = spawn('python', ['-I', '-S', '-c', AST_ANALYZER_SCRIPT], {
        shell: false,
        env: {},
        stdio: ['pipe', 'pipe', 'pipe'],
      });

      let stdout = '';
      let stderr = '';
      const timer = setTimeout(() => {
        child.kill();
        const fb = checkPythonSyntaxFallback(code);
        finish(emptyAnalysis(fb.valid, 'structural-fallback', code, fb.errorMessage));
      }, 2000);

      child.stdout.on('data', (chunk: Buffer) => {
        if (stdout.length < 32768) stdout += chunk.toString('utf8');
      });
      child.stderr.on('data', (chunk: Buffer) => {
        if (stderr.length < 2048) stderr += chunk.toString('utf8');
      });

      child.on('error', () => {
        clearTimeout(timer);
        const fb = checkPythonSyntaxFallback(code);
        finish(emptyAnalysis(fb.valid, 'structural-fallback', code, fb.errorMessage));
      });

      child.on('close', (exitCode) => {
        clearTimeout(timer);
        if (exitCode === 2) {
          finish(
            emptyAnalysis(
              false,
              'python-ast',
              code,
              stderr.trim() || 'SyntaxError: invalid Python syntax.',
            ),
          );
          return;
        }
        if (exitCode === 0) {
          try {
            const parsed = JSON.parse(stdout) as Omit<
              PythonAstAnalysis,
              'verifiedBy' | 'nonCommentLength'
            >;
            const nonComment = code
              .split('\n')
              .filter((l) => !l.trim().startsWith('#'))
              .join('\n')
              .trim();
            finish({
              ...parsed,
              verifiedBy: 'python-ast',
              nonCommentLength: nonComment.length,
            });
            return;
          } catch {
            // Fall through to structural fallback
          }
        }
        const fb = checkPythonSyntaxFallback(code);
        finish(emptyAnalysis(fb.valid, 'structural-fallback', code, fb.errorMessage));
      });

      child.stdin.write(code.slice(0, 65536));
      child.stdin.end();
    } catch {
      const fb = checkPythonSyntaxFallback(code);
      finish(emptyAnalysis(fb.valid, 'structural-fallback', code, fb.errorMessage));
    }
  });
};

// Backwards-compatible helper used by existing callers/tests
export const verifyPythonSyntax = async (
  code: string,
): Promise<{
  valid: boolean;
  verifiedBy: 'python-ast' | 'structural-fallback';
  errorMessage?: string;
}> => {
  const analysis = await analyzePythonCode(code);
  return {
    valid: analysis.valid,
    verifiedBy: analysis.verifiedBy,
    errorMessage: analysis.errorMessage,
  };
};

export interface StaticRiskCheck {
  verdict?: 'Runtime Error' | 'Time Limit Exceeded' | 'Wrong Answer';
  message?: string;
}

/**
 * Deterministic risk detection using AST facts + explicit markers.
 */
export const detectDeterministicPythonOutcome = (
  code: string,
  ast?: PythonAstAnalysis,
): StaticRiskCheck => {
  if (/TIME_LIMIT|INFINITE_LOOP/i.test(code)) {
    return {
      verdict: 'Time Limit Exceeded',
      message: 'Simulated Time Limit Exceeded (TIME_LIMIT marker detected).',
    };
  }

  if (
    ast?.hasInfiniteLoop ||
    (/while\s+(True|1)\s*:/i.test(code) &&
      !/\b(break|return|sys\.exit|exit\s*\()\b/.test(code))
  ) {
    return {
      verdict: 'Time Limit Exceeded',
      message:
        'Detected obvious infinite loop (`while True:` / `while 1:` without break, return, or exit).',
    };
  }

  if (/RUNTIME_ERROR|ZeroDivisionError/i.test(code)) {
    return {
      verdict: 'Runtime Error',
      message: 'Detected explicit RUNTIME_ERROR / ZeroDivisionError marker.',
    };
  }

  if (ast?.hasDivByZero || /\/{1,2}\s*0(?!\d|\.)|%\s*0(?!\d|\.)/.test(code)) {
    return {
      verdict: 'Runtime Error',
      message: 'Detected static division or modulo by zero (`ZeroDivisionError`).',
    };
  }

  if (ast?.hasRaiseStmt) {
    return {
      verdict: 'Runtime Error',
      message: 'Detected explicit `raise` statement that triggers a runtime error.',
    };
  }

  if (/WRONG_ANSWER/i.test(code)) {
    return {
      verdict: 'Wrong Answer',
      message: 'Simulated Wrong Answer (WRONG_ANSWER marker detected).',
    };
  }

  if (ast?.isEmptyBody) {
    return {
      verdict: 'Wrong Answer',
      message: 'Empty implementation: no executable solution logic found.',
    };
  }

  const withoutComments = code
    .split('\n')
    .filter((line) => !line.trim().startsWith('#'))
    .join('\n')
    .trim();

  const hasOutput = ast?.hasPrintOrStdout ?? /\bprint\s*\(/.test(withoutComments);
  if (!hasOutput) {
    return {
      verdict: 'Wrong Answer',
      message: 'Missing required stdout output (no `print` or `sys.stdout.write` call found).',
    };
  }

  if (withoutComments.length < 15) {
    return {
      verdict: 'Wrong Answer',
      message: 'Solution appears incomplete or trivial (too short to implement the required logic).',
    };
  }

  return {};
};

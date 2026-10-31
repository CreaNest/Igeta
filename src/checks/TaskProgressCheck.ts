// tasks の文書 (`kind: tasks`) が進み具合を持たず、PBI の GitHub Issue を指していることの検査。
// Spec: docs/person/decisions/proposed/0019-task-progress-in-github-issues.md 決定 3・4・7、移行。
//
// 進み具合の正本は GitHub Issue と Projects で、文書は作業の中身だけを書く。新しい構成 (docs/person・ai・client の
// どれかがある) の repo で、tasks の文書に次のどれかがあれば違反にする:
//   - チェックの付いた行 (`- [x]`)。進み具合を文書に書いている
//   - 「状況:」の行。同じく進み具合
//   - `**Issue**:` の行が無い、か、値が Issue の URL でも `未起票` でもない
// 空のチェックボックスの行 (`- [ ]`) は、旧い行形式の移行の間だけ警告にする (次のメジャー版で違反)。
// コードフェンスと HTML コメントの中は例なので読まない。旧い構成の repo では何も出さない (ADR-0005)。
// `未起票` が承認の後まで残っているかは見ない。承認は計画の PR の merge で、Issue はその後に作るので、
// merge 直後の main では `未起票` が正しい状態になる (ADR-0019 決定 7)。

import { readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import type { Check, CheckContext } from '../core/Check.js';
import { isDirectory, listDocFiles } from '../core/DocFiles.js';
import { parseFrontmatter, scalar } from '../core/Frontmatter.js';
import type { Violation } from '../core/Report.js';
import { detectLayout } from '../core/Role.js';

const CHECKED_RE = /^\s*[-*+]\s+\[[xX]\]/;
const UNCHECKED_RE = /^\s*[-*+]\s+\[ \]/;
const STATUS_RE = /^\s*(?:[-*+]\s+)?(?:\*\*)?状況(?:\*\*)?\s*[:：]/;
const ISSUE_LINE_RE = /^\s*\*\*Issue\*\*\s*[:：]\s*(.*?)\s*$/;
const ISSUE_VALUE_RE = /^(?:<https:\/\/github\.com\/[^/\s]+\/[^/\s]+\/issues\/\d+>|https:\/\/github\.com\/[^/\s]+\/[^/\s]+\/issues\/\d+|未起票)$/;
const RULE = '進み具合は GitHub Issue と Projects に置く (Igeta の ADR-0019)';

/** コードフェンスと HTML コメントの外にある本文の行を、1 始まりの行番号と組で返す */
function proseLines(lines: readonly string[], bodyStart: number): { readonly text: string; readonly line: number }[] {
  const result: { text: string; line: number }[] = [];
  let fence: string | null = null;
  let isInComment = false;
  for (let i = bodyStart; i < lines.length; i += 1) {
    const text = lines[i] ?? '';
    const fenceMarker = /^\s{0,3}(`{3,}|~{3,})/.exec(text)?.[1]?.[0];
    if (fenceMarker !== undefined && !isInComment) {
      if (fence === null) fence = fenceMarker;
      else if (fence === fenceMarker) fence = null;
      continue;
    }
    if (fence !== null) continue;
    if (isInComment) {
      if (text.includes('-->')) isInComment = false;
      continue;
    }
    if (text.includes('<!--') && !text.includes('-->')) {
      isInComment = true;
      continue;
    }
    result.push({ text: text.replace(/<!--.*?-->/g, ''), line: i + 1 });
  }
  return result;
}

/** tasks の文書 1 本の違反と警告 */
function inspectTasksDoc(lines: readonly string[], bodyStart: number, file: string): { violations: Violation[]; warnings: string[] } {
  const violations: Violation[] = [];
  const warnings: string[] = [];
  let issueLineCount = 0;
  for (const { text, line } of proseLines(lines, bodyStart)) {
    if (CHECKED_RE.test(text)) {
      violations.push({ severity: 'violation', message: `チェックの付いた行は進み具合を文書に書いている。${RULE}`, file, line });
    } else if (UNCHECKED_RE.test(text)) {
      warnings.push(`${file}:${line} チェックボックスの行は旧い行形式。移行の間は読むが、次のメジャー版で違反にする (\`- T001 …\` に直す。${RULE})`);
    }
    if (STATUS_RE.test(text)) {
      violations.push({ severity: 'violation', message: `「状況:」の行は進み具合を文書に書いている。${RULE}`, file, line });
    }
    const issueValue = ISSUE_LINE_RE.exec(text)?.[1];
    if (issueValue === undefined) continue;
    issueLineCount += 1;
    if (!ISSUE_VALUE_RE.test(issueValue)) {
      violations.push({ severity: 'violation', message: `\`**Issue**:\` の値は Issue の URL か \`未起票\`: ${issueValue}`, file, line });
    }
  }
  if (issueLineCount === 0) {
    violations.push({ severity: 'violation', message: `\`**Issue**:\` の行が無い (承認前は \`未起票\`、承認後は Issue の URL)。${RULE}`, file });
  }
  return { violations, warnings };
}

/** tasks の文書の進み具合と Issue の行を見る検査 (docs-check の 1 本) */
export class TaskProgressCheck implements Check {
  readonly name = 'task-progress-check';
  #warnings: string[] = [];

  get warnings(): readonly string[] {
    return this.#warnings;
  }

  run(ctx: CheckContext): readonly Violation[] {
    this.#warnings = [];
    const docsDir = join(ctx.targetRoot, 'docs');
    if (!isDirectory(docsDir) || detectLayout(docsDir) !== 'v4') return [];

    const violations: Violation[] = [];
    for (const rel of listDocFiles(docsDir)) {
      const abs = join(docsDir, rel);
      const lines = readFileSync(abs, 'utf8').split(/\r?\n/);
      const meta = parseFrontmatter(lines);
      if (meta === null || scalar(meta.data, 'kind') !== 'tasks') continue;
      const result = inspectTasksDoc(lines, meta.bodyStart, relative(ctx.targetRoot, abs));
      violations.push(...result.violations);
      this.#warnings.push(...result.warnings);
    }
    return violations;
  }
}

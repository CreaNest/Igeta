// tasks の文書が進み具合を持たず、PBI の GitHub Issue を指していることの検査 (docs-check の 1 本)。
// Spec: docs/ai/specs/shared/tests/15-task-progress.md の TP1〜TP7 / ADR-0019 決定 3・4・8 と移行の節。
//
// 進み具合の正本は GitHub Issue と Projects で、文書は作業の中身だけを書く。新しい構成 (docs/person・ai・client の
// どれかがある) の repo の `ai/specs/tasks/` の下の `kind: tasks` の文書で、次を指摘する:
//   - チェックボックスの行 (`- [x]`・`- [ ]`。タスク行に限らず箇条書き全部)
//   - 「状況」の行 (箇条書き・太字・見出し・表のセル)
//   - `**Issue**:` の行が無い、か、値が Issue の URL (`<url>`・裸の url・`[ラベル](url)`) でも `未起票` でもない
// 指摘は、Igeta の版が TASK_PROGRESS_VIOLATION_FROM_MAJOR より前なら警告、以降なら違反 (ADR-0005 の版の切替と同じ)。
// 本文の読み方 (コードフェンス・HTML コメント・AUTOGEN を除く) は LineClassifier.bodyTextOf、行頭のチェックボックスは
// TaskLine.checkboxStateOf に任せる。`未起票` が承認の後まで残るかは見ない (ADR-0019 決定 8)。

import { readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import type { Check, CheckContext } from '../core/Check.js';
import { isDirectory, listDocFiles } from '../core/DocFiles.js';
import { parseFrontmatter, scalar } from '../core/Frontmatter.js';
import { bodyTextOf } from '../core/LineClassifier.js';
import type { Violation } from '../core/Report.js';
import { detectLayout } from '../core/Role.js';
import { checkboxStateOf } from '../core/TaskLine.js';
import { enforcementFromVersion } from '../core/Version.js';

/** 指摘を違反にする Igeta のメジャー版。これより前の版では警告 */
export const TASK_PROGRESS_VIOLATION_FROM_MAJOR = 1;

const TASKS_DIR = join('ai', 'specs', 'tasks');
const STATUS_RE = /^\s*(?:>\s*)*(?:#{1,6}\s+|[-*+]\s+)?(?:\*\*)?状況(?:\*\*)?\s*[:：]/;
const STATUS_CELL_RE = /\|\s*(?:\*\*)?状況(?:\*\*)?\s*[:：|]/;
const ISSUE_LINE_RE = /^\s*(?:>\s*)*(?:[-*+]\s+)?\*\*Issue\*\*\s*[:：]\s*(.*?)\s*$/;
// 番号の後ろの `#issue-…`・`/`・`?…` (共有ボタンが付ける形) も受ける
const ISSUE_URL = String.raw`https://github\.com/[^/\s]+/[^/\s]+/issues/\d+(?:[/?#][^\s>)]*)?`;
const ISSUE_VALUE_RE = new RegExp(String.raw`^(?:<${ISSUE_URL}>|${ISSUE_URL}|\[[^\]]*\]\(${ISSUE_URL}\)|未起票)(?:\s+\S.*)?$`);
const RULE = '進み具合は GitHub Issue と Projects に置く (Igeta の ADR-0019)';

interface Finding {
  readonly message: string;
  readonly line?: number;
}

const isStatusLine = (text: string): boolean => STATUS_RE.test(text) || (text.trimStart().startsWith('|') && STATUS_CELL_RE.test(text));

/** tasks の文書 1 本の指摘 */
function inspectTasksDoc(lines: readonly string[], bodyStart: number): Finding[] {
  const findings: Finding[] = [];
  let issueLineCount = 0;
  bodyTextOf(lines).forEach((text, index) => {
    if (index < bodyStart) return;
    const line = index + 1;
    const checkbox = checkboxStateOf(text);
    if (checkbox !== 'none') {
      findings.push({ message: `チェックボックスの行は進み具合を文書に書いている (\`- T001 …\` の形にする)。${RULE}`, line });
    }
    if (isStatusLine(text)) findings.push({ message: `「状況」の行は進み具合を文書に書いている。${RULE}`, line });
    const issueValue = ISSUE_LINE_RE.exec(text)?.[1];
    if (issueValue === undefined) return;
    issueLineCount += 1;
    if (!ISSUE_VALUE_RE.test(issueValue)) {
      findings.push({ message: `\`**Issue**:\` の値は Issue の URL (後ろにラベルを付けてよい) か \`未起票\`: ${issueValue}`, line });
    }
  });
  if (issueLineCount === 0) findings.push({ message: `\`**Issue**:\` の行が無い (承認前は \`未起票\`、承認後は Issue の URL)。${RULE}` });
  return findings;
}

/** tasks の文書の進み具合と Issue の行を見る検査 */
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
    const tasksDir = join(docsDir, TASKS_DIR);
    if (!isDirectory(tasksDir)) return [];
    const tasksDocs = listDocFiles(tasksDir);
    if (tasksDocs.length === 0) return [];

    const enforcement = enforcementFromVersion(ctx.igetaRoot, TASK_PROGRESS_VIOLATION_FROM_MAJOR);
    if (enforcement.kind === 'cannot-check') {
      const message = `Igeta の版を読めないため、tasks の文書の指摘を警告にするか違反にするかを決められない: ${enforcement.detail}`;
      return [{ severity: 'cannot-check', message }];
    }
    const isViolation = enforcement.kind === 'violation';

    const violations: Violation[] = [];
    for (const rel of tasksDocs) {
      const abs = join(tasksDir, rel);
      const lines = readFileSync(abs, 'utf8').split(/\r?\n/);
      const meta = parseFrontmatter(lines);
      if (meta === null || scalar(meta.data, 'kind') !== 'tasks') continue;
      const file = relative(ctx.targetRoot, abs);
      for (const finding of inspectTasksDoc(lines, meta.bodyStart)) {
        if (isViolation) {
          violations.push({ severity: 'violation', message: finding.message, file, ...(finding.line === undefined ? {} : { line: finding.line }) });
          continue;
        }
        const location = finding.line === undefined ? file : `${file}:${finding.line}`;
        this.#warnings.push(`${location} ${finding.message} (警告。Igeta ${TASK_PROGRESS_VIOLATION_FROM_MAJOR}.0.0 から違反)`);
      }
    }
    return violations;
  }
}

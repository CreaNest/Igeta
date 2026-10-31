// tasks の文書の行の読み方を 1 か所に持つ。analyze・review-sheet --diff・docs-check (TaskProgressCheck) が使う。
// 行形式は `- T001 [P] [FN-001] 説明 (path)`。移行の間は、旧い `- [ ] T001`・`- [x] T001` も同じタスク行として読む
// (ADR-0019 移行)。チェックボックスは、タスク行に限らず箇条書き全部 (インデント・`*`・`+` を含む) で見る。

/** 解析したタスク行 1 本 */
export interface ParsedTaskLine {
  readonly taskId: string;
  /** `[FN-001]` のような追跡する上流 ID */
  readonly refs: readonly string[];
  readonly description: string;
  readonly path: string;
}

/** 箇条書きの行頭のチェックボックスの状態 */
export type CheckboxState = 'checked' | 'empty' | 'none';

// 行末の `(path)` は path らしい形 (空白を含まず、`/` か `.` を含む) だけを受ける。`(並列にしない)` のような括弧書きをタスクにしない
const TASK_LINE_RE = /^-\s*(?:\[[ xX]\]\s*)?(T\d+)\s*(?:\[P\]\s*)?((?:\[[A-Z0-9-]+\]\s*)*)(.*?)\s*\(([^)\s]*[/.][^)\s]*)\)\s*$/;
const BRACKET_ID_RE = /\[([A-Z]{2,8}-\d{3})\]/g;
const LEGACY_MARKER_RE = /^-\s*\[[ xX]\]/;
// T 番号で始まる箇条書きは全部タスク行の候補にする。読めなければ解析の失敗として出し、黙って消える行を作らない
const NEW_MARKER_RE = /^-\s*T\d+\b/;
const CHECKBOX_RE = /^\s*(?:>\s*)*[-*+]\s+\[([ xX])\]/;

/** 行 (前後の空白は除いたもの) をタスク行として読む。行形式に合わなければ undefined */
export function parseTaskLine(trimmed: string): ParsedTaskLine | undefined {
  const matched = TASK_LINE_RE.exec(trimmed);
  if (matched === null) return undefined;
  const [, taskId, refsRaw, description, path] = matched;
  return {
    taskId: taskId ?? '',
    refs: [...(refsRaw ?? '').matchAll(BRACKET_ID_RE)].map((match) => match[1] ?? ''),
    description: (description ?? '').trim(),
    path: (path ?? '').trim(),
  };
}

/** タスク行に見える行 (行形式に合わなければ、解析の失敗として数える対象) */
export function isTaskLineCandidate(trimmed: string): boolean {
  return LEGACY_MARKER_RE.test(trimmed) || NEW_MARKER_RE.test(trimmed);
}

/** 箇条書きの行頭のチェックボックスの状態。箇条書きでない行とチェックボックスの無い行は none */
export function checkboxStateOf(line: string): CheckboxState {
  const mark = CHECKBOX_RE.exec(line)?.[1];
  if (mark === undefined) return 'none';
  return mark === ' ' ? 'empty' : 'checked';
}

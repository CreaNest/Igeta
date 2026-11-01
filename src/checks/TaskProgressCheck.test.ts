// node --test dist/checks/TaskProgressCheck.test.js
// tasks の文書の進み具合と Issue の行の検査。テスト仕様 15 (docs/ai/specs/shared/tests/15-task-progress.md) の
// TST-101〜110 に 1 本ずつ対応する。指摘の有無は、警告になる版 (0.6.0) と違反になる版 (1.0.0) の両方で同じ。
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, describe, it } from 'node:test';
import assert from 'node:assert/strict';

import type { Violation } from '../core/Report.js';
import { TaskProgressCheck, TASK_PROGRESS_VIOLATION_FROM_MAJOR } from './TaskProgressCheck.js';

const workspaces: string[] = [];

after(() => {
  for (const dir of workspaces) rmSync(dir, { recursive: true, force: true });
});

function makeDir(prefix: string): string {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  workspaces.push(dir);
  return dir;
}

function write(root: string, relPath: string, content: string): void {
  const target = join(root, relPath);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, content);
}

/** 版だけを持つ Igeta の root。version が空なら package.json を置かない (版が読めない) */
function igetaRootWithVersion(version: string): string {
  const igetaRoot = makeDir('igeta-taskprogress-pkg-');
  if (version !== '') write(igetaRoot, 'package.json', JSON.stringify({ name: 'igeta', version }));
  return igetaRoot;
}

const VIOLATION_VERSION = `${TASK_PROGRESS_VIOLATION_FROM_MAJOR}.0.0`;

/** 新しい構成の repo に tasks の文書 1 本 (本文は body) を置き、違反になる版で検査する。本文は 6 行目から */
function check(body: readonly string[], options: { kind?: string; path?: string; version?: string } = {}) {
  const root = makeDir('igeta-taskprogress-');
  const frontmatter = ['---', 'id: tasks-feature', `kind: ${options.kind ?? 'tasks'}`, '---', ''];
  write(root, join('docs', options.path ?? 'ai/specs/tasks/01-feature.md'), [...frontmatter, ...body, ''].join('\n'));
  write(root, 'docs/person/README.md', '# person\n');
  const checker = new TaskProgressCheck();
  const violations: readonly Violation[] = checker.run({ targetRoot: root, igetaRoot: igetaRootWithVersion(options.version ?? VIOLATION_VERSION) });
  return { violations, warnings: checker.warnings, lines: violations.map((violation) => violation.line) };
}

const URL = 'https://github.com/acme/shop/issues/12';
const ISSUE = `**Issue**: <${URL}>`;

describe('TaskProgressCheck (テスト仕様 15)', () => {
  it('[TST-101] Issue の URL があり、タスク行が `- T001` なら指摘 0', () => {
    assert.deepEqual(check([ISSUE, '', '- T001 [FN-001] 実装する (src/a.ts)']).violations, []);
  });

  it('[TST-102] 裸の url・リンク・ラベル付き・未起票は通る', () => {
    assert.deepEqual(check([`**Issue**: ${URL}`, `**Issue**: [#12](${URL})`, `**Issue**: <${URL}> (PBI-11)`, '**Issue**: 未起票']).violations, []);
    assert.deepEqual(check([`**Issue**: ${URL}#issue-987654`, `**Issue**: <${URL}/>`, `**Issue**: [#12](${URL}#issue-987654) (PBI-11)`]).violations, []);
  });

  it('[TST-103] URL でも未起票でもない値は指摘', () => {
    assert.deepEqual(check(['**Issue**: <PBI の Issue の URL>', '**Issue**: https://github.com/acme/shop/pull/12']).lines, [6, 7]);
  });

  it('[TST-104] Issue の行が無ければ指摘、引用の中にあれば数える', () => {
    assert.match(check(['- T001 [FN-001] 実装する (src/a.ts)']).violations[0]?.message ?? '', /Issue\*\*:` の行が無い/);
    assert.deepEqual(check(['> **TL;DR**: 例', `> **Issue**: <${URL}>`]).violations, []);
    assert.deepEqual(check(['> **TL;DR**: 例', `> - **Issue**: <${URL}>`]).violations, []);
    assert.deepEqual(check([`- **Issue**: 未起票`]).violations, []);
  });

  it('[TST-105] チェックボックスの行は、タスク行でも確認項目でも、空でも指摘', () => {
    assert.deepEqual(check([ISSUE, '- [x] T001 [FN-001] 実装する (src/a.ts)', '* [X] 対象: src/b.ts', '  + [x] RED', '> - [ ] 例', '- [ ] T002']).lines, [7, 8, 9, 10, 11]);
  });

  it('[TST-106] 「状況」の行は、箇条書き・太字・見出し・表のセルでも指摘', () => {
    const body = [ISSUE, '**状況**: 済', '- 状況: 済', '状況：途中', '## 状況: 済', '| 状況: 済 |', '| T | 状況 |'];
    assert.deepEqual(check(body).lines, [7, 8, 9, 10, 11, 12]);
  });

  it('[TST-107] コードフェンスと HTML コメントの中は読まない', () => {
    const body = [ISSUE, '```markdown', '- [x] T001 例', '状況: 例', '```', '<!--', '- [x] T002 例', '-->', '<!-- 状況: 例 -->'];
    assert.deepEqual(check(body).violations, []);
  });

  it('[TST-108] 行の途中で開くコメントの前と、閉じて開き直す間は読む', () => {
    assert.deepEqual(check([ISSUE, '- [x] T001 済 <!-- 理由', '-->', '<!--', '終わり --> - [x] T009 <!-- 例', '-->']).lines, [7, 10]);
    assert.deepEqual(check([ISSUE, 'a <!-- b --> c <!-- d', '```', '-->', '```', '- [x] T001 x (p)', '状況: 済']).lines, [11, 12]);
  });

  it('[TST-109] tasks 以外の kind・旧い構成・ai/specs/tasks/ の外は読まない', () => {
    assert.deepEqual(check(['- [x] 済み', '状況: 済み'], { kind: 'guide' }).violations, []);
    assert.deepEqual(check(['- [x] 済み'], { path: 'ai/specs/reservation/tests/01-feature.md' }).violations, []);
    const legacy = makeDir('igeta-taskprogress-legacy-');
    write(legacy, 'docs/design/tasks/01.md', '---\nkind: tasks\n---\n- [x] 済み\n');
    assert.deepEqual(new TaskProgressCheck().run({ targetRoot: legacy, igetaRoot: igetaRootWithVersion(VIOLATION_VERSION) }), []);
  });

  it('[TST-110] 1.0.0 より前は警告だけ、1.0.0 から違反だけ、版が読めなければ検査不能', () => {
    const body = [ISSUE, '- [x] T001 [FN-001] 実装する (src/a.ts)'];
    const early = check(body, { version: '0.6.0' });
    assert.deepEqual(early.violations, []);
    assert.equal(early.warnings.length, 1);
    assert.match(early.warnings[0] ?? '', /01-feature\.md:7 .*1\.0\.0 から違反/);
    const late = check(body, { version: VIOLATION_VERSION });
    assert.deepEqual(late.lines, [7]);
    assert.deepEqual(late.warnings, []);
    assert.equal(check(body, { version: '' }).violations[0]?.severity, 'cannot-check');
  });
});

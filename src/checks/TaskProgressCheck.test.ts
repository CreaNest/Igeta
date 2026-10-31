// node --test dist/checks/TaskProgressCheck.test.js
// tasks の文書の進み具合と Issue の行の検査 (ADR-0019)。チェックの付いた行・「状況:」・Issue の行の欠け・不正な値で
// 落ち、`- [ ]` は警告だけ、例 (コードフェンス・HTML コメント) と tasks 以外の文書と旧い構成は見ないことを確かめる。
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { IGETA_ROOT } from '../core/Paths.js';
import { TaskProgressCheck } from './TaskProgressCheck.js';

const workspaces: string[] = [];

after(() => {
  for (const dir of workspaces) rmSync(dir, { recursive: true, force: true });
});

/** 新しい構成の repo に、tasks の文書 1 本 (本文は body) を置いて検査する */
function check(body: readonly string[], options: { kind?: string; folder?: string } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'igeta-taskprogress-'));
  workspaces.push(root);
  const target = join(root, 'docs', options.folder ?? 'ai/specs/tasks', '01-feature.md');
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, ['---', 'id: tasks-feature', `kind: ${options.kind ?? 'tasks'}`, '---', '', ...body, ''].join('\n'));
  const checker = new TaskProgressCheck();
  const violations = checker.run({ targetRoot: root, igetaRoot: IGETA_ROOT });
  return { violations, warnings: checker.warnings, lines: violations.map((violation) => violation.line) };
}

const ISSUE_URL = '**Issue**: <https://github.com/acme/shop/issues/12>';

describe('TaskProgressCheck', () => {
  it('Issue の URL か未起票があり、行が `- T001` なら通る', () => {
    assert.deepEqual(check([ISSUE_URL, '', '- T001 [FN-001] 実装する (src/a.ts)']).violations, []);
    assert.deepEqual(check(['**Issue**: 未起票', '**Issue**: https://github.com/acme/shop/issues/3']).violations, []);
  });

  it('チェックの付いた行は、タスク行でも確認項目でも違反', () => {
    const result = check([ISSUE_URL, '', '- [x] T001 [FN-001] 実装する (src/a.ts)', '- [X] 対象: src/b.ts', '  - [x] RED']);
    assert.deepEqual(result.lines, [8, 9, 10]);
    assert.ok(result.violations.every((violation) => violation.message.includes('進み具合')));
  });

  it('「状況:」の行は書き方を問わず違反', () => {
    const result = check([ISSUE_URL, '**状況**: 実装は済み', '- 状況: 全 PBI を実装済み', '状況：途中']);
    assert.deepEqual(result.lines, [7, 8, 9]);
  });

  it('Issue の行が無い・値が URL でも未起票でもないと違反', () => {
    assert.match(check(['- T001 [FN-001] 実装する (src/a.ts)']).violations[0]?.message ?? '', /Issue\*\*:` の行が無い/);
    assert.deepEqual(check(['**Issue**: <PBI の Issue の URL>']).lines, [6]);
    assert.deepEqual(check(['**Issue**: https://github.com/acme/shop/pull/12']).lines, [6]);
  });

  it('空のチェックボックスは移行の間は警告だけ', () => {
    const result = check([ISSUE_URL, '- [ ] T001 [FN-001] 実装する (src/a.ts)']);
    assert.deepEqual(result.violations, []);
    assert.equal(result.warnings.length, 1);
    assert.match(result.warnings[0] ?? '', /:7 .*次のメジャー版で違反/);
  });

  it('コードフェンスと HTML コメントの中は例なので読まない', () => {
    const body = [ISSUE_URL, '```markdown', '- [x] T001 例', '状況: 例', '```', '<!--', '- [x] T002 例', '-->', '<!-- 状況: 例 -->'];
    assert.deepEqual(check(body).violations, []);
  });

  it('tasks 以外の文書と、旧い構成の repo は見ない', () => {
    assert.deepEqual(check(['- [x] 済み', '状況: 済み'], { kind: 'guide', folder: 'ai/handbook/how-to' }).violations, []);
    assert.deepEqual(check(['- [x] 済み'], { folder: 'design/tasks' }).violations, []);
  });
});

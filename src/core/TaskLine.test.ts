// node --test dist/core/TaskLine.test.js
// タスク行の読み方 (テスト仕様 15 の TL1・TL2)。analyze・review-sheet --diff を通した確かめは各モジュールのテストが持つ。
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { checkboxStateOf, isTaskLineCandidate, parseTaskLine } from './TaskLine.js';

describe('TaskLine (テスト仕様 15)', () => {
  it('[TST-111] 新しい `- T001` と旧い `- [ ]`・`- [x]` を同じに読む', () => {
    const expected = { taskId: 'T001', refs: ['FN-001'], description: '実装する', path: 'src/a.ts' };
    for (const line of ['- T001 [P] [FN-001] 実装する (src/a.ts)', '- [ ] T001 [P] [FN-001] 実装する (src/a.ts)', '- [x] T001 [FN-001] 実装する (src/a.ts)']) {
      assert.deepEqual(parseTaskLine(line), expected, line);
    }
  });

  it('[TST-112] 行形式に合わない候補 (`[` が続く・チェックボックス) は解析の失敗に数える', () => {
    assert.equal(parseTaskLine('- T001 [FN-001] path が無い'), undefined);
    assert.equal(isTaskLineCandidate('- T001 [FN-001] path が無い'), true);
    assert.equal(isTaskLineCandidate('- [ ] 行形式に合わない'), true);
  });

  it('[TST-113] `- T004 の後に T007` のような散文は候補にしない', () => {
    assert.equal(isTaskLineCandidate('- T004 の後に T007 を進める'), false);
  });

  it('チェックボックスは箇条書きの記号・インデント・引用を問わず読む', () => {
    assert.equal(checkboxStateOf('  * [X] 対象'), 'checked');
    assert.equal(checkboxStateOf('> - [ ] 例'), 'empty');
    assert.equal(checkboxStateOf('- T001 [FN-001] 実装する (src/a.ts)'), 'none');
  });
});

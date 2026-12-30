// node --test dist/core/MarkdownTable.test.js
// テスト仕様 03 (docs/ai/specs/shared/tests/03-person-form.md) §0 の定義「表」: 次の行が区切りの行である見出しの行から始まり、
// 空行・見出し・コードフェンスの始まり・HTML コメントの行の手前まで続く (コードフェンス・生成区間・HTML コメントの外)。
// 引用・箇条書き・番号つきの項・水平線・HTML の塊の始まりでも終わる。文章の行と縦棒を省いた行は表の行。引用の中の表は読まない。
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { classifyLines } from './LineClassifier.js';
import { findTables, splitTableRow } from './MarkdownTable.js';

const tablesOf = (lines: readonly string[], from = 0): ReturnType<typeof findTables> => findTables(lines, classifyLines(lines), from);

const TABLE = ['| ID | 決まり | 状態 |', '|---|---|---|', '| BF-101 | a | 決定 |', '| BF-102 | b | 仮 |'];

describe('表 (テスト仕様 03 §0)', () => {
  it('[定義: 表] 次の行が区切りの行である見出しの行から始まる。見出しと区切りの行頭の縦棒は無くてもよい。区切りの無い行・縦棒の無い `---` は表ではない', () => {
    const [table] = tablesOf(['# 題名', '', ...TABLE]);
    assert.equal(table?.headerLine, 3);
    assert.deepEqual(table?.headers, ['ID', '決まり', '状態']);
    assert.deepEqual(table?.rows, [
      { line: 5, cells: ['BF-101', 'a', '決定'] },
      { line: 6, cells: ['BF-102', 'b', '仮'] },
    ]);

    const [bare] = tablesOf(['ID | 決まり | 状態', '---|:--:|--:', 'BF-101 | a | 決定']);
    assert.deepEqual(bare?.headers, ['ID', '決まり', '状態']);
    assert.deepEqual(bare?.rows, [{ line: 3, cells: ['BF-101', 'a', '決定'] }]);

    assert.deepEqual(tablesOf(['| a | b |', '| c | d |']), [], '区切りの行が無い');
    assert.deepEqual(tablesOf(['結論', '---', '| c | d |']), [], '縦棒の無い --- は、水平線か見出しの下線');
    assert.equal(tablesOf(['| a |', '| - |']).length, 1, '見出しだけの表も表');
  });

  it('[定義: 表] 空行・見出し・コードフェンスの始まり・HTML コメントの行の手前まで続く。途中の行は、行頭が縦棒でなくても表の行', () => {
    // 行頭が縦棒でない行 (文章の行・縦棒を省いた行) も、途中なら表の行。その後ろの行も表の行
    const [table] = tablesOf([...TABLE, 'ここは文章の行', 'BF-103 | c | 決定', '| BF-130 | 隠した決まり | 確定 |']);
    assert.deepEqual(
      table?.rows.map((row) => [row.line, row.cells[0]]),
      [[3, 'BF-101'], [4, 'BF-102'], [5, 'ここは文章の行'], [6, 'BF-103'], [7, 'BF-130']],
    );
    // 表を終わらせるもの。終わった後の行は、表の行ではない
    for (const [name, terminator] of [['空行', ''], ['見出し', '## 次の節'], ['コードフェンスの始まり', '```text'], ['HTML コメント', '<!-- 注 -->']] as const) {
      const found = tablesOf([...TABLE, terminator, '| BF-130 | 隠した決まり | 確定 |']);
      assert.equal(found.length, 1, name);
      assert.equal(found[0]?.rows.length, 2, name);
    }
  });

  it('[定義: 表] コードフェンス・HTML コメント・生成区間・引用の中は表ではない。frontmatter (from より前) も見ない。セルは前後の空白を除いて切る', () => {
    const lines = [
      '---', '| a | b |', '|---|---|', '---',
      '```markdown', ...TABLE, '```',
      '<!--', ...TABLE, '-->',
      '<!-- AUTOGEN:dir-index:start — generated -->', ...TABLE, '<!-- AUTOGEN:dir-index:end -->',
      ...TABLE.map((line) => `> ${line}`),
      `> ${TABLE[0]}`, ...TABLE.slice(1), // 見出しの行だけが引用 (区切りの行からは引用でない)
      ...TABLE,
    ];
    const tables = tablesOf(lines, 4);
    assert.equal(tables.length, 1);
    assert.equal(tables[0]?.headerLine, 31);

    assert.deepEqual(splitTableRow('| BF-101 | 予約は成立させない |  決定 |'), ['BF-101', '予約は成立させない', '決定']);
    assert.deepEqual(splitTableRow('| a | | c |'), ['a', '', 'c']);
    assert.deepEqual(splitTableRow('| a \\| b | c |'), ['a \\| b', 'c']);
  });

  it('[TST-110] 箇条書き・番号つきの項・引用・水平線・HTML の行で表を終わらせ、後ろの縦棒の行は読まない', () => {
    const terminators: ReadonlyArray<readonly [string, string]> = [
      ['箇条書き -', '- 項目'],
      ['箇条書き +', '+ 項目'],
      ['箇条書き *', '* 項目'],
      ['番号つき .', '1. 項目'],
      ['番号つき )', '1) 項目'],
      ['引用', '> 引用'],
      ['水平線 -', '---'],
      ['水平線 _', '___'],
      ['水平線 *', '* * *'],
      ['HTML の開き', '<div>'],
      ['HTML の閉じ', '</div>'],
      ['HTML の処理命令', '<?xml version="1.0"?>'],
    ];
    for (const [name, terminator] of terminators) {
      const found = tablesOf([...TABLE, terminator, '| BF-130 | 隠した決まり | 確定 |']);
      assert.equal(found.length, 1, name);
      assert.deepEqual(found[0]?.rows.map((row) => row.cells[0]), ['BF-101', 'BF-102'], name);
    }
  });

  it('[TST-110] 文章・縦棒を省いた行・リストや HTML に見えるが表を終わらせない行は、表の行のまま', () => {
    const continuing = [
      '文章の行',
      'BF-103 | c | 決定',
      '-5 | 仮',
      '**太字** | 仮',
      '<b>x</b> | 仮',
      '<br>',
      '| --- |',
      '| BF-104 | d | 決定 |',
    ];
    const [table] = tablesOf([...TABLE, ...continuing]);
    assert.deepEqual(table?.rows.map((row) => row.line), [3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    assert.equal(table?.rows[9]?.cells[0], 'BF-104');
  });

  it('[TST-110] 空白 3 つの箇条書きは表を終わらせ、空白 4 つとタブは表の行のまま', () => {
    const ended = tablesOf([...TABLE, '   - 項目', '| BF-130 | 隠した決まり | 確定 |']);
    assert.equal(ended[0]?.rows.length, 2);

    for (const indent of ['    ', '\t']) {
      const found = tablesOf([...TABLE, `${indent}- 項目`, '| BF-130 | 隠した決まり | 確定 |']);
      assert.equal(found[0]?.rows.length, 4, JSON.stringify(indent));
    }
  });

  it('[TST-110] 終わらせる行の後ろに見出しと区切りがあれば、2 つ目の表として読む', () => {
    const lines = [
      ...TABLE,
      '- 項目',
      '| BF-130 | 隠した決まり | 確定 |',
      '',
      'ID | 決まり | 状態',
      '|---|---|---|',
      'BF-140 | e | 決定',
    ];
    const tables = tablesOf(lines);
    assert.equal(tables.length, 2);
    assert.deepEqual(tables[0]?.rows.map((row) => row.cells[0]), ['BF-101', 'BF-102']);
    assert.equal(tables[1]?.headerLine, 8);
    assert.deepEqual(tables[1]?.rows, [{ line: 10, cells: ['BF-140', 'e', '決定'] }]);
  });

  it('[TST-110] タブで字下げした # と > は見出しでも引用でもないので、表の見出しの行にできる', () => {
    for (const header of ['\t# ID | 状態', '\t> ID | 状態']) {
      const [table] = tablesOf([header, '|---|---|', 'BF-101 | a | 決定']);
      assert.ok(table, header);
      assert.deepEqual(table.rows, [{ line: 3, cells: ['BF-101', 'a', '決定'] }]);
    }
  });
});

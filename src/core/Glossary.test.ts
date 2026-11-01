// node --test dist/core/Glossary.test.js
// 用語集の用語の表の読み方 (テスト仕様 16 の GL2)。
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { GLOSSARY_COLUMNS, readGlossaryTable } from './Glossary.js';

const HEAD = '| 用語 | 英語識別子 | まとまり | 定義 | 混同しやすい語 |';

describe('Glossary: 用語の表', () => {
  it('題の「# 用語集」を飛ばし、「## 2. 用語」の下の表を読む。行番号は 1 始まり', () => {
    const lines = ['# 用語集', '', '## 1. 図', '', '## 2. 用語', '', HEAD, '|---|---|---|---|---|', '| 予約 | `Reservation` | booking | 枠を押さえたこと | 仮押さえ |'];
    assert.deepEqual(readGlossaryTable(lines, 0), {
      missingColumns: [],
      rows: [{ line: 9, term: '予約', identifier: '`Reservation`', context: 'booking', confusables: '仮押さえ' }],
    });
  });

  it('コードフェンスの中の表・見出しの外の表は読まず、列は全部欠けている。列が欠けた表は欠けた列名を返す', () => {
    const fenced = ['## 用語', '', '```markdown', HEAD, '|---|---|---|---|---|', '```', '', '## 関連', '', HEAD, '|---|---|---|---|---|'];
    assert.deepEqual(readGlossaryTable(fenced, 0), { missingColumns: [...GLOSSARY_COLUMNS], rows: [] });
    const old = ['## 用語', '', '| 用語 | 定義 |', '|---|---|', '| 予約 | 枠 |'];
    const table = readGlossaryTable(old, 0);
    assert.deepEqual(table.missingColumns, ['英語識別子', 'まとまり', '混同しやすい語']);
    assert.deepEqual(table.rows.map((row) => [row.term, row.identifier]), [['予約', '']]);
  });
});

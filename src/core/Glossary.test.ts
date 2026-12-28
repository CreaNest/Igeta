// node --test dist/core/Glossary.test.js
// 用語集の用語の表の読み方 (テスト仕様 16 の GL2)。
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { GLOSSARY_COLUMNS, readGlossaryTable } from './Glossary.js';

const HEAD = '| 用語 | 英語識別子 | まとまり | 定義 | 混同しやすい語 |';
const SEP = '|---|---|---|---|---|';
const termsOf = (lines: readonly string[]): string[] => readGlossaryTable(lines, 0).rows.map((row) => `${row.line}:${row.term}`);

describe('Glossary: 用語の表', () => {
  it('題の「# 用語集」は節にせず、「## 2. 用語」の下の表を読む。行番号は 1 始まり', () => {
    const lines = ['# 用語集', '', '## 1. 図', '', '## 2. 用語', '', HEAD, SEP, '| 予約 | `Reservation` | booking | 枠を押さえたこと | 仮押さえ |'];
    assert.deepEqual(readGlossaryTable(lines, 0), {
      columnProblems: [],
      rows: [{ line: 9, term: '予約', identifier: '`Reservation`', context: 'booking', confusables: '仮押さえ' }],
      hasIdentifierTable: true,
    });
  });

  it('「用語」の見出しが 2 つある (`## 2b. 用語 (請求)`) と、同じ節に表が 2 つある場合は、全部の表の行を合わせて読む', () => {
    const lines = ['## 2. 用語', '', HEAD, SEP, '| 予約 | — | — | 定義 | — |', '', HEAD, SEP, '| 枠 | — | — | 定義 | — |', '', '## 2b. 用語 (請求)', '', HEAD, SEP, '| 請求 | — | — | 定義 | — |'];
    assert.deepEqual(termsOf(lines), ['5:予約', '9:枠', '15:請求']);
  });

  it('`## 2. 用語` の下に `### 2.1` の小見出しを挟んだ表も同じ節として読み、次の同じ階層の見出しで節が終わる', () => {
    const lines = ['## 2. 用語', '', '### 2.1 予約', '', HEAD, SEP, '| 予約 | — | — | 定義 | — |', '', '## 3. 使い分け', '', HEAD, SEP, '| 外 | — | — | 定義 | — |'];
    assert.deepEqual(readGlossaryTable(lines, 0).columnProblems, []);
    assert.deepEqual(termsOf(lines), ['7:予約']);
  });

  it('全角の空白で字下げした `## 用語` は見出しでないので、その下の表を用語の表として読まない', () => {
    assert.deepEqual(termsOf(['　## 用語', '', HEAD, SEP, '| 予約 | — | — | 定義 | — |']), []);
    assert.deepEqual(termsOf(['   ## 用語', '', HEAD, SEP, '| 予約 | — | — | 定義 | — |']), ['5:予約']);
  });

  it('「用語」の節でも、最初の列が「用語」でない表 (使い分け・決めてほしいこと) は飛ばし、列の欠けとして数えない', () => {
    const lines = ['## 2. 用語', '', HEAD, SEP, '| 予約 | — | — | 定義 | — |', '', '| 場面 | 使う語 | 使わない語 |', '|---|---|---|', '| 受付 | 予約 | 仮押さえ |', '', '| 問い | 対象 ID |', '|---|---|', '| 何か | — |'];
    assert.deepEqual(readGlossaryTable(lines, 0).columnProblems, []);
    assert.deepEqual(termsOf(lines), ['5:予約']);
  });

  it('コードフェンスの中・節の外の表しか無ければ、列は全部欠けている。列が欠けた表は見出しの行と欠けた列名を返す', () => {
    const fenced = ['## 用語', '', '```markdown', HEAD, SEP, '```', '', '## 関連', '', HEAD, SEP];
    assert.deepEqual(readGlossaryTable(fenced, 0), { columnProblems: [{ line: 0, missingColumns: [...GLOSSARY_COLUMNS] }], rows: [], hasIdentifierTable: false });
    const broken = ['## 用語', '', HEAD, SEP, '| 予約 | — | — | 定義 | — |', '', '| 用語 | 英語識別子 | まとまり | 意味 |', '|---|---|---|---|', '| 枠 | — | — | 時間帯 |'];
    const table = readGlossaryTable(broken, 0);
    assert.deepEqual(table.columnProblems, [{ line: 7, missingColumns: ['定義', '混同しやすい語'] }]);
    assert.deepEqual(table.rows.map((row) => row.term), ['予約', '枠']);
    const old = ['## 用語', '', '| 用語 | 定義 |', '|---|---|', '| 予約 | 枠 |'];
    assert.deepEqual(readGlossaryTable(old, 0).hasIdentifierTable, false);
  });
});

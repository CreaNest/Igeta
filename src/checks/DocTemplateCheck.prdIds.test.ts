// node --test dist/checks/DocTemplateCheck.prdIds.test.js
// PRD (prd・prd-overview) の雛形が接頭辞 (CAP・CON など) と節を足しても、それより前の雛形で書いた PRD が落ちないこと
// (テスト仕様 06 の I4・TST-111)。雛形に id_prefixes があると、ID が 0 件の文書は「ID が 1 件もない」になるので、
// 新しい構成の prd・prd-overview は 0 件を許す。ID を書いたときの形 (3 桁) の検査は残す。
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { IGETA_ROOT } from '../core/Paths.js';
import { DocTemplateCheck } from './DocTemplateCheck.js';
import type { DocTemplateResult } from './DocTemplateCheck.js';

const workspaces: string[] = [];

after(() => {
  for (const dir of workspaces) rmSync(dir, { recursive: true, force: true });
});

function analyze(docs: Readonly<Record<string, string>>): DocTemplateResult {
  const root = mkdtempSync(join(tmpdir(), 'igeta-prd-ids-'));
  workspaces.push(root);
  for (const [relPath, content] of Object.entries(docs)) {
    const target = join(root, 'docs', relPath);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, content);
  }
  return new DocTemplateCheck({ requireKind: true, requireHumanReview: true }).analyze({ targetRoot: root, igetaRoot: IGETA_ROOT });
}

const frontmatter = (fields: readonly string[]): string[] => ['---', ...fields, 'status: draft', 'canonical: true', 'owners: [product, eng]', 'created: 2026-10-02', '---', ''];

const RELATED_TABLE = ['## 関連', '', '| 区分 | 文書 | 対応 ID |', '|---|---|---|'];

const QUESTIONS = ['| 問い | 対象 ID | 選択肢 | 決まらないと止まること |', '|---|---|---|---|', '| 公開の時期を決める | | 春 / 秋 | 公開の準備 |', ''];

/** 雛形が節を足す前の形の PRD00 (2 節。今の利用 repo の形で、開発範囲などの節を足している) */
const OLD_OVERVIEW = [
  ...frontmatter(['id: prd-overview', 'title: PRD00 — 製品全体', 'type: product', 'kind: prd-overview', 'arc42: 1', 'line_limit: 100', 'depends_on: []', 'relates_to: []']),
  '# PRD00 — 製品全体',
  '',
  '> **TL;DR**: 読書会の参加者が本と感想を 1 か所に残す。',
  '',
  '## 1. 全体の依存図',
  '',
  '```mermaid',
  'flowchart TB',
  '  PRD01["PRD01 本棚"]',
  '```',
  '',
  '## 2. 用語集とまとまりの地図への入口',
  '',
  '| 知りたいこと | 文書 |',
  '|---|---|',
  '| 本棚の困りごと | [本棚](./PRD01-bookshelf.md) |',
  '',
  '## 3. 開発範囲 (What)',
  '',
  '- 本の登録と一覧',
  '',
  '## 決めてほしいこと (任意)',
  '',
  ...QUESTIONS,
  ...RELATED_TABLE,
  '| 上流 (depends_on) | なし (製品の最上流) | — |',
  '| 下流 | (生成索引が出す) | — |',
  '',
].join('\n');

/** 雛形が節を足す前の形の PRDnn (3 節)。見出しに番号を振り、「決めてほしいこと」は「(任意)」を付けない */
const OLD_PRD = [
  ...frontmatter(['id: prd-bookshelf', 'title: 本棚 — PRD', 'type: product', 'kind: prd', 'arc42: 1', 'context: bookshelf', 'line_limit: 100', 'depends_on: [prd-overview]', 'relates_to: []']),
  '# 本棚 — PRD',
  '',
  '> **TL;DR**: 参加者が持っている本と感想を 1 か所に残す。',
  '',
  '## 1. 範囲の図',
  '',
  '```mermaid',
  'flowchart TB',
  '  member["参加者"] --> need1["感想が散る"]',
  '```',
  '',
  '## 2. 誰のどの困りごと',
  '',
  '| 誰が | 困っていること | 解けたと分かること |',
  '|---|---|---|',
  '| 参加者 | 感想が散る | 本を選ぶとメモが出る |',
  '',
  '## 3. 新しい語の候補',
  '',
  '| 新しい語 | 英語識別子の案 | 何を指すか (1 文) | 用語集の近い語 |',
  '|---|---|---|---|',
  '| 課題本 | `AssignedBook` | 次の会で話す本 | 本 |',
  '',
  '## 決めてほしいこと',
  '',
  ...QUESTIONS,
  ...RELATED_TABLE,
  '| 上流 (depends_on) | [PRD00 製品全体](./PRD00-overview.md) | — |',
  '| 下流 | (生成索引が出す) | — |',
  '',
].join('\n');

/** 受入条件が 2 列の、今の形の Feature */
const OLD_FEATURE = [
  ...frontmatter(['id: prd01-e01-f01', 'title: 本を登録する — Feature', 'type: product', 'kind: feature', 'arc42: 1', 'context: bookshelf', 'line_limit: 100', 'depends_on: [prd01-e01]', 'relates_to: []']),
  '# 本を登録する — Feature',
  '',
  '> **TL;DR**: 参加者が本を本棚に載せられる。',
  '',
  '## 1. 誰のどの困りごと',
  '',
  '参加者が、持っている本を思い出せない。',
  '',
  '## 2. 受入条件',
  '',
  '| ID | 受入条件 (人の言葉) |',
  '|---|---|',
  '| S1 | 題名を入れて保存すると、本棚に本が出る |',
  '',
  '## 3. 確認事項',
  '',
  '| ID | 問い | 選択肢 | 決まらないと止まること |',
  '|---|---|---|---|',
  '| Q-01 | 題名の上限を決める | 100 字 / 200 字 | 入力欄 |',
  '',
  ...RELATED_TABLE,
  '| 上流 (depends_on) | 同じフォルダの Epic の文書 | — |',
  '| 下流 | (生成索引が出す) | — |',
  '',
].join('\n');

/** 今の形の Epic (補足資料の節が無い) */
const OLD_EPIC = [
  ...frontmatter(['id: prd01-e01', 'title: 本を記録する — Epic', 'type: product', 'kind: epic', 'arc42: 1', 'context: bookshelf', 'line_limit: 100', 'depends_on: [prd-bookshelf]', 'relates_to: []']),
  '# 本を記録する — Epic',
  '',
  '> **TL;DR**: 本を本棚に載せられるようになる。',
  '',
  '## 1. 作る順',
  '',
  '```mermaid',
  'flowchart TB',
  '  PRD01_E01_F01["本を登録する"]',
  '```',
  '',
  '## 2. 受け入れ',
  '',
  '| Feature の番号 | 触る版 (commit か tag) | 日付 |',
  '|---|---|---|',
  '| | | |',
  '',
  ...RELATED_TABLE,
  '| 上流 (depends_on) | [PRD](../../../prd/PRD01-bookshelf.md) | — |',
  '| 下流 | (生成索引が出す) | — |',
  '',
].join('\n');

const OLD_TREE: Readonly<Record<string, string>> = {
  'person/prd/PRD00-overview.md': OLD_OVERVIEW,
  'person/prd/PRD01-bookshelf.md': OLD_PRD,
  'person/epics/PRD01-bookshelf/PRD01-E01_本を記録する/PRD01-E01.md': OLD_EPIC,
  'person/epics/PRD01-bookshelf/PRD01-E01_本を記録する/PRD01-E01-F01_本を登録する.md': OLD_FEATURE,
};

const messages = (result: DocTemplateResult): readonly string[] => result.violations.map((violation) => `${violation.file ?? ''}: ${violation.message}`);

describe('DocTemplateCheck: PRD の ID が 0 件でも落とさない (テスト仕様 06 の I4)', () => {
  it('[TST-111] 新しい構成の prd・prd-overview に雛形の接頭辞の ID が 1 件も無くても、「ID が 1 件もない」が出ない', () => {
    const found = messages(analyze(OLD_TREE)).filter((message) => message.includes('ID が 1 件もない'));
    assert.deepEqual(found, []);
  });

  it('[TST-111] 雛形が節を足す前の形の PRD00・PRDnn・Epic・Feature は、--require-human-review でも違反 0 件', () => {
    assert.deepEqual(messages(analyze(OLD_TREE)), []);
  });

  it('PRD に ID を書いたら、形の検査 (3 桁) はいままでどおり当たる', () => {
    const tree = { ...OLD_TREE, 'person/prd/PRD01-bookshelf.md': OLD_PRD.replace('| 参加者 | 感想が散る |', '| CAP-01 | 感想が散る |') };
    assert.ok(messages(analyze(tree)).some((message) => message.includes('ID 形式が不正: CAP-01')));
  });
});

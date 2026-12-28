// node --test dist/checks/UndecidedHeading.test.js
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { isUndecidedHeading } from './UndecidedHeading.js';

const HEADING_CASES: ReadonlyArray<readonly [heading: string, expected: boolean]> = [
  ['未決事項', true],
  ['3. 未決 (OPEN)', true],
  ['2. 未決 (OPEN)', true],
  ['仮・未決の一覧', true],
  ['3. 仮・未決の一覧 (自動生成)', true],
  ['3. 未決', true],
  ['2. 機能ブリーフと未決の関門', true],
  ['未確定の論点', true],
  ['由来と未確定事項', true],
  ['要確認', true],
  ['宿題', true],
  ['TBD', true],
  ['4. TBD 一覧', true],
  ['TODO リスト', true],
  ['todos', true],
  ['保留', true],
  ['未決済の注文の扱い', false],
  ['保留 (on_hold)', false],
  ['未決済', false],
  ['未決済一覧', false],
  ['保留 (`on_hold`)', false],
  ['保留（on_hold）', false],
  ['保留: on_hold', false],
  ['保留の解除', false],
  ['注文を保留する', false],
  ['保留の件数', false],
  ['3.2 保留 (on_hold)', false],
  ['Mastodon との連携', false],
  ['Todoist の設定', false],
  ['保留事項', true],
  ['保留の論点', true],
  ['設計の保留事項', true],
  ['保留にした点', true],
  ['保留 (決めてほしいこと)', true],
  ['保留: 支払い方法', true],
  ['(a) 保留', true],
  ['**保留**', true],
  ['保留 ##', true],
  ['未決済と未決の扱い', true],
  ['tbd', true],
  ['保留 (TBD)', true],
];

describe('isUndecidedHeading', () => {
  for (const [heading, expected] of HEADING_CASES) {
    it(`${heading} → ${expected ? '未決の節' : '未決の節ではない'}`, () => {
      assert.equal(isUndecidedHeading(heading), expected);
    });
  }
});

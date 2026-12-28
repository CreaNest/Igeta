/** @igeta/eslint-config の自己テスト。わざと違反した fixture が、規則 1 つにつき 1 行で落ちることを確かめる。 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { ESLint } from 'eslint';
import { base, tests } from '../index.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const VIOLATIONS = path.join(ROOT, 'fixtures', 'violations');

async function lint({ file, configs, lintAs }) {
  const eslint = new ESLint({ cwd: ROOT, overrideConfigFile: true, overrideConfig: configs });
  const source = readFileSync(path.join(VIOLATIONS, file), 'utf8');
  const [result] = await eslint.lintText(source, { filePath: path.join(VIOLATIONS, lintAs ?? file) });
  return result?.messages.map((message) => message.ruleId) ?? [];
}

// [求める事, 落ちるはずの規則, fixture, 別名で掛ける path (任意)]
const VIOLATION_ROWS = [
  ['1 ファイルは 150 行まで', 'max-lines', 'max-lines.ts'],
  ['1 関数は 40 行まで', 'max-lines-per-function', 'max-lines-per-function.ts'],
  ['入れ子は 3 段まで', 'max-depth', 'max-depth.ts'],
  ['引数は 3 つまで', 'max-params', 'max-params.ts'],
  ['引数を書き換えない', 'no-param-reassign', 'no-param-reassign.ts'],
  ['return の後の else は畳む', 'no-else-return', 'no-else-return.ts'],
  ['条件は肯定形で書く', 'no-negated-condition', 'no-negated-condition.ts'],
  ['再代入しない変数は const にする', 'prefer-const', 'prefer-const.ts'],
  ['var は使わない', 'no-var', 'no-var.ts'],
  ['TODO・FIXME を残さない', 'no-warning-comments', 'no-warning-comments.ts'],
  ['略語は広げる', 'unicorn/prevent-abbreviations', 'prevent-abbreviations.ts'],
  ['真偽値は is / has / can / should で始める', 'no-restricted-syntax', 'boolean-name-literal.ts'],
  ['真偽値は is / has / can / should で始める', 'no-restricted-syntax', 'boolean-name-annotation.ts'],
  ['真偽値は is / has / can / should で始める', 'no-restricted-syntax', 'boolean-name-property.ts'],
  ['引数の名前は 3 文字以上にする', 'id-length', 'id-length-parameter.ts'],
  ['三項演算子は入れ子にしない', 'no-nested-ternary', 'no-nested-ternary.ts'],
  ['1 行は 120 桁まで', 'max-len', 'max-len.ts'],
  ['名前は 3 文字以上にする', 'id-length', 'id-length.ts'],
  ['型は PascalCase にする', '@typescript-eslint/naming-convention', 'naming-convention-type.ts'],
  ['関数は camelCase にする', '@typescript-eslint/naming-convention', 'naming-convention-function.ts'],
  ['変数は camelCase か UPPER_CASE にする', '@typescript-eslint/naming-convention', 'naming-convention-variable.ts'],
  ['TS の import に拡張子を付けない', 'import/extensions', 'import-extensions.ts'],
  ['相対 import は ../ 1 段まで', 'no-restricted-imports', 'no-restricted-imports.ts'],
  ['公開関数に JSDoc を付ける', 'jsdoc/require-jsdoc', 'require-jsdoc-function.ts'],
  ['公開型に JSDoc を付ける', 'jsdoc/require-jsdoc', 'require-jsdoc-type.ts'],
  ['公開クラスに JSDoc を付ける', 'jsdoc/require-jsdoc', 'require-jsdoc-class.ts'],
  ['公開アロー関数に JSDoc を付ける', 'jsdoc/require-jsdoc', 'require-jsdoc-arrow.ts'],
  ['数値に名前を付ける', '@typescript-eslint/no-magic-numbers', 'no-magic-numbers.ts'],
  ['boolean の引数を作らない', 'no-restricted-syntax', 'no-restricted-syntax-annotation.ts'],
  ['boolean の引数を作らない', 'no-restricted-syntax', 'no-restricted-syntax-default.ts'],
  ['any を使わない', '@typescript-eslint/no-explicit-any', 'no-explicit-any.ts'],
  ['型アサーションを使わない', '@typescript-eslint/consistent-type-assertions', 'consistent-type-assertions.ts'],
  ['default export を使わない', 'import/no-default-export', 'no-default-export.ts'],
  ['ファイル名は kebab-case にする', 'unicorn/filename-case', 'filename-case.ts', 'itemRepository.ts'],
  ['型だけの import は import type にする', '@typescript-eslint/consistent-type-imports', 'consistent-type-imports.ts'],
  ['then ではなく async / await を使う', 'promise/prefer-await-to-then', 'prefer-await-to-then.ts'],
  ['1 テストの expect は 3 つまで', 'vitest/max-expects', 'max-expects.spec.ts'],
  ['describe の入れ子は 2 段まで', 'vitest/max-nested-describe', 'max-nested-describe.spec.ts'],
  ['条件でテストを分けない', 'vitest/no-conditional-tests', 'no-conditional-tests.spec.ts'],
  ['テストを止めたままにしない', 'vitest/no-disabled-tests', 'no-disabled-tests.spec.ts'],
  ['各テストに expect を書く', 'vitest/expect-expect', 'expect-expect.spec.ts'],
];

describe('違反した fixture は規則で落ちる', () => {
  for (const [requirement, ruleId, file, lintAs] of VIOLATION_ROWS) {
    it(`${requirement} ${ruleId} (${file})`, async () => {
      const ruleIds = await lint({ file, lintAs, configs: [...base, ...tests] });

      assert.ok(ruleIds.includes(ruleId), `${ruleId} が出ない: ${ruleIds.join(', ')}`);
    });
  }
});

describe('tests は base の 2 規則だけを緩める', () => {
  const RELAXED = ['max-lines-per-function', '@typescript-eslint/no-magic-numbers'];

  it('base だけで掛けると、テストの fixture は 2 規則とも落ちる', async () => {
    const ruleIds = await lint({ file: 'relaxed-in-tests.spec.ts', configs: base });

    assert.deepEqual(RELAXED.filter((ruleId) => !ruleIds.includes(ruleId)), []);
  });

  it('tests を足すと、同じ fixture で 2 規則とも落ちない', async () => {
    const ruleIds = await lint({ file: 'relaxed-in-tests.spec.ts', configs: [...base, ...tests] });

    assert.deepEqual(RELAXED.filter((ruleId) => ruleIds.includes(ruleId)), []);
  });
});

describe('規約に沿った書き方は落ちない', () => {
  it('`as const` は許される', async () => {
    const eslint = new ESLint({ cwd: ROOT, overrideConfigFile: true, overrideConfig: base });
    const [result] = await eslint.lintText('/** 種類。 */\nexport const KINDS = [\'base\'] as const;\n', {
      filePath: path.join(VIOLATIONS, 'as-const.ts'),
    });

    assert.deepEqual(result?.messages, []);
  });

  it('.tsx の部品は PascalCase のファイル名でよい', async () => {
    const eslint = new ESLint({ cwd: ROOT, overrideConfigFile: true, overrideConfig: base });
    const [result] = await eslint.lintText('export {};\n', { filePath: path.join(VIOLATIONS, 'ItemCard.tsx') });

    assert.deepEqual(result?.messages, []);
  });

  it('許可リストの id・db・ok・err・props・args・env は略語として扱わない', async () => {
    const eslint = new ESLint({ cwd: ROOT, overrideConfigFile: true, overrideConfig: base });
    const source = '/** 見本。 */\nexport const props = [1];\n/** 見本。 */\nexport const args = [1];\n/** 見本。 */\nexport const env = [1];\n';
    const [result] = await eslint.lintText(source, { filePath: path.join(VIOLATIONS, 'allowed-names.ts') });

    assert.deepEqual(result?.messages, []);
  });

  it('object の key は 2 文字以下でもよい (外部の語彙)', async () => {
    const eslint = new ESLint({ cwd: ROOT, overrideConfigFile: true, overrideConfig: base });
    const source = 'export const migration = { up: "create", down: "drop" };\n';
    const [result] = await eslint.lintText(source, { filePath: path.join(VIOLATIONS, 'keys.ts') });

    assert.deepEqual(result?.messages, []);
  });

  it('.css・.json の import は拡張子つきでよい', async () => {
    const eslint = new ESLint({ cwd: ROOT, overrideConfigFile: true, overrideConfig: base });
    const [result] = await eslint.lintText(readFileSync(path.join(VIOLATIONS, 'allowed-assets.ts'), 'utf8'), {
      filePath: path.join(VIOLATIONS, 'allowed-assets.ts'),
    });

    assert.deepEqual(result?.messages.filter((message) => message.ruleId === 'import/extensions'), []);
  });

  it('定数は IS_PROD の形でよい', async () => {
    const eslint = new ESLint({ cwd: ROOT, overrideConfigFile: true, overrideConfig: base });
    const [result] = await eslint.lintText('export const IS_PROD = true;\n', { filePath: path.join(VIOLATIONS, 'const.ts') });

    assert.deepEqual(result?.messages, []);
  });

  it('is で始まる真偽値の名前は許される', async () => {
    const eslint = new ESLint({ cwd: ROOT, overrideConfigFile: true, overrideConfig: base });
    const [result] = await eslint.lintText('export const isOpen = true;\n', { filePath: path.join(VIOLATIONS, 'named.ts') });

    assert.deepEqual(result?.messages, []);
  });

  it('見本の本番コードとテストは違反 0 件', async () => {
    const eslint = new ESLint({ cwd: ROOT, overrideConfigFile: true, overrideConfig: [...base, ...tests] });
    const results = await eslint.lintFiles([path.join(ROOT, 'fixtures', 'clean')]);

    assert.deepEqual(results.flatMap((result) => result.messages), []);
  });
});

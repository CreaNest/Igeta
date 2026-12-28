/**
 * Igeta のコーディング規約のうち、機械で落とせる規則だけを載せた flat config。
 * 使い方: `export default [...base, ...tests]`。各規則の横に、何を求める規則かを書く。
 */
import vitest from '@vitest/eslint-plugin';
import importPlugin from 'eslint-plugin-import';
import jsdoc from 'eslint-plugin-jsdoc';
import promise from 'eslint-plugin-promise';
import unicorn from 'eslint-plugin-unicorn';
import tseslint from 'typescript-eslint';

const SOURCE_FILES = ['**/*.ts', '**/*.tsx'];
const TEST_FILES = ['**/*.spec.ts', '**/*.test.ts', '**/*.spec.tsx', '**/*.test.tsx', '**/test/**/*.ts'];

const FUNCTION_NODES =
  ':matches(FunctionDeclaration, FunctionExpression, ArrowFunctionExpression, TSDeclareFunction, TSEmptyBodyFunctionExpression, TSMethodSignature, TSFunctionType, TSConstructorType)';
const BOOLEAN_PARAMETER_MESSAGE = 'boolean の引数を作らない。union かオブジェクト引数にする';

const booleanParameterSelectors = [
  `${FUNCTION_NODES} > Identifier.params > TSTypeAnnotation > TSBooleanKeyword`,
  `${FUNCTION_NODES} > AssignmentPattern.params > Identifier.left > TSTypeAnnotation > TSBooleanKeyword`,
  `${FUNCTION_NODES} > AssignmentPattern.params > Literal.right[raw=/^(true|false)$/]`,
  `${FUNCTION_NODES} > TSParameterProperty.params > Identifier.parameter > TSTypeAnnotation > TSBooleanKeyword`,
  `${FUNCTION_NODES} > ObjectPattern.params > TSTypeAnnotation > TSBooleanKeyword`,
];

// camelCase は isOpen、定数は IS_PROD の形
const NOT_BOOLEAN_PREFIXED = ':not([name=/^((is|has|can|should)[A-Z]|(IS|HAS|CAN|SHOULD)_)/])';
const BOOLEAN_NAME_MESSAGE = '真偽値の名前は is / has / can / should で始める';

// 型情報なしで見られる範囲: 真偽値のリテラルで初期化した変数と、boolean と書いた変数・引数・プロパティ
const booleanNameSelectors = [
  `VariableDeclarator[init.raw=/^(true|false)$/] > Identifier.id${NOT_BOOLEAN_PREFIXED}`,
  `Identifier[typeAnnotation.typeAnnotation.type="TSBooleanKeyword"]${NOT_BOOLEAN_PREFIXED}`,
  `:matches(TSPropertySignature, PropertyDefinition)[typeAnnotation.typeAnnotation.type="TSBooleanKeyword"] > Identifier.key${NOT_BOOLEAN_PREFIXED}`,
];

const ABBREVIATION_ALLOW_LIST = { id: true, db: true, ok: true, err: true, props: true, args: true, env: true };

const restrictedImportPatterns = [
  { group: ['../../*'], message: '相対 import は ../ 1 段まで。深い path は index か alias から取る' },
];

/** 本番コード用。 */
export const base = [
  {
    name: '@igeta/eslint-config/base',
    files: SOURCE_FILES,
    languageOptions: { parser: tseslint.parser },
    plugins: {
      '@typescript-eslint': tseslint.plugin,
      import: importPlugin,
      jsdoc,
      promise,
      unicorn,
    },
    rules: {
      'max-lines': ['error', { max: 150 }], // 1 ファイルは 150 行まで。超えるなら責務ごとに分ける
      'max-lines-per-function': ['error', { max: 40 }], // 1 関数は 40 行まで。超えるなら処理を分ける
      'max-depth': ['error', 3], // 入れ子は 3 段まで。深くなる分岐は関数に分ける
      'max-params': ['error', 3], // 引数は 3 つまで。4 つ目からはオブジェクト引数にする
      'no-nested-ternary': 'error', // 三項演算子は入れ子にしない。条件が重なったら if か関数に分ける
      'max-len': ['error', { code: 120 }], // 1 行は 120 桁まで。長い式は意味のある名前に分ける
      // ok は Result の慣用名として許す
      // object の key (Kysely の up / down など外部の語彙) は対象外にする
      'id-length': ['error', { min: 3, exceptions: ['i', 'id', 'db', 'ok'], properties: 'never' }],
      '@typescript-eslint/naming-convention': [
        // 型は PascalCase、関数と変数は camelCase。定数は UPPER_CASE も許す
        'error',
        { selector: 'typeLike', format: ['PascalCase'] },
        { selector: 'function', format: ['camelCase'] },
        { selector: 'variable', format: ['camelCase', 'UPPER_CASE'] },
      ],
      // .css・.json などは拡張子が要るので通す
      'import/extensions': ['error', 'never', { css: 'always', scss: 'always', json: 'always', svg: 'always' }], // TS の import には拡張子を付けない
      'no-restricted-imports': ['error', { patterns: restrictedImportPatterns }], // 相対 import は ../ 1 段まで。深い path は index か alias から取る
      'jsdoc/require-jsdoc': [
        // 公開する関数・クラス・型には、役割が分かる JSDoc を付ける
        'error',
        {
          publicOnly: true,
          require: { FunctionDeclaration: true, ClassDeclaration: true, ArrowFunctionExpression: true },
          contexts: ['TSInterfaceDeclaration', 'TSTypeAliasDeclaration'],
        },
      ],
      'no-magic-numbers': 'off',
      '@typescript-eslint/no-magic-numbers': [
        // 0・1・-1 以外の数値は名前を付けて使う
        'error',
        { ignore: [0, 1, -1], ignoreEnums: true, ignoreNumericLiteralTypes: true, ignoreReadonlyClassProperties: true },
      ],
      'no-restricted-syntax': [
        // boolean の引数は union かオブジェクト引数に置き換える
        'error',
        ...booleanParameterSelectors.map((selector) => ({ selector, message: BOOLEAN_PARAMETER_MESSAGE })),
        ...booleanNameSelectors.map((selector) => ({ selector, message: BOOLEAN_NAME_MESSAGE })),
      ],
      'no-param-reassign': ['error', { props: true }], // 引数とそのプロパティを書き換えない
      'no-else-return': 'error', // return で抜ける後の else は畳む (先頭の else だけ。残りは人)
      'no-negated-condition': 'error', // else のある分岐は肯定の条件で書く
      'prefer-const': 'error', // 再代入しない変数は const で宣言する
      'no-var': 'error', // var は使わず、let か const で宣言する
      'no-warning-comments': ['error', { terms: ['todo', 'fixme'], location: 'anywhere' }], // TODO・FIXME を残さない。やることは issue か task に移す
      'unicorn/prevent-abbreviations': ['error', { allowList: ABBREVIATION_ALLOW_LIST }], // 略語は広げた名前にする。許可リストの語だけ略せる
      '@typescript-eslint/no-explicit-any': 'error', // any を書かない。不明な型は unknown か型引数で受ける
      '@typescript-eslint/consistent-type-assertions': ['error', { assertionStyle: 'never' }], // 型アサーション (`as`) を書かない。as const は常に許される
      'import/no-default-export': 'error', // default export は使わず、名前つき export にする
      'unicorn/filename-case': ['error', { case: 'kebabCase' }], // ファイル名は kebab-case にする
      '@typescript-eslint/consistent-type-imports': 'error', // 型だけの import は import type にする
      'promise/prefer-await-to-then': 'error', // then でつながず async / await で書く
    },
  },
  {
    name: '@igeta/eslint-config/base-react-components',
    files: ['**/*.tsx'],
    // React の部品だけ PascalCase のファイル名も許す
    rules: { 'unicorn/filename-case': ['error', { cases: { kebabCase: true, pascalCase: true } }] },
  },
];

/** テスト用。base の後ろに足す。 */
export const tests = [
  {
    name: '@igeta/eslint-config/tests',
    files: TEST_FILES,
    plugins: { vitest },
    rules: {
      '@typescript-eslint/no-magic-numbers': 'off', // テストでは緩める (期待値の数字を書く)
      'max-lines-per-function': 'off', // テストでは緩める (describe が 1 関数になる)
      'vitest/max-expects': ['error', { max: 3 }], // 1 テストの expect は 3 つまで。確認は小さいテストに分ける
      'vitest/max-nested-describe': ['error', { max: 2 }], // describe の入れ子は 2 段まで。深い分類はテストファイルに分ける
      'vitest/no-conditional-tests': 'error', // 条件でテストを分けない。前提は fixture で作る
      'vitest/no-disabled-tests': 'error', // skip や xit でテストを止めたままにしない
      'vitest/expect-expect': 'error', // 各テストには少なくとも 1 つ expect を書く
    },
  },
];

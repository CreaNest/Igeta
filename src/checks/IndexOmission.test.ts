// node --test dist/checks/IndexOmission.test.js
// 警告の文言が修正の手掛かりなので、原因ごとの文を固定する (テスト仕様 04 の G12)。
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { omissionReason } from './IndexOmission.js';

describe('IndexOmission', () => {
  it('[TST-114] 原因ごとの文言を返し、重なる原因は `・` でつなぐ', () => {
    const cases: ReadonlyArray<readonly [name: string, text: string, expected: string]> = [
      [
        '始まりの --- の後ろに空白',
        '--- \nid: x\ntitle: x\n---\n\n# x\n',
        '始まりの `---` の前後に空白がある',
      ],
      [
        '終わりの --- の後ろに空白',
        '---\nid: x\ntitle: x\n--- \n\n# x\n',
        '終わりの `---` の前後に空白がある',
      ],
      [
        '終わりの --- で file が終わる',
        '---\nid: x\ntitle: x\n---',
        '終わりの `---` の後ろに改行が無い',
      ],
      [
        'id の行が無い',
        '---\ntitle: x\n---\n\n# x\n',
        'id が無い',
      ],
      [
        'id の書き方が違う',
        '---\nID: x\ntitle: x\n---\n\n# x\n',
        'id の書き方が違う (`ID: x`。`id: <値>` と書く)',
      ],
      [
        'id が空',
        '---\nid:\ntitle: x\n---\n\n# x\n',
        'id が空',
      ],
      [
        'id が inline の配列',
        '---\nid: [x]\ntitle: x\n---\n\n# x\n',
        'id が 1 つの文字列でない',
      ],
      [
        'id が block の配列',
        '---\nid:\n  - x\ntitle: x\n---\n\n# x\n',
        'id が 1 つの文字列でない',
      ],
      [
        '始まりと終わりの両方に空白',
        '--- \nid: x\ntitle: x\n--- \n\n# x\n',
        '始まりの `---` の前後に空白がある・終わりの `---` の前後に空白がある',
      ],
    ];
    for (const [name, text, expected] of cases) assert.equal(omissionReason(text), expected, name);
  });

  it('[TST-114] 緩い読み方で frontmatter を読めない形は null', () => {
    const cases: ReadonlyArray<readonly [name: string, text: string]> = [
      ['frontmatter が無い', '# x\n\n本文\n'],
      ['先頭に空行', '\n---\nid: x\n---\n\n# x\n'],
      ['終わりの --- が無い', '---\nid: x\n\n# x\n'],
    ];
    for (const [name, text] of cases) assert.equal(omissionReason(text), null, name);
  });
});

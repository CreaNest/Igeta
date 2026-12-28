// node --test dist/core/DocReferences.test.js
// frontmatter の参照の項目だけを拾うことを、行番号まで直接確かめる (テスト仕様 04 の G2)。
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { REFERENCE_KEYS, scanFrontmatterReferences } from './DocReferences.js';

function scan(frontmatter: readonly string[]) {
  const lines = ['---', ...frontmatter, '---', '', '# 本文'];
  return scanFrontmatterReferences(lines, frontmatter.length + 2);
}

describe('scanFrontmatterReferences', () => {
  for (const key of REFERENCE_KEYS) {
    it(`[TST-115] ${key}: インラインの配列を key・id・line まで返す`, () => {
      assert.deepEqual(scan([`${key}: [a, "b", 'c']`]), [
        { key, id: 'a', line: 2 },
        { key, id: 'b', line: 2 },
        { key, id: 'c', line: 2 },
      ]);
    });

    it(`[TST-115] ${key}: ブロックの配列を key・id・line まで返す`, () => {
      assert.deepEqual(scan([`${key}:`, '  - a', '  - "b"']), [
        { key, id: 'a', line: 3 },
        { key, id: 'b', line: 4 },
      ]);
    });

    it(`[TST-115] ${key}: 1 つの値を key・id・line まで返す`, () => {
      assert.deepEqual(scan([`${key}: a`]), [{ key, id: 'a', line: 2 }]);
    });
  }

  it('[TST-115] tags の配列と、値のある tags に続く行は参照にしない', () => {
    for (const head of ['tags:', 'tags: []', 'tags: [a]']) {
      assert.deepEqual(scan([head, '  - x']), [], head);
    }
  });

  it('[TST-115] 参照の項目の間に tags があっても、depends_on と relates_to の分だけを返す', () => {
    assert.deepEqual(scan(['depends_on:', '  - dep-a', 'tags:', '  - tag-x', 'relates_to:', '  - rel-a']), [
      { key: 'depends_on', id: 'dep-a', line: 3 },
      { key: 'relates_to', id: 'rel-a', line: 7 },
    ]);
  });
});

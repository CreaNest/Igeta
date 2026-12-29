// node --test dist/core/LineClassifier.fence.test.js
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { computeFingerprint } from './Fingerprint.js';
import { classifyLines, codeFencesOf } from './LineClassifier.js';

const flags = (lines: readonly string[]): string =>
  classifyLines(lines).map((kind) => (kind === 'code-fence' ? 'F' : '.')).join('');

const fenceShapes = (lines: readonly string[]): readonly object[] =>
  codeFencesOf(lines).map((fence) => ({
    start: fence.start,
    endExclusive: fence.endExclusive,
    info: fence.info,
    closed: fence.closed,
    body: [...fence.body],
  }));

describe('classifyLines: コードフェンスの境界', () => {
  it('[TST-130] tab・info・four・list の境界を CommonMark のとおりに読む', () => {
    assert.equal(flags(['\t```', '本文', '\t```', '本文']), '....');
    assert.equal(flags([' ``` a`b', '本文', ' ``` ', '本文', ' ``` ']), '..FFF');
    assert.equal(flags(['````', '```', '本文', '```', '````', '本文']), 'FFFFF.');
    assert.equal(flags(['1. x', '', '    ```', '    ## a', '    ```', '', '## b']), '..FFF..');
  });

  it('[TST-130] 閉じる記号は開きと同じ種類で、開きと同じ数以上で、後ろに空白しか無い', () => {
    assert.equal(flags(['~~~', '```', 'a', '~~~', 'x']), 'FFFF.');
    assert.equal(flags(['````', 'a', '`````', 'x']), 'FFF.');
    assert.equal(flags(['````', 'a', '```', 'x']), 'FFFF');
    assert.equal(flags(['```', 'a', '``` info', 'x']), 'FFFF');
  });

  it('[TST-130] 半角の空白 3 個はフェンス、4 個と全角の空白はフェンスでない', () => {
    assert.equal(flags(['   ```', 'a', '   ```', 'x']), 'FFF.');
    assert.equal(flags(['', '    ```', 'a']), '...');
    assert.equal(flags(['　```', 'a', '　```']), '...');
  });

  it('[TST-130] 閉じないフェンスは文書かリストの項目の終わりまで', () => {
    assert.equal(flags(['```', 'a']), 'FF');
    assert.equal(flags(['1. x', '', '    ```', '    a', '## b']), '..FF.');
  });

  it('[TST-130] リストの項目の中と、入れ子のリストの中のフェンスを読む', () => {
    assert.equal(flags(['- ```', '  a', '  ```', 'x']), 'FFF.');
    assert.equal(flags(['- x', '  - ```', '    a', '    ```', 'x']), '.FFF.');
  });

  it('[TST-130] 行の末尾の CR は読み捨て、空の配列は空の配列', () => {
    assert.equal(flags(['```\r', 'a\r', '```\r', 'x\r']), 'FFF.');
    assert.equal(flags(['a\rb', '```', 'c', '```', 'x']), '.FFF.');
    assert.deepEqual(classifyLines([]), []);
  });

  it('[TST-130] 引用の中のフェンスは本文、HTML コメントの中のフェンスはコードフェンス', () => {
    assert.deepEqual(classifyLines(['> ```', '> a', '> ```']), ['body', 'body', 'body']);
    assert.deepEqual(classifyLines(['<!--', ' ``` ', 'a', ' ``` ', '-->']), [
      'html-comment',
      'code-fence',
      'code-fence',
      'code-fence',
      'html-comment',
    ]);
  });
});

describe('codeFencesOf', () => {
  it('[TST-133] 閉じた・閉じない・空の中身・開きの行だけのフェンスを返す', () => {
    assert.deepEqual(fenceShapes(['```ts', 'a', 'b', '```', 'x']), [
      { start: 0, endExclusive: 4, info: 'ts', closed: true, body: ['a', 'b'] },
    ]);
    assert.deepEqual(fenceShapes(['```', 'a']), [
      { start: 0, endExclusive: 2, info: '', closed: false, body: ['a'] },
    ]);
    assert.deepEqual(fenceShapes(['```', '```', 'x']), [
      { start: 0, endExclusive: 2, info: '', closed: true, body: [] },
    ]);
    assert.deepEqual(fenceShapes(['```', '', '']), [
      { start: 0, endExclusive: 2, info: '', closed: false, body: [''] },
    ]);
    assert.deepEqual(fenceShapes(['```']), [
      { start: 0, endExclusive: 1, info: '', closed: false, body: [] },
    ]);
  });

  it('[TST-133] 中身の最後の空行を残し、字下げ 4 つの閉じに見える行では閉じない', () => {
    assert.deepEqual(fenceShapes(['```', 'a', '', '```']), [
      { start: 0, endExclusive: 4, info: '', closed: true, body: ['a', ''] },
    ]);
    assert.deepEqual(fenceShapes(['```', 'a', '    ```']), [
      { start: 0, endExclusive: 3, info: '', closed: false, body: ['a', '    ```'] },
    ]);
  });

  it('[TST-133] リストの中では字下げを引き、項目の終わりで切れる', () => {
    assert.deepEqual(fenceShapes(['1. x', '', '    ```ts', '      a', '    ```', '', '## b']), [
      { start: 2, endExclusive: 5, info: 'ts', closed: true, body: ['  a'] },
    ]);
    assert.deepEqual(fenceShapes(['1. x', '', '    ```', '    a', '## b']), [
      { start: 2, endExclusive: 4, info: '', closed: false, body: ['a'] },
    ]);
  });

  it('[TST-133] 隣り合うフェンス・info・CR を読み、引用の中は返さない', () => {
    assert.deepEqual(fenceShapes(['```a', 'x', '```', '~~~b', 'y', '~~~']), [
      { start: 0, endExclusive: 3, info: 'a', closed: true, body: ['x'] },
      { start: 3, endExclusive: 6, info: 'b', closed: true, body: ['y'] },
    ]);
    assert.deepEqual(fenceShapes(['> ```', '> a', '> ```']), []);
    assert.deepEqual(fenceShapes(['```mermaid extra', 'x', '```']), [
      { start: 0, endExclusive: 3, info: 'mermaid extra', closed: true, body: ['x'] },
    ]);
    assert.deepEqual(fenceShapes(['``` mermaid ', 'x', '```']), [
      { start: 0, endExclusive: 3, info: 'mermaid', closed: true, body: ['x'] },
    ]);
    assert.deepEqual(fenceShapes(['```ts\r', 'a\r', '```\r']), [
      { start: 0, endExclusive: 3, info: 'ts', closed: true, body: ['a'] },
    ]);
  });
});

describe('computeFingerprint: 境界の読み方を変えない', () => {
  it('[TST-131] 4 形の本文の指紋は変更前の値のまま', () => {
    const cases: ReadonlyArray<{
      readonly name: string;
      readonly lines: readonly string[];
      readonly version2: string;
      readonly version3: string;
    }> = [
      {
        name: 'tab',
        lines: ['\t```', '[a](./x.md)', '\t```', '[b](./y.md)'],
        version2: 'sha256:d90f0efbf5dc33fb5db7125f23c8ced74ee84a5f72f20d884730970111d40f66',
        version3: 'sha256:97a775c63d1c4af951ad6f1d5531a63ede80dc9002637dcd9a3595fc9d77a64c',
      },
      {
        name: 'info',
        lines: ['``` a`b', '[a](./x.md)', '```', '[b](./y.md)'],
        version2: 'sha256:909833b8cde19910d046f7171ee5cb9106967c686e8df92c314ce3b811fe9070',
        version3: 'sha256:d4876b726e289606a156814fc412773e4ecd1b50d3cc3446a52d229e67acb881',
      },
      {
        name: 'four',
        lines: ['````', '```', '[a](./x.md)', '```', '````', '[b](./y.md)'],
        version2: 'sha256:086a89b4eee962c6269815ca141ba211bddf42fd5f022b76c1b025c51bfe7cbf',
        version3: 'sha256:3886cc9a129d2515627693be12b13c2787dd9994a3547c63ac8dbd5ba630a2dd',
      },
      {
        name: 'list',
        lines: ['1. x', '', '    ```', '    [a](./x.md)', '    ```', '', '[b](./y.md)'],
        version2: 'sha256:4e0ce0841c8829b212a487dceff0a9c3b3831185079823f6e771923c7c01d283',
        version3: 'sha256:c6b30be7e8651d32be13aed37c1309bff6b6d8453a0817d43e7338d674e458fc',
      },
    ];
    for (const { name, lines, version2, version3 } of cases) {
      const text = lines.join('\n');
      assert.equal(computeFingerprint(text, 2), version2, `${name} (版 2)`);
      assert.equal(
        computeFingerprint(text, 3, (destination) => `id:${destination}`),
        version3,
        `${name} (版 3)`,
      );
    }
  });
});

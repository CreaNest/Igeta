// node --test dist/generators/DocsMigrateLinks.test.js
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { applyLinkEdits, bodyShapeForCompare, scanLinkHits } from './DocsMigrateLinks.js';

const lineAndDest = (text: string): readonly string[] => scanLinkHits(text).map((hit) => `${hit.line}:${hit.dest}`);

describe('DocsMigrateLinks', () => {
  it('[TST-114] tab・info・four・list の 4 形で、フェンスの中のリンクは返さず、外のリンクは正しい行で返す', () => {
    const cases: ReadonlyArray<{
      readonly name: string;
      readonly lines: readonly string[];
      readonly expected: readonly string[];
    }> = [
      {
        name: 'tab',
        lines: ['\t```', '\t[tab-a](./tab-a.md)', '\t```', '[tab-b](./tab-b.md)'],
        expected: ['1:./tab-a.md', '3:./tab-b.md'],
      },
      {
        name: 'info',
        lines: ['``` a`b', '[info-a](./info-a.md)', '[info-b](./info-b.md)'],
        expected: ['1:./info-a.md', '2:./info-b.md'],
      },
      {
        name: 'four',
        lines: ['````', '```', '[four-in](./four-in.md)', '```', '````', '[four-out](./four-out.md)'],
        expected: ['5:./four-out.md'],
      },
      {
        name: 'list',
        lines: ['1. x', '', '    ```', '    [list-in](./list-in.md)', '    ```', '', '[list-out](./list-out.md)'],
        expected: ['6:./list-out.md'],
      },
    ];
    for (const { name, lines, expected } of cases) {
      assert.deepEqual(lineAndDest(lines.join('\n')), expected, name);
    }
  });

  it('[TST-114] 記号の種類が違う行では閉じず、引用の中のフェンスに見える行の間のリンクは返す', () => {
    const mixed = ['~~~', '```', '[mixed-in](./mixed-in.md)', '~~~', '[mixed-out](./mixed-out.md)'].join('\n');
    assert.deepEqual(lineAndDest(mixed), ['4:./mixed-out.md']);

    const quoted = ['> ```', '> [quoted](./quoted.md)', '> ```', '[outside](./outside.md)'].join('\n');
    assert.deepEqual(lineAndDest(quoted), ['1:./quoted.md', '3:./outside.md']);
  });

  it('[TST-114] 生成区間の中の閉じないフェンスは、区間の後ろの行をフェンスにしない', () => {
    const text = [
      '<!-- AUTOGEN:dir-index:start -->',
      '```',
      '[generated](./generated.md)',
      '<!-- AUTOGEN:dir-index:end -->',
      '[outside](./outside.md)',
    ].join('\n');
    assert.deepEqual(lineAndDest(text), ['4:./outside.md']);
  });

  it('[TST-114] CRLF でも同じリンクを返し、書き換えの後も CR を残す。フェンスの中は書き換えず数えない', () => {
    const lf = `${['[a](./a.md)', '```', '[b](./b.md)', '```', '[c](./c.md)'].join('\n')}\n`;
    const crlf = lf.replaceAll('\n', '\r\n');
    const shape = (text: string): readonly string[] =>
      scanLinkHits(text).map((hit) => `${hit.line}:${hit.start}:${hit.dest}:${hit.tail}`);
    assert.deepEqual(shape(crlf), shape(lf));

    const edited = applyLinkEdits(crlf, (hit) => `${hit.head}rewritten/${hit.dest}${hit.tail}`);
    assert.equal(edited.count, 2);
    assert.ok(edited.text.includes('[a](rewritten/./a.md)\r'));
    assert.ok(edited.text.includes('[c](rewritten/./c.md)\r'));
    assert.ok(edited.text.includes('[b](./b.md)\r'));
    assert.equal((edited.text.match(/\r/g) ?? []).length, (crlf.match(/\r/g) ?? []).length);
  });

  it('[TST-114] 本文の比べ方は、フェンスの外の行き先だけは無視し、フェンスの中の行き先は残す', () => {
    const outsideA = '[x](./a.md)\n\n同じ文章\n';
    const outsideB = '[x](./b.md)\n\n同じ文章\n';
    assert.equal(bodyShapeForCompare(outsideA), bodyShapeForCompare(outsideB));

    const fencedA = ['```', '[x](./a.md)', '```'].join('\n');
    const fencedB = ['```', '[x](./b.md)', '```'].join('\n');
    assert.notEqual(bodyShapeForCompare(fencedA), bodyShapeForCompare(fencedB));
  });
});

// node --test dist/core/TextFormat.test.js
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { formatText, parseText } from './TextFormat.js';

const BOM = '\ufeff';

describe('TextFormat', () => {
  it('LF・CRLF・BOM・BOM+CRLF・改行なし・空の文字列は、formatText(parseText(raw)) が元に戻る', () => {
    const cases: ReadonlyArray<readonly [name: string, raw: string, newline: '\n' | '\r\n', bom: boolean]> = [
      ['LF', '---\ntitle: x\n', '\n', false],
      ['CRLF', '---\r\ntitle: x\r\n', '\r\n', false],
      ['BOM', `${BOM}---\ntitle: x\n`, '\n', true],
      ['BOM+CRLF', `${BOM}---\r\ntitle: x\r\n`, '\r\n', true],
      ['改行なし', 'abc', '\n', false],
      ['空', '', '\n', false],
    ];
    for (const [name, raw, newline, bom] of cases) {
      const parsed = parseText(raw);
      assert.equal(parsed.format.newline, newline, name);
      assert.equal(parsed.format.bom, bom, name);
      assert.equal(parsed.text.includes('\r\n'), false, name);
      assert.equal(parsed.text.includes(BOM), false, name);
      assert.equal(formatText(parsed.text, parsed.format), raw, name);
    }
  });

  it('単独の CR は本文として残る', () => {
    const raw = 'a\rb\nc\n';
    const parsed = parseText(raw);
    assert.equal(parsed.text, raw);
    assert.equal(formatText(parsed.text, parsed.format), raw);
  });

  it('改行が混ざった文字列は、最初の改行の種類にそろえて戻す', () => {
    const lfFirst = parseText('a\nb\r\nc\n');
    assert.equal(lfFirst.format.newline, '\n');
    assert.equal(formatText(lfFirst.text, lfFirst.format), 'a\nb\nc\n');

    const crlfFirst = parseText('a\r\nb\nc\r\n');
    assert.equal(crlfFirst.format.newline, '\r\n');
    assert.equal(formatText(crlfFirst.text, crlfFirst.format), 'a\r\nb\r\nc\r\n');
  });
});

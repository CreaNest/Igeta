// node --test dist/core/trace/model/Tables.test.js
// makeResolver の引く順と、key の集合を 1 回だけ見ること。
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { SHARED_CONTEXT } from '../../Context.js';
import { makeResolver } from './Tables.js';

class CountingSet extends Set<string> {
  scans = 0;

  override [Symbol.iterator](): IterableIterator<string> {
    this.scans += 1;
    return super[Symbol.iterator]();
  }

  override values(): IterableIterator<string> {
    this.scans += 1;
    return super.values();
  }

  override keys(): IterableIterator<string> {
    this.scans += 1;
    return super.keys();
  }

  override forEach(callbackfn: (value: string, value2: string, set: Set<string>) => void, thisArg?: unknown): void {
    this.scans += 1;
    super.forEach(callbackfn, thisArg);
  }
}

describe('makeResolver', () => {
  it('同じ context を shared より先に引く', () => {
    const resolve = makeResolver(new Set([`${SHARED_CONTEXT}:REQ-001`, `a:REQ-001`]), new Map());
    assert.equal(resolve('REQ-001', undefined, 'a'), 'a:REQ-001');
  });

  it('同じ context に無ければ shared を引く', () => {
    const resolve = makeResolver(new Set([`${SHARED_CONTEXT}:REQ-001`, 'a:REQ-002']), new Map());
    assert.equal(resolve('REQ-001', undefined, 'a'), `${SHARED_CONTEXT}:REQ-001`);
  });

  it('同じ context にも shared にも無ければ、1 つしか無い context を引く', () => {
    const resolve = makeResolver(new Set(['b:REQ-001']), new Map());
    assert.equal(resolve('REQ-001', undefined, 'a'), 'b:REQ-001');
  });

  it('2 つの context にあれば undefined', () => {
    const resolve = makeResolver(new Set(['b:REQ-001', 'c:REQ-001']), new Map());
    assert.equal(resolve('REQ-001', undefined, 'a'), undefined);
  });

  it('どこにも無ければ undefined', () => {
    const resolve = makeResolver(new Set(['b:REQ-001']), new Map());
    assert.equal(resolve('REQ-002', undefined, 'a'), undefined);
  });

  it('docId があればその文書の context だけを見る', () => {
    const contextOfDocId = new Map([['doc-b', 'b']]);
    const resolve = makeResolver(new Set(['a:REQ-001', 'b:REQ-001', `${SHARED_CONTEXT}:REQ-001`]), contextOfDocId);
    assert.equal(resolve('REQ-001', 'doc-b', 'a'), 'b:REQ-001');

    const withoutB = makeResolver(new Set(['a:REQ-001', `${SHARED_CONTEXT}:REQ-001`]), contextOfDocId);
    assert.equal(withoutB('REQ-001', 'doc-b', 'a'), undefined);
  });

  it('key の集合の全体を、関数を何度呼んでも 1 回しか見ない', () => {
    const keys = new CountingSet(['other:REQ-001', 'elsewhere:REQ-002']);
    const resolve = makeResolver(keys, new Map());
    for (let i = 0; i < 3; i += 1) assert.equal(resolve('REQ-001', undefined, 'a'), 'other:REQ-001');
    assert.ok(keys.scans <= 1);
  });
});

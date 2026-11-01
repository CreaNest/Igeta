// node --test dist/core/Version.test.js
// 版で強さが変わる検査の判定 (enforcementFromVersion)。旧い構成・本文の合計字数・tasks の文書の 3 つの検査が使う。
// 各検査の挙動 (メッセージを含む) は、それぞれのテストが確かめる。
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { enforcementFromVersion } from './Version.js';

const workspaces: string[] = [];

after(() => {
  for (const dir of workspaces) rmSync(dir, { recursive: true, force: true });
});

/** package.json に version だけを持つ root。content が undefined なら package.json を置かない */
function rootWith(content: string | undefined): string {
  const root = mkdtempSync(join(tmpdir(), 'igeta-version-'));
  workspaces.push(root);
  if (content !== undefined) writeFileSync(join(root, 'package.json'), content);
  return root;
}

describe('enforcementFromVersion', () => {
  it('fromMajor より前は警告、fromMajor 以上は違反', () => {
    assert.equal(enforcementFromVersion(rootWith('{"version":"0.9.9"}'), 1).kind, 'warning');
    assert.equal(enforcementFromVersion(rootWith('{"version":"1.0.0"}'), 1).kind, 'violation');
    assert.equal(enforcementFromVersion(rootWith('{"version":"2.3.1"}'), 1).kind, 'violation');
  });

  it('版を読めなければ、どちらにも倒さず検査不能 (理由を持つ)', () => {
    for (const root of [rootWith(undefined), rootWith('{"name":"igeta"}'), rootWith('{"version":"latest"}')]) {
      const enforcement = enforcementFromVersion(root, 1);
      assert.equal(enforcement.kind, 'cannot-check');
      assert.ok(enforcement.kind === 'cannot-check' && enforcement.detail.length > 0);
    }
  });
});

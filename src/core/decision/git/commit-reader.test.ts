// node --test dist/core/decision/git/commit-reader.test.js
// commit の時点の ADR の指紋 (createGitCommitReader)。同じ commit の木は 1 回だけ取り出し、読み直しで取り出し直さない (Issue #33 の 1 件目)。
import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { adrText } from '#core/decision/adr.test-support.js';
import { DECISIONS, disposeAllRepos, makeRepo } from '#core/decision/decision.test-support.js';
import { createGitCommitReader } from './commit-reader.js';

after(disposeAllRepos);

/** 木の取り出し先 (igeta-decision-*) の数。tmpdir を一時 dir に向けて数えるので、他のテストの dir と混ざらない */
const extractedTrees = (dir: string): number => readdirSync(dir).filter((name) => name.startsWith('igeta-decision-')).length;

describe('commit の時点の ADR の指紋 (createGitCommitReader)', () => {
  it('同じ commit の 2 本の ADR を、何度読んでも同じ指紋で返す。無い ID は missing', () => {
    const repo = makeRepo();
    repo.write(`${DECISIONS}/proposed/0001-a.md`, adrText({ number: '0001', slug: 'a', status: 'proposed' }));
    repo.write(`${DECISIONS}/proposed/0002-b.md`, adrText({ number: '0002', slug: 'b', status: 'proposed' }));
    const sha = repo.commit('2 本');
    const reader = createGitCommitReader(repo.root);
    try {
      const first = reader.fingerprintAt(sha, 'adr-0001-a');
      const second = reader.fingerprintAt(sha, 'adr-0002-b');
      const again = reader.fingerprintAt(sha, 'adr-0001-a');
      assert.equal(first.status, 'found');
      assert.equal(second.status, 'found');
      assert.equal(again.status, 'found');
      assert.equal(first.status === 'found' && again.status === 'found' ? first.fingerprint === again.fingerprint : false, true);
      assert.equal(reader.fingerprintAt(sha, 'adr-0099-z').status, 'missing');
    } finally {
      reader.dispose();
    }
  });

  it('同じ commit の木は 1 回だけ取り出す: 1 回目の読みで 1 つ増え、読み直しでは増えない', () => {
    const repo = makeRepo();
    repo.write(`${DECISIONS}/proposed/0001-a.md`, adrText({ number: '0001', slug: 'a', status: 'proposed' }));
    repo.write(`${DECISIONS}/proposed/0002-b.md`, adrText({ number: '0002', slug: 'b', status: 'proposed' }));
    const sha = repo.commit('2 本');
    const scratch = mkdtempSync(join(tmpdir(), 'commit-reader-scratch-'));
    const savedTmpdir = process.env['TMPDIR'];
    process.env['TMPDIR'] = scratch;
    const reader = createGitCommitReader(repo.root);
    try {
      assert.equal(extractedTrees(scratch), 0);
      reader.fingerprintAt(sha, 'adr-0001-a');
      assert.equal(extractedTrees(scratch), 1);
      reader.fingerprintAt(sha, 'adr-0002-b');
      reader.fingerprintAt(sha, 'adr-0001-a');
      assert.equal(extractedTrees(scratch), 1);
    } finally {
      reader.dispose();
      if (savedTmpdir === undefined) delete process.env['TMPDIR'];
      else process.env['TMPDIR'] = savedTmpdir;
      rmSync(scratch, { recursive: true, force: true });
    }
  });
});

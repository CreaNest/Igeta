// node --test dist/core/GitExec.test.js
// runGit: 実行を 1 か所に集めても、出力と失敗の境界が変わらないようにする。呼び出し側 3 件の見せ方も保つ。
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { runGit } from './GitExec.js';
import { git } from './decision/git/repo.js';
import { GitError, mergeBase } from './GitRef.js';
import { gitOrNull } from '../generators/DocsMigrateRepo.js';

const roots: string[] = [];
after(() => roots.forEach((dir) => rmSync(dir, { recursive: true, force: true })));

type RunGitResult = ReturnType<typeof runGit>;

function tempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'igeta-gitexec-'));
  roots.push(dir);
  return dir;
}

function outputOf(result: RunGitResult): Buffer {
  if (!result.ok) throw new Error(result.reason);
  return result.value;
}

function failureOf(result: RunGitResult): Extract<RunGitResult, { readonly ok: false }> {
  if (result.ok) throw new Error('git が成功した');
  return result;
}

function initRepo(): string {
  const root = tempDir();
  const setupGit = (...args: string[]): void => void execFileSync('git', ['-C', root, '-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', ...args], { stdio: 'ignore' });
  setupGit('init', '-q', '-b', 'main');
  mkdirSync(join(root, 'docs'), { recursive: true });
  writeFileSync(join(root, 'docs/a.md'), 'hello\n');
  setupGit('add', '-A');
  setupGit('commit', '-qm', 'x');
  return root;
}

describe('runGit', () => {
  it('成功した時は出力を Buffer で返し、末尾の改行を落とさない', () => {
    const root = initRepo();
    const output = outputOf(runGit(root, ['rev-parse', '--is-inside-work-tree']));
    assert.ok(Buffer.isBuffer(output));
    assert.equal(output.toString('utf8'), 'true\n');
  });

  it('git の repo でない folder では投げずに ok:false・stderr・status:128 を返す', () => {
    const result = failureOf(runGit(tempDir(), ['status']));
    assert.match(result.reason, /not a git repository/);
    assert.equal(result.status, 128);
  });

  it('git grep が 1 件も当たらない時は ok:false・status:1 を返す', () => {
    const root = initRepo();
    const result = failureOf(runGit(root, ['grep', '-l', '-z', '-F', '-e', 'nothing-here', 'HEAD', '--', 'docs']));
    assert.equal(result.status, 1);
  });

  it('input に渡した文字列が git の stdin に届く', () => {
    const root = initRepo();
    const revision = execFileSync('git', ['-C', root, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
    const output = outputOf(runGit(root, ['cat-file', '--batch-check'], { input: `${revision}\n` })).toString('utf8');
    assert.ok(output.startsWith(`${revision} commit `));
  });

  it('maxBufferBytes を超えた時は投げずに ok:false を返す', () => {
    const result = failureOf(runGit(tempDir(), ['--version'], { maxBufferBytes: 1 }));
    assert.equal(result.ok, false);
  });

  it('PATH に git が無い時は投げずに ok:false・status:null・ENOENT を返す', () => {
    const root = tempDir();
    const emptyBin = join(root, 'empty-bin');
    mkdirSync(emptyBin);
    const originalPath = process.env.PATH;
    try {
      process.env.PATH = emptyBin;
      const result = failureOf(runGit(root, ['--version']));
      assert.equal(result.status, null);
      assert.match(result.reason, /ENOENT/);
    } finally {
      if (originalPath === undefined) delete process.env.PATH;
      else process.env.PATH = originalPath;
    }
  });
});

describe('git を呼ぶ公開関数の返し方', () => {
  it('repo.ts の git は失敗を Result で返す', () => {
    assert.equal(git(tempDir(), ['status']).ok, false);
  });

  it('GitRef.ts の mergeBase は失敗を GitError で投げる', () => {
    const root = tempDir();
    assert.throws(
      () => mergeBase(root, 'main', 'HEAD'),
      (error: unknown) => error instanceof GitError && error.message.startsWith('git merge-base main HEAD に失敗した: '),
    );
  });

  it('DocsMigrateRepo.ts の gitOrNull は失敗を null で返す', () => {
    assert.equal(gitOrNull(tempDir(), ['status']), null);
  });
});

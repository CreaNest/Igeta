// node --test dist/core/WritableDestinations.test.js
// 一部だけ書く事故は置き先の形の違いで起きるため、file・folder・symlink の見分けを固定する。
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { blockedDestinations } from './WritableDestinations.js';

const workspaces: string[] = [];

after(() => {
  for (const dir of workspaces) rmSync(dir, { recursive: true, force: true });
});

const makeRoot = (): string => {
  const root = mkdtempSync(join(tmpdir(), 'igeta-writable-'));
  workspaces.push(root);
  return root;
};

function write(root: string, relPath: string, content = 'x\n'): void {
  const target = join(root, relPath);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, content);
}

const mkdir = (root: string, relPath: string): void => {
  mkdirSync(join(root, relPath), { recursive: true });
};

describe('blockedDestinations', () => {
  it('空の root と無い root は、そのまま書ける', () => {
    const root = makeRoot();
    assert.deepEqual(blockedDestinations(root, ['docs/README.md', 'package.json']), []);
    assert.deepEqual(blockedDestinations(join(root, 'missing'), ['docs/README.md']), []);
  });

  it('root が file なら、root の絶対パスで止める', () => {
    const fileRoot = join(makeRoot(), 'root-file');
    writeFileSync(fileRoot, 'x\n');
    assert.deepEqual(blockedDestinations(fileRoot, ['docs/README.md', 'package.json']), [
      `${fileRoot} がフォルダでない。docs/README.md を置けない`,
    ]);
  });

  it('祖先が file なら、その祖先を使う最初の置き先と一緒に出す', () => {
    const root = makeRoot();
    write(root, 'docs');
    assert.deepEqual(blockedDestinations(root, ['docs/a.md']), ['docs がフォルダでない。docs/a.md を置けない']);
  });

  it('祖先が切れた symlink なら、リンク切れとして出す', () => {
    const root = makeRoot();
    symlinkSync(join(root, 'missing'), join(root, '.github'));
    assert.deepEqual(blockedDestinations(root, ['.github/CODEOWNERS']), [
      '.github がリンク切れ。.github/CODEOWNERS を置けない',
    ]);
  });

  it('folder を指す symlink の祖先と、既にある file の置き先は駄目でない', () => {
    const root = makeRoot();
    mkdir(root, 'real-docs');
    symlinkSync(join(root, 'real-docs'), join(root, 'docs'));
    write(root, '.igeta-version');
    assert.deepEqual(blockedDestinations(root, ['docs/a.md', '.igeta-version']), []);
  });

  it('置き先が folder ならファイルでないと出し、切れた symlink ならリンク切れと出す', () => {
    const root = makeRoot();
    mkdir(root, 'docs/dependencies.md');
    symlinkSync(join(root, 'missing'), join(root, '.igeta-version'));
    assert.deepEqual(blockedDestinations(root, ['docs/dependencies.md', '.igeta-version']), [
      'docs/dependencies.md がファイルでない',
      '.igeta-version がリンク切れ',
    ]);
  });

  it('同じ祖先を使う 2 つの置き先では 1 行だけ出す', () => {
    const root = makeRoot();
    write(root, 'docs');
    assert.deepEqual(blockedDestinations(root, ['docs/a.md', 'docs/b.md']), ['docs がフォルダでない。docs/a.md を置けない']);
  });

  it('駄目な所が 2 つなら 2 行出す', () => {
    const root = makeRoot();
    write(root, 'docs');
    write(root, '.github');
    assert.deepEqual(blockedDestinations(root, ['docs/a.md', '.github/CODEOWNERS']), [
      'docs がフォルダでない。docs/a.md を置けない',
      '.github がフォルダでない。.github/CODEOWNERS を置けない',
    ]);
  });
});

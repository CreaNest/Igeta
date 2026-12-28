// node --test dist
import {
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { renderChapters } from './ChapterRenderer.js';
import type { RenderResult } from './ChapterRenderer.js';
import { createTestPng } from './TestPng.js';

const workspaces: string[] = [];

function makeWorkspace(): { root: string; manifestDir: string } {
  const root = mkdtempSync(join(tmpdir(), 'igeta-export-images-'));
  workspaces.push(root);
  const manifestDir = join(root, 'delivery');
  mkdirSync(join(manifestDir, 'images'), { recursive: true });
  return { root, manifestDir };
}

function renderOne(manifestDir: string, markdown: string): RenderResult {
  const relPath = '00-intro.md';
  const absPath = join(manifestDir, relPath);
  writeFileSync(absPath, markdown);
  return renderChapters([{ relPath, absPath, strippedText: markdown }], {
    embedImagesInManifestDir: manifestDir,
  });
}

after(() => {
  for (const dir of workspaces) rmSync(dir, { recursive: true, force: true });
});

describe('renderChapters — 画像埋め込み', () => {
  it('章からの相対パスを data URI にする。パーセントエンコードは戻して解く', () => {
    const { manifestDir } = makeWorkspace();
    writeFileSync(join(manifestDir, 'images', 'white pixel.png'), createTestPng(3, 2));

    const result = renderOne(manifestDir, '# はじめに\n\n![図](images/white%20pixel.png)\n');

    assert.deepEqual(result.warnings, []);
    assert.match(result.chapters[0]?.html ?? '', /<img src="data:image\/png;base64,/);
  });

  it('章がサブディレクトリにあっても、章のフォルダを基準に解く', () => {
    const { manifestDir } = makeWorkspace();
    const relPath = 'chapters/00-intro.md';
    const absPath = join(manifestDir, relPath);
    mkdirSync(join(manifestDir, 'chapters', 'images'), { recursive: true });
    writeFileSync(join(manifestDir, 'chapters', 'images', 'pixel.png'), createTestPng(3, 2));
    const markdown = '# はじめに\n\n![図](images/pixel.png)\n';
    writeFileSync(absPath, markdown);

    const result = renderChapters([{ relPath, absPath, strippedText: markdown }], {
      embedImagesInManifestDir: manifestDir,
    });

    assert.deepEqual(result.warnings, []);
    assert.match(result.chapters[0]?.html ?? '', /<img src="data:image\/png;base64,/);
  });

  it('参照先が無い画像は埋め込まず、章・画像・理由を含む警告を出す', () => {
    const { manifestDir } = makeWorkspace();

    const result = renderOne(manifestDir, '# はじめに\n\n![図](images/missing.png)\n');

    assert.equal(result.warnings.length, 1);
    const warning = result.warnings[0] ?? '';
    assert.match(warning, /00-intro\.md/);
    assert.match(warning, /images\/missing\.png/);
    assert.match(warning, /存在しない/);
    assert.match(result.chapters[0]?.html ?? '', /<img src="images\/missing\.png"/);
  });

  it('../ で manifest の外を指す画像は埋め込まず警告を出す', () => {
    const { root, manifestDir } = makeWorkspace();
    writeFileSync(join(root, 'outside.png'), createTestPng(3, 2));

    const result = renderOne(manifestDir, '# はじめに\n\n![図](../outside.png)\n');

    assert.equal(result.warnings.length, 1);
    assert.match(result.warnings[0] ?? '', /manifest の外/);
    assert.ok(!(result.chapters[0]?.html ?? '').includes('data:image/png'));
  });

  it('symlink で manifest の外を指す画像は埋め込まず警告を出す', () => {
    const { root, manifestDir } = makeWorkspace();
    const outsidePath = join(root, 'outside.png');
    writeFileSync(outsidePath, createTestPng(3, 2));
    symlinkSync(outsidePath, join(manifestDir, 'images', 'linked.png'));

    const result = renderOne(manifestDir, '# はじめに\n\n![図](images/linked.png)\n');

    assert.equal(result.warnings.length, 1);
    assert.match(result.warnings[0] ?? '', /manifest の外/);
    assert.ok(!(result.chapters[0]?.html ?? '').includes('data:image/png'));
  });

  it('外部 URL の画像は埋め込まず警告を出す', () => {
    const { manifestDir } = makeWorkspace();
    const url = 'https://example.com/image.png';

    const result = renderOne(manifestDir, `# はじめに\n\n![図](${url})\n`);

    assert.equal(result.warnings.length, 1);
    assert.match(result.warnings[0] ?? '', /外部 URL/);
    assert.match(result.warnings[0] ?? '', /example\.com\/image\.png/);
    assert.ok((result.chapters[0]?.html ?? '').includes(`<img src="${url}"`));
  });

  it('対応しない形式は埋め込まず警告を出す', () => {
    const { manifestDir } = makeWorkspace();
    writeFileSync(join(manifestDir, 'images', 'x.bmp'), Buffer.from('bmp'));

    const result = renderOne(manifestDir, '# はじめに\n\n![図](images/x.bmp)\n');

    assert.equal(result.warnings.length, 1);
    assert.match(result.warnings[0] ?? '', /対応しない形式/);
  });
});

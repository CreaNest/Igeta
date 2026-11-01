// node --test dist/core/SourceNames.test.js
// ソースの名前の読み取り (テスト仕様 16 の GL6〜GL8 の下ごしらえ) と、既定の範囲の当たり方 (TST-119)。
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, describe, it } from 'node:test';
import { matchesGlob } from '../gate/PathGlob.js';
import { DEFAULT_GLOSSARY_DOMAIN, DEFAULT_GLOSSARY_SOURCE } from './GlossaryConfig.js';
import { listSourceFiles, readSourceFile } from './SourceNames.js';

const dirs: string[] = [];
after(() => {
  for (const dir of dirs) rmSync(dir, { recursive: true, force: true });
});

/** files (相対パス → 中身) を置いた一時ディレクトリ */
function treeOf(files: Readonly<Record<string, string>>): string {
  const root = mkdtempSync(join(tmpdir(), 'igeta-source-names-'));
  dirs.push(root);
  for (const [rel, body] of Object.entries(files)) {
    mkdirSync(dirname(join(root, rel)), { recursive: true });
    writeFileSync(join(root, rel), body);
  }
  return root;
}

const inRange = (path: string, globs: readonly string[]): boolean => globs.some((glob) => matchesGlob(path, glob));

describe('SourceNames: 既定の範囲', () => {
  it('[TST-119] frontend は source、domain の下は source と domain、mobile と apps/<app>/src の直下はどちらにも当たらない', () => {
    const cases: ReadonlyArray<readonly [string, boolean, boolean]> = [
      ['apps/shop/frontend/admin/src/x.ts', true, false],
      ['apps/shop/backend/src/modules/a/domain/b.ts', true, true],
      ['apps/shop/mobile/ios/x.swift', false, false],
      ['apps/shop/src/x.ts', false, false],
    ];
    for (const [path, isSource, isDomain] of cases) {
      assert.deepEqual([inRange(path, DEFAULT_GLOSSARY_SOURCE), inRange(path, DEFAULT_GLOSSARY_DOMAIN)], [isSource, isDomain], path);
    }
  });
});

describe('SourceNames: 列挙と読み取り', () => {
  it('テスト・テストの補助・node_modules・dist・点で始まるフォルダ・読まない拡張子は列挙しない', () => {
    const root = treeOf({
      'src/a.ts': '',
      'src/b.tsx': '',
      'src/c.rs': '',
      'src/d.sql': '',
      'src/e.md': '',
      'src/a.test.ts': '',
      'src/a_test.rs': '',
      'src/x.test-support.ts': '',
      'src/test-support/f.ts': '',
      'src/node_modules/g.ts': '',
      'src/dist/h.ts': '',
      'src/.cache/i.ts': '',
      'other/j.ts': '',
    });
    assert.deepEqual(listSourceFiles(root, ['src/**']), ['src/a.ts', 'src/b.tsx', 'src/c.rs', 'src/d.sql']);
    assert.deepEqual(listSourceFiles(root, []), []);
  });

  it('宣言と語はコメントの行の外だけを読み、まとまりは modules/<m>/ を - に戻して読む', () => {
    const ts = 'apps/a/backend/src/modules/stock_item/domain/x.ts';
    const root = treeOf({
      [ts]: ['// export class Hidden {}', ' * export class Doc {}', 'export abstract class Shown {}', 'export const enum Kind { A }', "const at = 'reserved-at';"].join('\n'),
      'apps/a/backend/src/y.rs': ['pub(crate) struct Inner;', 'pub enum State {}', 'struct Private;'].join('\n'),
    });
    const tsFile = readSourceFile(root, ts);
    assert.deepEqual(tsFile.declarations, [{ name: 'Shown', line: 3 }, { name: 'Kind', line: 4 }]);
    assert.equal(tsFile.context, 'stock-item');
    assert.ok(tsFile.words.has('reserved-at') && !tsFile.words.has('Hidden'));
    const rsFile = readSourceFile(root, 'apps/a/backend/src/y.rs');
    assert.deepEqual(rsFile.declarations.map((declaration) => declaration.name), ['Inner', 'State']);
    assert.equal(rsFile.context, '');
  });

  it('.sql は `--`・`/*`・`*` で始まる行を読まない。TS の `--` で始まる行は読む', () => {
    const root = treeOf({ 'a.sql': '-- hidden_col\n/* other_col */\nSELECT shown_col;\n', 'b.ts': '--count;\n' });
    const sql = readSourceFile(root, 'a.sql');
    assert.deepEqual([sql.words.has('hidden_col'), sql.words.has('other_col'), sql.words.has('shown_col')], [false, false, true]);
    assert.ok(readSourceFile(root, 'b.ts').words.has('--count'));
  });
});

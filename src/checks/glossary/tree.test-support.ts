// GlossaryCheck のテストが使う木の部品 (テスト仕様 16)。一時ディレクトリに新しい構成の repo を作り、版を選んで検査する。

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after } from 'node:test';
import type { Violation } from '../../core/Report.js';
import { GLOSSARY_VIOLATION_FROM_MAJOR, GlossaryCheck } from '../GlossaryCheck.js';
import { GLOSSARY_PATH, glossaryDoc } from '../glossaryDoc.test-support.js';

const dirs: string[] = [];
after(() => {
  for (const dir of dirs) rmSync(dir, { recursive: true, force: true });
});

/** 消える一時ディレクトリ */
export function makeDir(prefix = 'igeta-glossary-'): string {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  dirs.push(dir);
  return dir;
}

/** root からの相対パスにファイルを書く */
export function write(root: string, rel: string, body: string): void {
  mkdirSync(dirname(join(root, rel)), { recursive: true });
  writeFileSync(join(root, rel), body);
}

/** 版 version の Igeta のルート。空文字なら package.json を置かない (版が読めない) */
export function igetaRootWithVersion(version: string): string {
  const root = makeDir('igeta-glossary-pkg-');
  if (version !== '') write(root, 'package.json', JSON.stringify({ name: 'igeta', version }));
  return root;
}

/** 違反になる版 */
export const VIOLATION_VERSION = `${GLOSSARY_VIOLATION_FROM_MAJOR}.0.0`;

/** 新しい構成の repo を作り、用語集 (rows の行) と、contexts のまとまりのフォルダ (`ai/specs/<c>/`) を置く */
export function makeRepo(rows: readonly string[], contexts: readonly string[] = []): string {
  const root = makeDir();
  write(root, GLOSSARY_PATH, glossaryDoc(rows));
  for (const context of contexts) write(root, `docs/ai/specs/${context}/README.md`, '# まとまり\n');
  return root;
}

/** 検査の結果。警告は 1 行ずつ */
export interface RunResult {
  readonly violations: readonly Violation[];
  readonly warnings: readonly string[];
}

/** version の版で GlossaryCheck を走らせる */
export function runGlossary(root: string, version = VIOLATION_VERSION): RunResult {
  const check = new GlossaryCheck();
  const violations = check.run({ targetRoot: root, igetaRoot: igetaRootWithVersion(version) });
  return { violations, warnings: check.warnings };
}

/** 違反の位置 (`file:line`) */
export const locations = (result: RunResult): string[] =>
  result.violations.map((violation) => `${violation.file ?? ''}${violation.line === undefined ? '' : `:${violation.line}`}`);

/** 用語集の行 */
export const row = (term: string, identifier: string, context = '—'): string => `| ${term} | ${identifier} | ${context} | 定義 | — |`;

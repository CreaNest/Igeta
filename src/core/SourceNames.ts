// ソースの名前の読み取り: 範囲 (glob) のファイルの列挙・export の宣言・語としての出現 (テスト仕様 16 の GL6〜GL8)。
// 構文木は作らず、行ごとの正規表現と語の一致だけで読む (ADR-0020 の Decision Drivers)。コメントの行 (SQL は `--` も) は読まない。
// テストのファイルと、テストの補助 (`test-support/` の下・`*.test-support.*`) は外す。テストにしか無い型で
// 「宣言がある」を満たさないため。

import { readdirSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { globCanMatchUnder, matchesGlob } from '../gate/PathGlob.js';
import { DEFAULT_TEST_GLOBS } from './trace/TraceConfig.js';

/** 範囲から外すテストの補助 */
export const TEST_SUPPORT_GLOBS: readonly string[] = ['**/test-support/**', '**/*.test-support.*'];

const SKIP_DIRS = new Set(['node_modules', 'dist']);
const DECLARATION_EXTENSIONS = new Set(['.ts', '.tsx', '.rs']);
/** 語の出現 (GL7) だけに読む拡張子。SQL の列名 */
const WORD_ONLY_EXTENSIONS = new Set(['.sql']);
const TS_DECLARATION_RE = /^\s*export\s+(?:declare\s+)?(?:default\s+)?(?:abstract\s+)?(?:class|interface|type|enum|const\s+enum)\s+([A-Za-z_$][\w$]*)/;
const RUST_DECLARATION_RE = /^\s*pub(?:\([^)]*\))?\s+(?:struct|enum|trait|type)\s+([A-Za-z_][\w]*)/;
const COMMENT_RE = /^\s*(?:\/\/|\/\*|\*)/;
// SQL は `--` の行もコメント。`/* */` の行は TS と同じに読まない
const SQL_COMMENT_RE = /^\s*(?:--|\/\*|\*)/;
// 語の区切り: 英数字・`_`・`$`・`-` 以外
const WORD_SEPARATOR_RE = /[^A-Za-z0-9_$-]+/;
const MODULE_RE = /(?:^|\/)modules\/([^/]+)\//;
const EXCLUDED_GLOBS: readonly string[] = [...DEFAULT_TEST_GLOBS, ...TEST_SUPPORT_GLOBS];

/** 読んだソースのファイル 1 本 */
export interface SourceFile {
  /** repo のルートからの相対パス (`/` 区切り) */
  readonly rel: string;
  /** `modules/<m>/` の `<m>` (`_` を `-` に戻す)。`modules/` の外のファイルは空文字 */
  readonly context: string;
  /** export の宣言の名前と行 (1 始まり)。SQL は空 */
  readonly declarations: readonly { readonly name: string; readonly line: number }[];
  /** コメントの行の外に出る語 */
  readonly words: ReadonlySet<string>;
}

const isReadable = (rel: string): boolean => DECLARATION_EXTENSIONS.has(extname(rel)) || WORD_ONLY_EXTENSIONS.has(extname(rel));

const isExcluded = (rel: string): boolean => EXCLUDED_GLOBS.some((glob) => matchesGlob(rel, glob));

/** globs のどれかに当たるソースのファイルを、ルートからの相対パスで名前順に返す。node_modules・dist・点で始まるフォルダは辿らない */
export function listSourceFiles(root: string, globs: readonly string[]): readonly string[] {
  const found: string[] = [];
  const walk = (prefix: string): void => {
    for (const entry of readdirSync(join(root, prefix), { withFileTypes: true })) {
      const rel = prefix === '' ? entry.name : `${prefix}/${entry.name}`;
      if (entry.isDirectory()) {
        const isSkipped = SKIP_DIRS.has(entry.name) || entry.name.startsWith('.');
        if (!isSkipped && globs.some((glob) => globCanMatchUnder(glob, rel))) walk(rel);
      } else if (isReadable(rel) && !isExcluded(rel) && globs.some((glob) => matchesGlob(rel, glob))) {
        found.push(rel);
      }
    }
  };
  if (globs.length > 0) walk('');
  return found.sort();
}

/** 行から export の宣言の名前を読む。宣言でなければ空文字 */
function declarationOf(text: string, extension: string): string {
  const pattern = extension === '.rs' ? RUST_DECLARATION_RE : TS_DECLARATION_RE;
  return pattern.exec(text)?.[1] ?? '';
}

/** ファイル 1 本を読む */
export function readSourceFile(root: string, rel: string): SourceFile {
  const extension = extname(rel);
  const commentPattern = WORD_ONLY_EXTENSIONS.has(extension) ? SQL_COMMENT_RE : COMMENT_RE;
  const declarations: { name: string; line: number }[] = [];
  const words = new Set<string>();
  readFileSync(join(root, rel), 'utf8')
    .split(/\r?\n/)
    .forEach((text, index) => {
      if (commentPattern.test(text)) return;
      for (const word of text.split(WORD_SEPARATOR_RE)) if (word !== '') words.add(word);
      const name = DECLARATION_EXTENSIONS.has(extension) ? declarationOf(text, extension) : '';
      if (name !== '') declarations.push({ name, line: index + 1 });
    });
  const context = (MODULE_RE.exec(rel)?.[1] ?? '').replace(/_/g, '-');
  return { rel, context, declarations, words };
}

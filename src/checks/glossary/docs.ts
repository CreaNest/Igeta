// 用語集の置き場所 (テスト仕様 16 の GL1) と、退いた節 (GL9) の検査。どちらも docs/ の文書の frontmatter と見出しだけを読む。

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isDirectory, listDocFiles } from '../../core/DocFiles.js';
import { parseFrontmatter, scalar } from '../../core/Frontmatter.js';
import { classifyLines } from '../../core/LineClassifier.js';
import type { GlossaryFinding } from './rows.js';

/** 用語集を置くフォルダ (docs/ からの相対) */
export const GLOSSARY_DIR = 'person/design/shared';

/** kind ごとの、ADR-0020 決定 5 で退いた H2 の名前 (番号を除く) */
const RETIRED_SECTIONS: ReadonlyMap<string, string> = new Map([
  ['domain-model', '用語の対応'],
  ['context-contract', '用語'],
]);

const H2_RE = /^##\s+(?:§?\d+(?:\.\d+)*\.?\s+)?(.+?)\s*#*\s*$/;

/** 文書を行に分け、kind と本文の始まりを読む */
function readDoc(abs: string): { readonly lines: readonly string[]; readonly kind: string; readonly bodyStart: number } {
  const lines = readFileSync(abs, 'utf8').split(/\r?\n/);
  const meta = parseFrontmatter(lines);
  return { lines, kind: meta === null ? '' : (scalar(meta.data, 'kind') ?? ''), bodyStart: meta?.bodyStart ?? 0 };
}

/** `person/design/shared/` の直下にある `kind: glossary` の文書 (docs/ からの相対パス) */
export function findGlossaryDocs(docsDir: string): readonly string[] {
  const dir = join(docsDir, GLOSSARY_DIR);
  if (!isDirectory(dir)) return [];
  return listDocFiles(dir)
    .filter((rel) => !rel.includes('/') && readDoc(join(dir, rel)).kind === 'glossary')
    .map((rel) => `${GLOSSARY_DIR}/${rel}`);
}

/** 退いた節が残る文書の指摘 (GL9)。file は docsPrefix (`docs`) からの相対パス */
export function retiredSectionFindings(docsDir: string, docsPrefix: string): GlossaryFinding[] {
  return listDocFiles(docsDir).flatMap((rel) => {
    const { lines, kind, bodyStart } = readDoc(join(docsDir, rel));
    const retired = RETIRED_SECTIONS.get(kind);
    if (retired === undefined) return [];
    const kinds = classifyLines(lines);
    return lines.flatMap((line, index): GlossaryFinding[] => {
      const isRetired = index >= bodyStart && kinds[index] === 'body' && H2_RE.exec(line)?.[1] === retired;
      if (!isRetired) return [];
      return [{ message: `${kind} の「${retired}」の節は退いた。語と英語識別子は用語集の行に移して節を消す (Igeta の ADR-0020)`, file: `${docsPrefix}/${rel}`, line: index + 1 }];
    });
  });
}

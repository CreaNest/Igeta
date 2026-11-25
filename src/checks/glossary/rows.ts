// 用語集の行の形の検査 (テスト仕様 16 の GL3〜GL5)。形の正しい行だけを、ソースとの突き合わせ (match.ts) へ渡す。

import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { isDirectory } from '../../core/DocFiles.js';
import type { GlossaryRow } from '../../core/Glossary.js';

/** 指摘 1 件。file は repo のルートからの相対パス */
export interface GlossaryFinding {
  readonly message: string;
  readonly file: string;
  readonly line?: number;
}

/** 識別子の形。type = PascalCase (型)、attribute = camelCase (属性)、none = `—` (名前にならない語) */
export type IdentifierForm = 'type' | 'attribute' | 'none';

/** 形の正しい行 */
export interface GlossaryEntry {
  readonly line: number;
  readonly term: string;
  /** バッククォートを外した識別子 */
  readonly identifier: string;
  readonly form: IdentifierForm;
  /** `—` か、まとまりの slug */
  readonly context: string;
}

/** 全体共通・名前にならないことを表すセル */
export const NONE = '—';

const PASCAL_RE = /^[A-Z][A-Za-z0-9]*$/;
const CAMEL_RE = /^[a-z][A-Za-z0-9]*$/;
// まとまりではないフォルダ (全体共通と tasks)
const NOT_CONTEXTS = new Set(['shared', 'tasks']);

const unquote = (cell: string): string => cell.replace(/^`([^`]*)`$/, '$1');

/** 識別子のセルの形。読めなければ空文字 */
function formOf(identifier: string): IdentifierForm | '' {
  if (identifier === NONE) return 'none';
  if (PASCAL_RE.test(identifier)) return 'type';
  return CAMEL_RE.test(identifier) ? 'attribute' : '';
}

/** まとまりの slug の一覧 (`ai/specs/<c>/`・`person/design/<c>/` のフォルダ名。shared・tasks を除く) */
export function contextSlugs(docsDir: string): ReadonlySet<string> {
  const slugs = new Set<string>();
  for (const parent of [join(docsDir, 'ai', 'specs'), join(docsDir, 'person', 'design')]) {
    if (!isDirectory(parent)) continue;
    for (const entry of readdirSync(parent, { withFileTypes: true })) {
      if (entry.isDirectory() && !NOT_CONTEXTS.has(entry.name)) slugs.add(entry.name);
    }
  }
  return slugs;
}

/** 重複の指摘 (GL5)。同じ (用語, まとまり) と、別の用語の同じ (識別子, まとまり) */
function duplicateFindings(entries: readonly GlossaryEntry[], file: string): GlossaryFinding[] {
  const terms = new Set<string>();
  const identifiers = new Map<string, string>();
  const findings: GlossaryFinding[] = [];
  for (const entry of entries) {
    const termKey = `${entry.term}\u0000${entry.context}`;
    if (terms.has(termKey)) findings.push({ message: `用語「${entry.term}」がまとまり ${entry.context} に 2 回ある`, file, line: entry.line });
    terms.add(termKey);
    if (entry.form === 'none') continue;
    const identifierKey = `${entry.identifier}\u0000${entry.context}`;
    const owner = identifiers.get(identifierKey);
    if (owner !== undefined && owner !== entry.term) {
      findings.push({ message: `識別子 \`${entry.identifier}\` が、まとまり ${entry.context} で「${owner}」と「${entry.term}」の 2 つの用語にある`, file, line: entry.line });
    }
    if (owner === undefined) identifiers.set(identifierKey, entry.term);
  }
  return findings;
}

/** 行の形を検査し、形の正しい行と指摘を返す */
export function inspectRows(rows: readonly GlossaryRow[], slugs: ReadonlySet<string>, file: string): { entries: GlossaryEntry[]; findings: GlossaryFinding[] } {
  const entries: GlossaryEntry[] = [];
  const findings: GlossaryFinding[] = [];
  for (const row of rows) {
    const identifier = unquote(row.identifier);
    const form = formOf(identifier);
    const isKnownContext = row.context === NONE || slugs.has(row.context);
    if (form === '') {
      findings.push({ message: `「${row.term}」の英語識別子は、PascalCase・camelCase の 1 語か \`—\` で書く: ${row.identifier === '' ? '(空)' : row.identifier}`, file, line: row.line });
    }
    if (!isKnownContext) {
      findings.push({ message: `「${row.term}」のまとまり ${row.context === '' ? '(空)' : row.context} は、\`—\` か ai/specs・person/design のまとまりのフォルダ名で書く`, file, line: row.line });
    }
    if (form !== '' && isKnownContext) entries.push({ line: row.line, term: row.term, identifier, form, context: row.context });
  }
  return { entries, findings: [...findings, ...duplicateFindings(entries, file)] };
}

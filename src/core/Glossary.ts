// 用語集 (`kind: glossary`) の用語の表を読む。GlossaryCheck (テスト仕様 16 の GL2) と、使わない語の検査が同じ読み方をするよう、
// ここに 1 か所だけ持つ。表の読み方は core/MarkdownTable.ts (コードフェンス・HTML コメント・生成区間の中の表は読まない)。

import { classifyLines } from './LineClassifier.js';
import { findTables } from './MarkdownTable.js';
import type { MarkdownTable } from './MarkdownTable.js';

/** 用語の表の列。この順で並べる (ADR-0020 決定 3) */
export const GLOSSARY_COLUMNS = ['用語', '英語識別子', 'まとまり', '定義', '混同しやすい語'] as const;

/** 用語の表の 1 行。欠けたセルは空文字 */
export interface GlossaryRow {
  /** 1 始まりの行番号 */
  readonly line: number;
  readonly term: string;
  /** 英語識別子のセルそのまま (バッククォートを外す前) */
  readonly identifier: string;
  readonly context: string;
  readonly confusables: string;
}

/** 用語の表。表が無ければ、列は全部欠けている */
export interface GlossaryTable {
  readonly missingColumns: readonly string[];
  readonly rows: readonly GlossaryRow[];
}

const HEADING_RE = /^\s{0,3}#{1,6}\s+(.*)$/;
// 見出しの先頭の番号 (`2.`・`2.1`・`§2`) は除いて「用語」で始まるかを見る
const NUMBERING_RE = /^§?\d+(?:\.\d+)*\.?\s*/;

const isTermHeading = (title: string): boolean => title.replace(NUMBERING_RE, '').startsWith('用語');

/** 「用語」で始まる見出しの下 (次の見出しの手前まで) の最初の表。題の `# 用語集` のように表を持たない見出しは飛ばす */
function findTermTable(lines: readonly string[], from: number): MarkdownTable | undefined {
  const kinds = classifyLines(lines);
  const headings = lines.flatMap((line, index) => {
    const title = HEADING_RE.exec(line)?.[1];
    return index >= from && kinds[index] === 'body' && title !== undefined ? [{ index, title: title.trim() }] : [];
  });
  const tables = findTables(lines, kinds, from);
  for (const [at, heading] of headings.entries()) {
    if (!isTermHeading(heading.title)) continue;
    const end = headings[at + 1]?.index ?? lines.length;
    const table = tables.find((candidate) => candidate.headerLine - 1 > heading.index && candidate.headerLine - 1 < end);
    if (table !== undefined) return table;
  }
  return undefined;
}

/** 用語集の本文 (from は本文の始まり、0 始まり) から用語の表を読む */
export function readGlossaryTable(lines: readonly string[], from: number): GlossaryTable {
  const table = findTermTable(lines, from);
  if (table === undefined) return { missingColumns: [...GLOSSARY_COLUMNS], rows: [] };
  const missingColumns = GLOSSARY_COLUMNS.filter((column) => !table.headers.includes(column));
  const cellOf = (cells: readonly string[], column: (typeof GLOSSARY_COLUMNS)[number]): string => {
    const index = table.headers.indexOf(column);
    return index === -1 ? '' : (cells[index] ?? '');
  };
  const rows = table.rows.map((row) => ({
    line: row.line,
    term: cellOf(row.cells, '用語'),
    identifier: cellOf(row.cells, '英語識別子'),
    context: cellOf(row.cells, 'まとまり'),
    confusables: cellOf(row.cells, '混同しやすい語'),
  }));
  return { missingColumns, rows };
}

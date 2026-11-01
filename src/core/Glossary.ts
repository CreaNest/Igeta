// 用語集 (`kind: glossary`) の用語の表を読む。GlossaryCheck (テスト仕様 16 の GL2) と、使わない語の検査が同じ読み方をするよう、
// ここに 1 か所だけ持つ。表の読み方は core/MarkdownTable.ts (コードフェンス・HTML コメント・生成区間の中の表は読まない)。
//
// 用語集はプロダクトに 1 file で、文脈は列で持つ (ADR-0020 決定 1)。表が分かれていても全部が用語集の行なので、
// 「用語」で始まる見出しの節 (下の小見出しを含む) にある、最初の列が `用語` の表を全部読む。ほかの列名で始まる表
// (使い分けの表・「決めてほしいこと」の表など) は用語の表ではないので読まない。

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

/** 列が欠けた表。line は見出しの行 (1 始まり)。用語の表が 1 つも無いときは 0 */
export interface ColumnProblem {
  readonly line: number;
  readonly missingColumns: readonly string[];
}

/** 用語の表を全部読んだ結果 */
export interface GlossaryTable {
  readonly columnProblems: readonly ColumnProblem[];
  /** 英語識別子とまとまりの列を持つ表の行を、全部合わせたもの */
  readonly rows: readonly GlossaryRow[];
  /** 英語識別子とまとまりの列を持つ表が 1 つでもある (無ければ行の検査を当てない) */
  readonly hasIdentifierTable: boolean;
}

const HEADING_RE = /^\s{0,3}(#{1,6})\s+(.*)$/;
// 見出しの先頭の番号 (`2.`・`2.1`・`2b.`・`§2`) は除いて「用語」で始まるかを見る。題の「用語集」は節ではない
const NUMBERING_RE = /^§?\d+[a-z]?(?:\.\d+[a-z]?)*\.?\s*/;
const TERM_HEADING_RE = /^用語(?!集)/;
const TERM_COLUMN = GLOSSARY_COLUMNS[0];

/** 「用語」の節にある表 (見出しの行の重複を除く)。節は、その見出しから同じか上の階層の次の見出しの手前まで */
function termTables(lines: readonly string[], from: number): MarkdownTable[] {
  const kinds = classifyLines(lines);
  const headings = lines.flatMap((line, index) => {
    const matched = HEADING_RE.exec(line);
    if (index < from || kinds[index] !== 'body' || matched === null) return [];
    return [{ index, level: matched[1]?.length ?? 1, title: (matched[2] ?? '').trim().replace(NUMBERING_RE, '') }];
  });
  const sections = headings.flatMap((heading, at) => {
    if (!TERM_HEADING_RE.test(heading.title)) return [];
    const next = headings.slice(at + 1).find((later) => later.level <= heading.level);
    return [{ start: heading.index, end: next?.index ?? lines.length }];
  });
  return findTables(lines, kinds, from).filter((table) =>
    sections.some((section) => table.headerLine - 1 > section.start && table.headerLine - 1 < section.end),
  );
}

/** 表の行を、列名で用語の行にする */
function rowsOf(table: MarkdownTable): GlossaryRow[] {
  const cellOf = (cells: readonly string[], column: (typeof GLOSSARY_COLUMNS)[number]): string => {
    const index = table.headers.indexOf(column);
    return index === -1 ? '' : (cells[index] ?? '');
  };
  return table.rows.map((row) => ({
    line: row.line,
    term: cellOf(row.cells, '用語'),
    identifier: cellOf(row.cells, '英語識別子'),
    context: cellOf(row.cells, 'まとまり'),
    confusables: cellOf(row.cells, '混同しやすい語'),
  }));
}

/** 用語集の本文 (from は本文の始まり、0 始まり) から用語の表を全部読む */
export function readGlossaryTable(lines: readonly string[], from: number): GlossaryTable {
  const tables = termTables(lines, from).filter((table) => table.headers[0] === TERM_COLUMN);
  if (tables.length === 0) return { columnProblems: [{ line: 0, missingColumns: [...GLOSSARY_COLUMNS] }], rows: [], hasIdentifierTable: false };
  const columnProblems = tables.flatMap((table) => {
    const missingColumns = GLOSSARY_COLUMNS.filter((column) => !table.headers.includes(column));
    return missingColumns.length === 0 ? [] : [{ line: table.headerLine, missingColumns }];
  });
  const identifierTables = tables.filter((table) => table.headers.includes('英語識別子') && table.headers.includes('まとまり'));
  return { columnProblems, rows: identifierTables.flatMap(rowsOf), hasIdentifierTable: identifierTables.length > 0 };
}

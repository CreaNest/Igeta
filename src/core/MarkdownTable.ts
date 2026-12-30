// Markdown の表 (パイプ区切り) を行番号つきで読む共通ロジック。
// 定義の正本は、テスト仕様 03 (docs/ai/specs/shared/tests/03-person-form.md) §0 の「表」:
//   次の行が区切りの行 (`---` の並び) である見出しの行から始まり、空行・見出し・コードフェンスの始まり・HTML コメントの行の
//   手前まで続く行の並び。データの行に、引用・箇条書き・番号つきの項・水平線・HTML の塊の始まりが来ても、表はその手前で終わる
//   (Markdown の描画と同じ。行頭は半角の空白 0〜3 個まで)。コードフェンス・生成区間・HTML コメントの外
//   (core/LineClassifier.ts の分類で body の行だけ)。見出しと区切りの行頭の縦棒は無くてもよい。文章の行と縦棒を省いた行は、
//   途中なら表の行として読む (表の直後に文章を書くときは空行を挟む)。引用 (`>`) の中の表は読まない。
// PersonFormCheck・決定台帳の生成区間・review-sheet が、同じ読み方をするよう、ここに 1 か所だけ持つ。

import type { LineKind } from './LineClassifier.js';

export interface TableRow {
  /** 1 始まりの行番号 */
  readonly line: number;
  /** パイプの間の文字列 (前後の空白を除く)。`\|` は区切りではない。行頭が縦棒でない行は、行全体が 1 つのセル */
  readonly cells: readonly string[];
}

export interface MarkdownTable {
  /** 見出しの行の、1 始まりの行番号 */
  readonly headerLine: number;
  readonly headers: readonly string[];
  /** 見出しと区切りの行を除いた、データの行 */
  readonly rows: readonly TableRow[];
}

/** 見出し (`#`)。表の途中に現れたら、表はそこで終わる */
const HEADING = /^ {0,3}#{1,6}(\s|$)/;
/** 引用 (`>`)。引用の中の表は読まず、表の途中に現れたら表はそこで終わる */
const QUOTE = /^ {0,3}>/;
/** 箇条書きと番号つきの項の始まり。記号の後ろに空白かタブか行末が要る */
const LIST_START = /^ {0,3}(?:[-+*](?:[ \t]|$)|\d{1,9}[.)](?:[ \t]|$))/;
/** 水平線。同じ記号が 3 つ以上で、間と後ろの空白は可 */
const HORIZONTAL_RULE = /^ {0,3}(?:(?:-[ \t]*){3,}|(?:_[ \t]*){3,}|(?:\*[ \t]*){3,})$/;
/** HTML の塊の始まりのうち、処理命令・CDATA・宣言 */
const HTML_SPECIAL_START = /^ {0,3}(?:<\?|<!\[CDATA\[|<![A-Za-z])/;
/** script・pre・style・textarea の開き。これらは `/>` では始まらない */
const HTML_RAW_TEXT_START = /^ {0,3}<(?:script|pre|style|textarea)(?=[ \t>]|$)/i;
const HTML_BLOCK_TAGS = [
  'address', 'article', 'aside', 'base', 'basefont', 'blockquote', 'body', 'caption', 'center', 'col', 'colgroup',
  'dd', 'details', 'dialog', 'dir', 'div', 'dl', 'dt', 'fieldset', 'figcaption', 'figure', 'footer', 'form', 'frame',
  'frameset', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'head', 'header', 'hr', 'html', 'iframe', 'legend', 'li', 'link',
  'main', 'menu', 'menuitem', 'nav', 'noframes', 'ol', 'optgroup', 'option', 'p', 'param', 'search', 'section', 'summary',
  'table', 'tbody', 'td', 'tfoot', 'th', 'thead', 'title', 'tr', 'track', 'ul',
].join('|');
const HTML_BLOCK_TAG_START = new RegExp(`^ {0,3}</?(?:${HTML_BLOCK_TAGS})(?=[ \t>]|/>|$)`, 'i');

const isBlank = (line: string): boolean => line.trim() === '';

/** データの行として読まず、表を終わらせる行 (Markdown の描画に合わせる) */
function isTableEndingLine(line: string): boolean {
  return (
    isBlank(line) ||
    HEADING.test(line) ||
    QUOTE.test(line) ||
    LIST_START.test(line) ||
    HORIZONTAL_RULE.test(line) ||
    HTML_SPECIAL_START.test(line) ||
    HTML_RAW_TEXT_START.test(line) ||
    HTML_BLOCK_TAG_START.test(line)
  );
}

/** 行をセルに分ける。先頭と末尾のパイプは (あれば) 区切りに数えない。`\|` (エスケープしたパイプ) は区切りではない */
export function splitTableRow(line: string): string[] {
  const inner = line.trim().replace(/^\|/, '').replace(/(?<!\\)\|$/, '');
  return inner.split(/(?<!\\)\|/).map((cell) => cell.trim());
}

/**
 * `|---|:--:|` のような、見出しと本体を分ける行か。縦棒が 1 つも無い `---` は、表の区切りではなく、水平線か
 * 見出しの下線 (Markdown でもそう読む)。
 */
const isSeparatorRow = (line: string): boolean => line.includes('|') && splitTableRow(line).every((cell) => /^:?-+:?$/.test(cell));

/**
 * `from` 行 (0 始まり) 以降の本文 (kinds が body の行) から、表を拾う。表の途中にコードフェンス・HTML コメント・生成区間の
 * 行が挟まれば、そこで表は終わる。
 */
export function findTables(lines: readonly string[], kinds: readonly LineKind[], from: number): readonly MarkdownTable[] {
  const tables: MarkdownTable[] = [];
  let i = from;
  while (i < lines.length) {
    const header = lines[i] ?? '';
    const separator = lines[i + 1] ?? '';
    if (
      kinds[i] !== 'body' ||
      kinds[i + 1] !== 'body' ||
      isBlank(header) ||
      HEADING.test(header) ||
      QUOTE.test(header) ||
      !isSeparatorRow(separator)
    ) {
      i += 1;
      continue;
    }
    let end = i + 2;
    while (end < lines.length && kinds[end] === 'body' && !isTableEndingLine(lines[end] ?? '')) end += 1;
    tables.push({
      headerLine: i + 1,
      headers: splitTableRow(header),
      rows: lines.slice(i + 2, end).map((line, offset) => ({ line: i + 3 + offset, cells: splitTableRow(line) })),
    });
    i = end;
  }
  return tables;
}

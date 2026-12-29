// Mermaid の図の取り出し (テスト仕様 08 §0 の D5)。
// PersonFormCheck (D2〜D4) と MermaidCheck (描画確認) が同じ関数を使い、`~~~mermaid`・字下げ 3 つ・小文字の `mermaid` だけ、
// の扱いが両方で同じになる。
//
// 図 = コードフェンスで、info の最初の語が小文字の `mermaid` のもの。フェンスの境界は core/LineClassifier.ts の
// codeFencesOf で読む (test-doc-graph の G14)。他のフェンスの中・引用 (`>`) の中・タブ字下げは図ではない。
// 閉じない図は図ではなく、文書の直下では以降の本文が全部図の中身になる。リストの項目の中では項目の終わりまで。

import { codeFencesOf } from './LineClassifier.js';

/** 取り出した 1 つの図 */
export interface MermaidBlock {
  /** 開きのフェンスの行 (1 始まり) */
  readonly startLine: number;
  readonly closed: boolean;
  /** 図種 (正規化後。`graph` = flowchart、`stateDiagram-v2` = stateDiagram)。読めなければ null。閉じない図は null */
  readonly type: string | null;
  /** 図種の行が無い (中身が空・`%%` の行だけ) ために type が null。設定・指示が閉じない・図種の綴りが違うときは false */
  readonly noTypeLine: boolean;
  /** 「中身」の判定用の行数。図種の行・空行・`%%` の行・設定・指示を除く。閉じない図は 0 */
  readonly contentLines: number;
  /** 図種の行と空行を除いた行数。`%%` の行・設定・指示を含む (D4 の 40 行の警告が使う)。閉じない図は 0 */
  readonly bodyLines: number;
  /** 閉じた図だけ。フェンスの中身 */
  readonly code?: string;
}

const MERMAID_INFO = /^mermaid(\s|$)/;

/** Mermaid の図種の先頭の語 (flowchart・graph・mindmap …)。ここに無い語は「図種を読めない」 */
const KNOWN_TYPES: ReadonlySet<string> = new Set([
  'flowchart',
  'graph',
  'sequenceDiagram',
  'classDiagram',
  'classDiagram-v2',
  'stateDiagram',
  'stateDiagram-v2',
  'erDiagram',
  'journey',
  'gantt',
  'pie',
  'quadrantChart',
  'requirementDiagram',
  'gitGraph',
  'mindmap',
  'timeline',
  'zenuml',
  'sankey-beta',
  'xychart-beta',
  'block-beta',
  'packet-beta',
  'kanban',
  'architecture-beta',
  'radar-beta',
  'treemap-beta',
  'C4Context',
  'C4Container',
  'C4Component',
  'C4Dynamic',
  'C4Deployment',
]);

const NORMALIZED: ReadonlyMap<string, string> = new Map([
  ['graph', 'flowchart'],
  ['stateDiagram-v2', 'stateDiagram'],
]);

interface Parsed {
  readonly type: string | null;
  readonly noTypeLine: boolean;
  readonly contentLines: number;
  readonly bodyLines: number;
}

/** フェンスの中身から、図種・中身の行数・bodyLines を読む */
function parseBody(body: readonly string[]): Parsed {
  let i = 0;
  let typeLine: string | null = null;
  let unterminated = false;
  // 図種の行の手前を飛ばす: 空行・`%%` の行・先頭の `---` から次の `---` までの設定・`%%{` から `}%%` を含む行までの指示
  for (; i < body.length; i += 1) {
    const trimmed = (body[i] ?? '').trim();
    if (trimmed === '' || (trimmed.startsWith('%%') && !trimmed.startsWith('%%{'))) continue;
    if (trimmed.startsWith('%%{')) {
      let end = i;
      while (end < body.length && !(body[end] ?? '').includes('}%%')) end += 1;
      if (end >= body.length) {
        unterminated = true;
        break;
      }
      i = end;
      continue;
    }
    if (trimmed === '---') {
      let end = i + 1;
      while (end < body.length && (body[end] ?? '').trim() !== '---') end += 1;
      if (end >= body.length) {
        unterminated = true;
        break;
      }
      i = end;
      continue;
    }
    typeLine = trimmed;
    break;
  }

  const nonBlank = body.filter((line) => line.trim() !== '').length;
  if (unterminated) return { type: null, noTypeLine: false, contentLines: 0, bodyLines: nonBlank };
  if (typeLine === null) return { type: null, noTypeLine: true, contentLines: 0, bodyLines: nonBlank };

  const word = typeLine.split(/\s+/)[0] ?? '';
  const type = KNOWN_TYPES.has(word) ? (NORMALIZED.get(word) ?? word) : null;

  // 中身: 図種の行より後ろで、空でも `%%` 始まりでもない行 (図種の行より後ろの設定・指示は数えない)
  let contentLines = 0;
  let inDirective = false;
  for (let j = i + 1; j < body.length; j += 1) {
    const trimmed = (body[j] ?? '').trim();
    if (inDirective) {
      if (trimmed.includes('}%%')) inDirective = false;
      continue;
    }
    if (trimmed === '') continue;
    if (trimmed.startsWith('%%{')) {
      inDirective = !trimmed.includes('}%%');
      continue;
    }
    if (trimmed.startsWith('%%')) continue;
    contentLines += 1;
  }
  return { type, noTypeLine: false, contentLines, bodyLines: nonBlank - 1 };
}

/**
 * 図を出現順に返す。`from` は本文の開始行の添字 (0 始まり。frontmatter の次の行。frontmatter が無ければ 0)。
 * フェンスの境界は codeFencesOf で読む。閉じない図の後も読み続ける (リストの項目の終わりで本文に戻ることがある)。
 */
export function extractMermaidBlocks(lines: readonly string[], from: number): readonly MermaidBlock[] {
  const blocks: MermaidBlock[] = [];
  for (const fence of codeFencesOf(lines.slice(from))) {
    if (!MERMAID_INFO.test(fence.info)) continue;
    const startLine = from + fence.start + 1;
    if (!fence.closed) {
      blocks.push({ startLine, closed: false, type: null, noTypeLine: false, contentLines: 0, bodyLines: 0 });
      continue;
    }
    blocks.push({ startLine, closed: true, ...parseBody(fence.body), code: fence.body.join('\n') });
  }
  return blocks;
}

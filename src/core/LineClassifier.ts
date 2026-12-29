// 行の分類 (autogen / html コメント / コードフェンス / 本文) と、本文中の引用・否定・伝聞の判定を
// 1 か所に集約する。コードフェンスの境界は CommonMark のとおりに読む (仕様 04 の G14)。
//
// 以前は同じ判定を DocTemplateCheck (checkIds / checkQualifiedIds / checkDecisionAttribution /
// checkAcceptedGate)・DocGraphCheck (collectTentativeMarks)・ReviewSheetModule
// (findTableRow / findDecisionRows) がそれぞれ個別に (makeAutogenTracker・makeCommentTracker・
// makeFenceTracker・isQuotedAt 等を検査ごとに違う組み合わせで) 実装していたため、除外の範囲が
// 検査ごとに食い違っていた (code-reviewer 実バグ #1/#2/#3/#4/#5/#6 系列)。ここに 1 か所だけ持ち、
// 全部同じ classifyLines / hasLiveOccurrence / hasLiveMatch を使う。

import MarkdownIt from 'markdown-it';

export type LineKind = 'autogen' | 'html-comment' | 'code-fence' | 'body';

// HTML を無効にするのは、HTML コメントの中のフェンスを今までどおりフェンスと読むため。
const markdown = new MarkdownIt('commonmark', { html: false, maxNesting: 100 });
markdown.core.ruler.enableOnly(['normalize', 'block']);

export interface CodeFence {
  /** 開きの行 (0 始まり) */
  readonly start: number;
  /** フェンスの最後の行の次 (0 始まり) */
  readonly endExclusive: number;
  /** 開きの行の記号の後ろの文 */
  readonly info: string;
  readonly closed: boolean;
  /** 中身の行。リストの中では、項目の字下げを引いた物 */
  readonly body: readonly string[];
}

/** token.content を行に分ける。末尾の改行は行の終わりであって、さらに空の行がある意味ではない */
function contentLinesOf(content: string): readonly string[] {
  const lines = content.split('\n');
  if (lines[lines.length - 1] === '') lines.pop();
  return lines;
}

/** 文書とリストの項目の中のコードフェンスを出現順に返す。引用の中は返さない */
export function codeFencesOf(lines: readonly string[]): readonly CodeFence[] {
  // markdown-it は単独の CR も改行と数えるため、残すと後ろの行の番号がずれる
  const source = lines.map((line) => line.replaceAll('\r', '')).join('\n');
  const fences: CodeFence[] = [];
  let blockquoteDepth = 0;
  for (const token of markdown.parse(source, {})) {
    if (token.type === 'blockquote_open') {
      blockquoteDepth += 1;
      continue;
    }
    if (token.type === 'blockquote_close') {
      blockquoteDepth = Math.max(0, blockquoteDepth - 1);
      continue;
    }
    if (token.type !== 'fence' || blockquoteDepth > 0 || token.map === null) continue;
    const [start, end] = token.map;
    const body = contentLinesOf(token.content);
    // 行数で決める。字下げ 4 つの ``` は閉じに見えても中身なので、最後の行の文字では決められない
    const closed = body.length === end - start - 2;
    fences.push({ start, endExclusive: end, info: token.info.trim(), closed, body });
  }
  return fences;
}

/**
 * 各行を 4 種類に分類する。複数行にまたがる区間 (コードフェンス・HTML コメント・AUTOGEN) は
 * ここで状態を追う。コードフェンスの境界は CommonMark のとおりに読む (仕様 04 の G14)。
 * 3 種類のトグルは必ず全部その行に通してから判定する — AUTOGEN の開始/終了
 * マーカーは単行の HTML コメントでもあるため、どれかを先に確定させて次に進むと、他のトグルが
 * その行を見られず区間の状態が更新されない (code-reviewer 実バグ #1 で見つかった相互作用)。
 * 優先順位: コードフェンス > AUTOGEN > HTML コメント > 本文 (フェンス内の AUTOGEN/コメント風の
 * 例示は例示であって本物の区間ではない)。
 */
export function classifyLines(lines: readonly string[]): readonly LineKind[] {
  return scanLines(lines).map((scanned) => scanned.kind);
}

/** 行の分類と、その行の頭で HTML コメントが開いていたか。classifyLines と bodyTextOf が同じ状態を使うための 1 回の走査 */
function scanLines(lines: readonly string[]): readonly { readonly kind: LineKind; readonly isCommentOpenAtStart: boolean }[] {
  const fencedLines = new Set<number>();
  for (const fence of codeFencesOf(lines)) {
    for (let line = fence.start; line < fence.endExclusive; line += 1) fencedLines.add(line);
  }
  let inAutogen = false;
  let inComment = false;
  return lines.map((rawLine, index) => {
    const isCommentOpenAtStart = inComment;
    return { kind: classifyOne(rawLine ?? '', index), isCommentOpenAtStart };
  });

  function classifyOne(line: string, index: number): LineKind {
    const fenced = fencedLines.has(index);
    // フェンス内はリテラルなテキスト。AUTOGEN/コメント風の例示がフェンス内にあっても、
    // それは例示であって本物の区間ではないので inAutogen/inComment の状態を更新しない。
    if (fenced) return 'code-fence';

    let autogen: boolean;
    if (/<!--\s*AUTOGEN[A-Za-z:-]*:start/.test(line)) {
      inAutogen = true;
      autogen = true;
    } else if (/<!--\s*AUTOGEN[A-Za-z:-]*:end/.test(line)) {
      inAutogen = false;
      autogen = true;
    } else {
      autogen = inAutogen;
    }

    // AUTOGEN・HTML コメントの 2 つは必ず両方この行に通してから判定する。AUTOGEN の開始/終了
    // マーカーは単行の HTML コメントでもあるため、どちらかを先に確定させて次に進むと、他方が
    // この行を見られず区間の状態が更新されない (code-reviewer 実バグ #1 で見つかった相互作用)。
    let commented: boolean;
    if (inComment) {
      commented = true;
      if (line.includes('-->')) inComment = false;
    } else {
      const startIdx = line.indexOf('<!--');
      if (startIdx === -1) {
        commented = false;
      } else {
        commented = true;
        if (line.indexOf('-->', startIdx + 4) === -1) inComment = true;
      }
    }

    if (autogen) return 'autogen';
    if (commented) return 'html-comment';
    return 'body';
  }
}

/**
 * 各行のうち本文として読む部分を返す (コードフェンスと AUTOGEN の行は空)。classifyLines は行を丸ごと
 * html-comment にするので、`- [x] T001 済 <!-- 理由` のように行の途中で開くコメントの前や、`終わり --> <!-- 例`
 * の `-->` と `<!--` の間を読めない。区間とコメントの状態は classifyLines と同じ走査 (scanLines) から取り、
 * コメントの行だけ、閉じる前と開いた後を削る。
 */
export function bodyTextOf(lines: readonly string[]): readonly string[] {
  return scanLines(lines).map(({ kind, isCommentOpenAtStart }, index) => {
    if (kind === 'code-fence' || kind === 'autogen') return '';
    let rest = lines[index] ?? '';
    if (isCommentOpenAtStart) {
      const closeIndex = rest.indexOf('-->');
      if (closeIndex === -1) return '';
      rest = rest.slice(closeIndex + '-->'.length);
    }
    const withoutClosed = rest.replace(/<!--[\s\S]*?-->/g, '');
    const openIndex = withoutClosed.indexOf('<!--');
    return openIndex === -1 ? withoutClosed : withoutClosed.slice(0, openIndex);
  });
}

// --- 本文中の引用・否定・伝聞 (code-reviewer B2 / round 3 C2) ---
// 「」『』内に完全に収まる語は引用 (置き換え前の表記の引用・訂正の記録) であって現在の主張ではない。
// 語の直後の否定・伝聞は「そう主張していない」ことの表明なので除外する。
const NEGATION_TAIL_RE = /^(ではな(い|かった)|でな(い|かった)|していな(い|かった)|しなかった|せず)/;
const HEARSAY_TAIL_RE = /^.{0,4}と(書かれてい|書いてあっ|記載されてい|言われてい)/;

/** index が「」『』の対で開いた引用の内側かどうか (深さ 1 以上)。 */
export function isQuotedAt(line: string, index: number): boolean {
  let depth = 0;
  for (let i = 0; i < index; i += 1) {
    const ch = line[i];
    if (ch === '「' || ch === '『') depth += 1;
    else if (ch === '」' || ch === '』') depth = Math.max(0, depth - 1);
  }
  return depth > 0;
}

/** keywordEnd 直後が否定・伝聞の言い回しなら true (主張ではないので除外する)。 */
export function isNegatedOrHearsayAfter(line: string, keywordEnd: number): boolean {
  const tail = line.slice(keywordEnd, keywordEnd + 16);
  return NEGATION_TAIL_RE.test(tail) || HEARSAY_TAIL_RE.test(tail);
}

/**
 * 行内でキーワード (「仮置き」等の固定文字列) が「主張として有効」に出現するか。
 * 引用・否定・伝聞でない出現が 1 件でもあれば true。行内の**全出現**を独立に判定する
 * (round 3 C2: 否定の decoy を先に置いても後続の本物の主張を見逃さない)。
 * 呼び出し側は classifyLines の結果が `body` の行だけにこれを適用する
 * (AUTOGEN・HTML コメント・コードフェンスは別レイヤの除外)。
 */
export function hasLiveOccurrence(line: string, keyword: string): boolean {
  let from = 0;
  for (;;) {
    const index = line.indexOf(keyword, from);
    if (index === -1) return false;
    if (!isQuotedAt(line, index) && !isNegatedOrHearsayAfter(line, index + keyword.length)) return true;
    from = index + keyword.length;
  }
}

/** 正規表現パターン版 (決定帰属の「CEO が決定」等)。行内の全出現を独立に判定する。 */
export function hasLiveMatch(line: string, patterns: readonly RegExp[]): boolean {
  for (const pattern of patterns) {
    const flags = pattern.flags.includes('g') ? pattern.flags : `${pattern.flags}g`;
    const global = new RegExp(pattern.source, flags);
    for (const matched of line.matchAll(global)) {
      const index = matched.index;
      if (index === undefined) continue;
      if (!isQuotedAt(line, index) && !isNegatedOrHearsayAfter(line, index + matched[0].length)) return true;
    }
  }
  return false;
}

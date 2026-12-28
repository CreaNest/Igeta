// ai/ の文書の見出しが、未決の節かを判定する。
// 「保留」は業務の状態の名前にも使うので、部分一致では状態の説明を誤って落とす。
// そのため「保留」だけは、節の題の形の時だけ未決とみなす。

const CLOSING_HASHES_RE = /\s*#+\s*$/;
const BACKTICK_RE = /`/g;
const ASTERISK_RE = /\*/g;
const EMPHASIS_UNDERSCORE_RE = /(?<![A-Za-z0-9])_+|_+(?![A-Za-z0-9])/g;
const LEADING_NUMBER_RE = /^\s*(?:\d+\.\d+(?:\.\d+)*[.)]?|\d+[.)]|[(（][A-Za-z0-9]+[)）]|§\s*\d+(?:\.\d+)*|第\d+[章節条])\s+/;

const ANYWHERE_UNDECIDED_RE = /未決(?!済)|未確定|要確認|宿題|(?<![A-Za-z])(?:tbd|todo)s?(?![A-Za-z])/i;
const HOLD_ROOT_RE = /^保留(?:中)?/;
const HALF_WIDTH_PAREN_NOTE_RE = /^\((.*)\)$/;
const FULL_WIDTH_PAREN_NOTE_RE = /^（(.*)）$/;
const COLON_NOTE_RE = /^[:：]\s*(.*)$/;
const STATE_IDENTIFIER_RE = /^[a-z0-9_]+$/;
const TRAILING_PAREN_RE = /\s*(?:\([^()]*\)|（[^（）]*）)\s*$/;
const HOLD_TOPIC_RE = /保留(?:中|にした|している)?の?(?:事項|項目|論点|課題|一覧|リスト|点|件)$/;

/** 強調・末尾の #・頭の番号を外す。識別子の中の _ は強調ではないので残す */
function normalizeHeading(heading: string): string {
  let text = heading.trim().replace(CLOSING_HASHES_RE, '').trim();
  text = text.replace(BACKTICK_RE, '').replace(ASTERISK_RE, '').replace(EMPHASIS_UNDERSCORE_RE, '');
  for (;;) {
    const withoutNumber = text.replace(LEADING_NUMBER_RE, '');
    if (withoutNumber === text) return text.trim();
    text = withoutNumber.trimStart();
  }
}

/** 「保留」単独の題に付く補足。補足が無いときは空文字、題の形でないときは null */
function holdNote(title: string): string | null {
  const root = HOLD_ROOT_RE.exec(title)?.[0];
  if (root === undefined) return null;
  const rest = title.slice(root.length).trim();
  if (rest === '') return '';
  const parenNote = HALF_WIDTH_PAREN_NOTE_RE.exec(rest)?.[1] ?? FULL_WIDTH_PAREN_NOTE_RE.exec(rest)?.[1];
  if (parenNote !== undefined) return parenNote.trim();
  const colonNote = COLON_NOTE_RE.exec(rest)?.[1];
  return colonNote === undefined ? null : colonNote.trim();
}

function isHoldTitle(title: string): boolean {
  const note = holdNote(title);
  return note !== null && !STATE_IDENTIFIER_RE.test(note);
}

function isHoldTopic(title: string): boolean {
  return HOLD_TOPIC_RE.test(title.replace(TRAILING_PAREN_RE, '').trimEnd());
}

/** 見出しの文 (頭の # と空白を除いたもの) が未決の節か */
export function isUndecidedHeading(heading: string): boolean {
  const title = normalizeHeading(heading);
  return ANYWHERE_UNDECIDED_RE.test(title) || isHoldTitle(title) || isHoldTopic(title);
}

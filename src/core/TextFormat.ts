/** 文書ファイルの書き方。生成物を差し替えるときに、既存の見た目を保つために使う */
export interface TextFormat {
  /** 先頭に BOM (U+FEFF) があるか */
  readonly bom: boolean;
  /** 最初に出る改行の種類。改行が無ければ LF */
  readonly newline: '\n' | '\r\n';
}

/** parseText が返す、LF にそろえた本文と元の書き方 */
export interface ParsedText {
  readonly text: string;
  readonly format: TextFormat;
}

/**
 * 先頭の BOM を 1 つ外し、CRLF を LF にそろえて返す。単独の CR は本文として残す。
 * 改行の種類は最初に出る LF で決め、その直前の CR の有無を見る。
 */
export function parseText(raw: string): ParsedText {
  const bom = raw.charCodeAt(0) === 0xfeff;
  const withoutBom = bom ? raw.slice(1) : raw;
  const firstLf = withoutBom.indexOf('\n');
  const newline = firstLf > 0 && withoutBom[firstLf - 1] === '\r' ? '\r\n' : '\n';
  return {
    text: withoutBom.replace(/\r\n/g, '\n'),
    format: { bom, newline },
  };
}

/** LF の本文を、format の改行と BOM に戻す */
export function formatText(text: string, format: TextFormat): string {
  const body = format.newline === '\n' ? text : text.replace(/\n/g, '\r\n');
  return `${format.bom ? '\ufeff' : ''}${body}`;
}

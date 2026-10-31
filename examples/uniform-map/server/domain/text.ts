/** 前後の空白 (全角を含む) を除いた文字列。文字列でなければ空 */
export function trimmed(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

/** 文字数 (サロゲートペアを 1 文字と数える) */
export function length(value: string): number {
  return [...value].length;
}

/** 0 以上の整数として読めるか。"12980" や 12980 は可、"12980.5"・"-1"・"" は不可 */
export function parseNonNegativeInt(value: unknown): number | null {
  if (typeof value === 'number') return Number.isInteger(value) && value >= 0 ? value : null;
  if (typeof value === 'string' && /^\d+$/.test(value.trim())) return Number(value.trim());
  return null;
}

export type Validated<T> = { ok: true; value: T } | { ok: false; errors: Record<string, string> };

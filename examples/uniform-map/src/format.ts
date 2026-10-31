import type { Rating } from '../shared/types';

const JST_OFFSET_MS = 9 * 60 * 60_000;

/** ISO 日時または YYYY-MM-DD を、日本時間の YYYY/MM/DD にする */
export function formatDate(value: string): string {
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : new Date(Date.parse(value) + JST_OFFSET_MS).toISOString().slice(0, 10);
  return date.replaceAll('-', '/');
}

export function formatPrice(price: number): string {
  return `¥${price.toLocaleString('ja-JP')}（税込）`;
}

export function formatAverage(rating: Rating): string {
  return `★${(rating.average ?? 0).toFixed(1)}`;
}

/** リストとポップアップの評価。0 件は「レビューなし」 */
export function formatRatingShort(rating: Rating): string {
  return rating.count === 0 ? 'レビューなし' : `${formatAverage(rating)} (${rating.count}件)`;
}

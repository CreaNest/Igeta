import type { ReviewSort } from '../../shared/types.js';
import type { ReviewRecord } from '../store.js';
import { length, trimmed, type Validated } from './text.js';

export const NICKNAME_MAX = 20;
export const BODY_MIN = 10;
export const BODY_MAX = 1000;
export const REVIEW_PAGE_SIZE = 10;
export const RATE_LIMIT_MS = 24 * 60 * 60_000;
export const HIDE_THRESHOLD = 3;

export type ReviewInput = { nickname: string; rating: number; body: string };

/** 全項目をまとめて検証する。文言は画面にそのまま出す */
export function validateReviewInput(raw: Record<string, unknown>): Validated<ReviewInput> {
  const errors: Record<string, string> = {};
  const nickname = trimmed(raw.nickname);
  const body = trimmed(raw.body);
  const rating = Number(raw.rating);

  if (nickname === '') errors.nickname = 'ニックネームを入力してください';
  else if (length(nickname) > NICKNAME_MAX) errors.nickname = 'ニックネームは20文字以内で入力してください';
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) errors.rating = '評価を選択してください';
  if (length(body) < BODY_MIN) errors.body = '本文は10文字以上で入力してください';
  else if (length(body) > BODY_MAX) errors.body = '本文は1000文字以内で入力してください';

  return Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true, value: { nickname, rating, body } };
}

/** 同じニックネームで同じ店舗に、24 時間未満のレビューがあるか。ちょうど 24 時間前は可 */
export function isRateLimited(reviews: Iterable<ReviewRecord>, shopId: string, nickname: string, now: Date): boolean {
  for (const review of reviews) {
    if (review.shopId !== shopId || review.nickname !== nickname) continue;
    if (Date.parse(review.createdAt) > now.getTime() - RATE_LIMIT_MS) return true;
  }
  return false;
}

/** 新しい順が既定。評価順は同じ評価なら新しい順 */
export function sortReviews<T extends Pick<ReviewRecord, 'rating' | 'createdAt'>>(reviews: T[], sort: ReviewSort): T[] {
  const newer = (a: T, b: T) => Date.parse(b.createdAt) - Date.parse(a.createdAt);
  const byRating = { new: () => 0, high: (a: T, b: T) => b.rating - a.rating, low: (a: T, b: T) => a.rating - b.rating }[sort];
  return [...reviews].sort((a, b) => byRating(a, b) || newer(a, b));
}

export function parseReviewSort(value: string | undefined): ReviewSort {
  return value === 'high' || value === 'low' ? value : 'new';
}

/** 通報を 1 件足す。3 件に達したら自動で非表示にする */
export function applyReport(review: ReviewRecord): ReviewRecord {
  const reportCount = review.reportCount + 1;
  const status = review.status === 'public' && reportCount >= HIDE_THRESHOLD ? 'hidden_report' : review.status;
  return { ...review, reportCount, status };
}

/** 運営管理: 通報数の降順、同じなら新しい順 */
export function sortForAdmin<T extends Pick<ReviewRecord, 'reportCount' | 'createdAt'>>(reviews: T[]): T[] {
  return [...reviews].sort((a, b) => b.reportCount - a.reportCount || Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

import { describe, expect, it } from 'vitest';
import { applyReport, isRateLimited, sortForAdmin, sortReviews, validateReviewInput } from '../../server/domain/reviews';
import type { ReviewRecord } from '../../server/store';

const now = new Date('2026-10-31T12:00:00Z');
const review = (overrides: Partial<ReviewRecord>): ReviewRecord => ({
  id: 'r1',
  shopId: 's1',
  nickname: 'ユニ好き太郎',
  rating: 3,
  body: '品揃えが豊富でした。',
  createdAt: now.toISOString(),
  reportCount: 0,
  status: 'public',
  ...overrides,
});
const minutesBefore = (m: number) => new Date(now.getTime() - m * 60_000).toISOString();

describe('レビューの検証 (FN_2 Rule 1.1.1)', () => {
  const valid = { nickname: 'ユニ好き太郎', rating: 4, body: 'あ'.repeat(10) };

  it('全項目が空なら 3 つのエラー', () => {
    const result = validateReviewInput({});
    expect(result.ok).toBe(false);
    expect(!result.ok && result.errors).toEqual({
      nickname: 'ニックネームを入力してください',
      rating: '評価を選択してください',
      body: '本文は10文字以上で入力してください',
    });
  });
  it('ニックネーム 20 文字・本文 10 文字は可', () => expect(validateReviewInput({ ...valid, nickname: 'あ'.repeat(20) }).ok).toBe(true));
  it('ニックネーム 21 文字は不可', () =>
    expect(validateReviewInput({ ...valid, nickname: 'あ'.repeat(21) })).toMatchObject({ errors: { nickname: 'ニックネームは20文字以内で入力してください' } }));
  it('本文 9 文字は不可', () => expect(validateReviewInput({ ...valid, body: 'あ'.repeat(9) }).ok).toBe(false));
  it('本文 1000 文字は可、1001 文字は不可', () => {
    expect(validateReviewInput({ ...valid, body: 'あ'.repeat(1000) }).ok).toBe(true);
    expect(validateReviewInput({ ...valid, body: 'あ'.repeat(1001) })).toMatchObject({ errors: { body: '本文は1000文字以内で入力してください' } });
  });
  it('前後の空白 (全角を含む) を除いて数える', () => expect(validateReviewInput({ ...valid, body: `　${'あ'.repeat(9)}　` }).ok).toBe(false));
  it('評価 0 と 6 は不可', () => {
    expect(validateReviewInput({ ...valid, rating: 0 }).ok).toBe(false);
    expect(validateReviewInput({ ...valid, rating: 6 }).ok).toBe(false);
  });
});

describe('連投の制限 (FN_2 Rule 1.1.2)', () => {
  it('23 時間 59 分前の投稿があれば不可', () =>
    expect(isRateLimited([review({ createdAt: minutesBefore(24 * 60 - 1) })], 's1', 'ユニ好き太郎', now)).toBe(true));
  it('ちょうど 24 時間前なら可', () => expect(isRateLimited([review({ createdAt: minutesBefore(24 * 60) })], 's1', 'ユニ好き太郎', now)).toBe(false));
  it('別の店舗なら可', () => expect(isRateLimited([review({ shopId: 's2' })], 's1', 'ユニ好き太郎', now)).toBe(false));
  it('別のニックネームなら可', () => expect(isRateLimited([review({ nickname: '別の人' })], 's1', 'ユニ好き太郎', now)).toBe(false));
});

describe('並び順 (FN_2 Rule 2.1.1・FN_4 Rule 2.1.2)', () => {
  const a = review({ id: 'A', rating: 3, createdAt: minutesBefore(3 * 1440) });
  const b = review({ id: 'B', rating: 5, createdAt: minutesBefore(2 * 1440) });
  const c = review({ id: 'C', rating: 3, createdAt: minutesBefore(1440) });
  const ids = (list: ReviewRecord[]) => list.map((r) => r.id);

  it('新しい順', () => expect(ids(sortReviews([a, b, c], 'new'))).toEqual(['C', 'B', 'A']));
  it('評価の高い順 (同じなら新しい順)', () => expect(ids(sortReviews([a, b, c], 'high'))).toEqual(['B', 'C', 'A']));
  it('評価の低い順 (同じなら新しい順)', () => expect(ids(sortReviews([a, b, c], 'low'))).toEqual(['C', 'A', 'B']));
  it('運営管理は通報数の多い順、同じなら新しい順', () =>
    expect(ids(sortForAdmin([{ ...a, reportCount: 1 }, { ...b, reportCount: 2 }, { ...c, reportCount: 1 }]))).toEqual(['B', 'C', 'A']));
});

describe('通報 (FN_2 Rule 3.1.2)', () => {
  it('2 件目では公開中のまま', () => expect(applyReport(review({ reportCount: 1 }))).toMatchObject({ reportCount: 2, status: 'public' }));
  it('3 件目で非表示（通報）', () => expect(applyReport(review({ reportCount: 2 }))).toMatchObject({ reportCount: 3, status: 'hidden_report' }));
  it('運営が非表示にしたものは状態を変えない', () =>
    expect(applyReport(review({ reportCount: 5, status: 'hidden_admin' }))).toMatchObject({ status: 'hidden_admin' }));
});

import { describe, expect, it } from 'vitest';
import { daysBetween, jstDate } from '../../server/clock';
import { needsCheck, parseListingFilter, sortListings, validateListingInput } from '../../server/domain/listings';

describe('販売状況要確認 (FN_3 Rule 2.1.1)', () => {
  it('0 日・30 日は付けない', () => {
    expect(needsCheck(0)).toBe(false);
    expect(needsCheck(30)).toBe(false);
  });
  it('31 日で付ける', () => expect(needsCheck(31)).toBe(true));
  it('経過日数は日本時間の日付で数える', () => {
    // UTC では 10/31 15:00 だが、日本時間では 11/1 0:00
    expect(jstDate(new Date('2026-10-31T15:00:00Z'))).toBe('2026-11-01');
    expect(daysBetween('2026-10-01', '2026-11-01')).toBe(31);
  });
});

describe('絞り込みの価格 (FN_3 Rule 1.2.2)', () => {
  it('空欄は条件なし', () => expect(parseListingFilter({ min: '', max: '' })).toMatchObject({ ok: true, value: { min: null, max: null } }));
  it('下限 = 上限は可', () => expect(parseListingFilter({ min: '12980', max: '12980' }).ok).toBe(true));
  it('0 と 1,000,000 は可', () => expect(parseListingFilter({ min: '0', max: '1000000' }).ok).toBe(true));
  it('1,000,001 は範囲外', () =>
    expect(parseListingFilter({ max: '1000001' })).toEqual({ ok: false, errors: { price: '価格は0〜1,000,000の整数で入力してください' } }));
  it('負数・小数は範囲外', () => {
    expect(parseListingFilter({ min: '-1' }).ok).toBe(false);
    expect(parseListingFilter({ min: '1.5' }).ok).toBe(false);
  });
  it('下限 > 上限', () =>
    expect(parseListingFilter({ min: '15000', max: '10000' })).toEqual({ ok: false, errors: { price: '価格の下限は上限以下にしてください' } }));
});

describe('並び順 (FN_3 Rule 1.2.3)', () => {
  const l = (price: number, daysAgo: number) => ({ price, createdAt: new Date(Date.UTC(2026, 9, 31 - daysAgo)).toISOString() });
  const items = [l(12980, 3), l(9800, 2), l(15400, 1)];
  const prices = (list: Array<{ price: number }>) => list.map((x) => x.price);
  it('新着順', () => expect(prices(sortListings(items, 'new'))).toEqual([15400, 9800, 12980]));
  it('価格の安い順', () => expect(prices(sortListings(items, 'price_asc'))).toEqual([9800, 12980, 15400]));
  it('価格の高い順', () => expect(prices(sortListings(items, 'price_desc'))).toEqual([15400, 12980, 9800]));
});

describe('通販リンクの登録 (FN_4 Rule 3.1.1・3.1.2)', () => {
  const context = { uniformIds: ['u1'], shopIds: ['s1'] };
  const valid = { uniformId: 'u1', siteName: 'ユニフォームストアA', url: 'https://store-a.example.com/items/1', price: '12980' };

  it('正しい入力', () => expect(validateListingInput(valid, context)).toMatchObject({ ok: true, value: { price: 12980, shopId: null } }));
  it('空なら 4 つのエラー', () => {
    const result = validateListingInput({}, context);
    expect(!result.ok && Object.keys(result.errors).sort()).toEqual(['price', 'siteName', 'uniformId', 'url']);
  });
  it('http は不可', () => expect(validateListingInput({ ...valid, url: 'http://store-a.example.com/items/1' }, context).ok).toBe(false));
  it('販売サイト名 50 文字は可、51 文字は不可', () => {
    expect(validateListingInput({ ...valid, siteName: 'あ'.repeat(50) }, context).ok).toBe(true);
    expect(validateListingInput({ ...valid, siteName: 'あ'.repeat(51) }, context).ok).toBe(false);
  });
  it.each([
    ['0', false],
    ['1', true],
    ['1000000', true],
    ['1000001', false],
    ['12980.5', false],
  ])('価格 %s', (price, ok) => expect(validateListingInput({ ...valid, price }, context).ok).toBe(ok));
});

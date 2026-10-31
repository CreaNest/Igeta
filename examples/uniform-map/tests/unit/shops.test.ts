import { describe, expect, it } from 'vitest';
import { isDuplicateShop, matchesShop, parseShopQuery, validateShopInput } from '../../server/domain/shops';
import type { ShopRecord } from '../../server/store';

const shop: ShopRecord = {
  id: 's1',
  name: '横浜スタジアムショップ',
  prefCode: 14,
  address: '横浜市中央1-1-1',
  lat: 35.4,
  lng: 139.6,
  hours: null,
  phone: null,
  teamIds: ['t04'],
  uniformIds: [],
  createdAt: '2026-10-31T00:00:00Z',
};
const names = { prefName: '神奈川県', teamNames: ['横浜マリンフォース'] };

describe('店舗の検索 (FN_1 Rule 2.1.1・2.1.2・2.2.1)', () => {
  it('範囲外の都道府県コード・存在しないチームは条件なし', () =>
    expect(parseShopQuery({ pref: '48', team: 'x' }, ['t04'])).toEqual({ q: '', pref: null, team: null }));
  it('キーワードは前後の空白 (全角) を除く', () => expect(parseShopQuery({ q: '　札幌　' }, []).q).toBe('札幌'));
  it('店舗名・住所・都道府県名・チーム名に部分一致', () => {
    for (const q of ['スタジアム', '中央1', '神奈川', 'マリン']) expect(matchesShop(shop, { q, pref: null, team: null }, names)).toBe(true);
  });
  it('条件は AND', () => {
    expect(matchesShop(shop, { q: 'ショップ', pref: 14, team: 't04' }, names)).toBe(true);
    expect(matchesShop(shop, { q: 'ショップ', pref: 13, team: 't04' }, names)).toBe(false);
    expect(matchesShop(shop, { q: 'ショップ', pref: 14, team: 't03' }, names)).toBe(false);
  });
});

describe('店舗登録の検証 (FN_4 Rule 4.1.1・4.1.2)', () => {
  const context = { prefCodes: [1, 13, 47], teamIds: ['t04'] };
  const valid = { name: '金沢ユニフォームラボ', prefCode: 13, address: '金沢市広坂9-9-9', lat: '36.56', lng: '136.65' };

  it('正しい入力', () => expect(validateShopInput(valid, context).ok).toBe(true));
  it.each([
    ['46.0', '154.0', true],
    ['20.0', '122.0', true],
    ['46.1', '141.35', false],
    ['26.2', '121.9', false],
    ['', '', false],
  ])('緯度 %s・経度 %s', (lat, lng, ok) => expect(validateShopInput({ ...valid, lat, lng }, context).ok).toBe(ok));
  it('空なら 4 つのエラー', () => {
    const result = validateShopInput({}, context);
    expect(!result.ok && Object.keys(result.errors).sort()).toEqual(['address', 'location', 'name', 'prefCode']);
  });
  it('住所 101 文字・営業時間 51 文字は不可', () => {
    const result = validateShopInput({ ...valid, address: 'あ'.repeat(101), hours: 'あ'.repeat(51) }, context);
    expect(!result.ok && result.errors).toMatchObject({ address: '住所は100文字以内で入力してください', hours: '営業時間は50文字以内で入力してください' });
  });
  it('同じ店舗名・都道府県・住所は重複', () => {
    const input = { name: shop.name, prefCode: 14, address: shop.address, lat: 35, lng: 139, hours: null, phone: null, teamIds: [] };
    expect(isDuplicateShop(input, [shop])).toBe(true);
    expect(isDuplicateShop({ ...input, prefCode: 13 }, [shop])).toBe(false);
  });
});

import type { ShopRecord } from '../store.js';
import { length, trimmed, type Validated } from './text.js';

export const KEYWORD_MAX = 50;
export const SHOP_NAME_MAX = 50;
export const ADDRESS_MAX = 100;
export const OPTIONAL_TEXT_MAX = 50;
export const LAT_RANGE = [20.0, 46.0] as const;
export const LNG_RANGE = [122.0, 154.0] as const;

export type ShopQuery = { q: string; pref: number | null; team: string | null };

/** URL の条件を読む。範囲外の都道府県コード・存在しないチームは「すべて」と扱う */
export function parseShopQuery(
  raw: { q?: string; pref?: string; team?: string },
  teamIds: string[],
): ShopQuery {
  const pref = Number(raw.pref);
  return {
    q: trimmed(raw.q),
    pref: Number.isInteger(pref) && pref >= 1 && pref <= 47 ? pref : null,
    team: raw.team && teamIds.includes(raw.team) ? raw.team : null,
  };
}

/** 3 条件の AND。キーワードは店舗名・住所 (都道府県名を含む)・取扱チーム名のどれかに部分一致 */
export function matchesShop(
  shop: ShopRecord,
  query: ShopQuery,
  names: { prefName: string; teamNames: string[] },
): boolean {
  if (query.pref !== null && shop.prefCode !== query.pref) return false;
  if (query.team !== null && !shop.teamIds.includes(query.team)) return false;
  if (query.q === '') return true;
  const haystack = [shop.name, `${names.prefName}${shop.address}`, ...names.teamNames];
  return haystack.some((text) => text.includes(query.q));
}

/** 都道府県コードの昇順、同じ都道府県内は店舗名の昇順 */
export function compareShops(a: ShopRecord, b: ShopRecord): number {
  return a.prefCode - b.prefCode || a.name.localeCompare(b.name, 'ja');
}

export type ShopInput = Omit<ShopRecord, 'id' | 'createdAt' | 'uniformIds'>;

export function validateShopInput(
  raw: Record<string, unknown>,
  context: { prefCodes: number[]; teamIds: string[] },
): Validated<ShopInput> {
  const errors: Record<string, string> = {};
  const name = trimmed(raw.name);
  const address = trimmed(raw.address);
  const hours = trimmed(raw.hours);
  const phone = trimmed(raw.phone);
  const prefCode = Number(raw.prefCode);
  const lat = toNumber(raw.lat);
  const lng = toNumber(raw.lng);

  if (name === '') errors.name = '店舗名を入力してください';
  else if (length(name) > SHOP_NAME_MAX) errors.name = '店舗名は50文字以内で入力してください';
  if (!context.prefCodes.includes(prefCode)) errors.prefCode = '都道府県を選択してください';
  if (address === '') errors.address = '住所を入力してください';
  else if (length(address) > ADDRESS_MAX) errors.address = '住所は100文字以内で入力してください';
  if (!inRange(lat, LAT_RANGE) || !inRange(lng, LNG_RANGE)) errors.location = '日本国内の緯度経度を入力してください';
  if (length(hours) > OPTIONAL_TEXT_MAX) errors.hours = '営業時間は50文字以内で入力してください';
  if (length(phone) > OPTIONAL_TEXT_MAX) errors.phone = '電話番号は50文字以内で入力してください';

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  const teamIds = Array.isArray(raw.teamIds) ? raw.teamIds.filter((id): id is string => context.teamIds.includes(id)) : [];
  return {
    ok: true,
    value: { name, prefCode, address, lat: lat!, lng: lng!, hours: hours || null, phone: phone || null, teamIds },
  };
}

/** 同じ店舗名・都道府県・住所の店舗がすでにあるか */
export function isDuplicateShop(input: ShopInput, shops: Iterable<ShopRecord>): boolean {
  for (const shop of shops) {
    if (shop.name === input.name && shop.prefCode === input.prefCode && shop.address === input.address) return true;
  }
  return false;
}

function toNumber(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value))) return Number(value);
  return null;
}

function inRange(value: number | null, [min, max]: readonly [number, number]): boolean {
  return value !== null && value >= min && value <= max;
}

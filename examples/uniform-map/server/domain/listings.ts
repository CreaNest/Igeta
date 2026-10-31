import { LEAGUES, UNIFORM_KINDS, type League, type ListingSort, type ListingView, type UniformKind } from '../../shared/types.js';
import type { ListingRecord } from '../store.js';
import { length, parseNonNegativeInt, trimmed, type Validated } from './text.js';

export const LISTING_PAGE_SIZE = 20;
export const STALE_DAYS = 31;
export const PRICE_FILTER_MAX = 1_000_000;
export const PRICE_MIN = 1;
export const PRICE_MAX = 1_000_000;
export const SITE_NAME_MAX = 50;
export const URL_MAX = 2048;

/** 最終確認日からの経過日数が 31 日以上なら「販売状況要確認」 */
export function needsCheck(elapsedDays: number): boolean {
  return elapsedDays >= STALE_DAYS;
}

export type ListingFilter = {
  league: League | null;
  team: string | null;
  kind: UniformKind | null;
  min: number | null;
  max: number | null;
  sort: ListingSort;
};

const PRICE_ERROR = '価格は0〜1,000,000の整数で入力してください';

/** 絞り込み条件を読む。価格は空欄なら条件なし。画面とサーバーで同じ規則を使う */
export function parseListingFilter(raw: Record<string, string | undefined>): Validated<ListingFilter> {
  const min = parsePriceBound(raw.min);
  const max = parsePriceBound(raw.max);
  if (min === 'invalid' || max === 'invalid') return { ok: false, errors: { price: PRICE_ERROR } };
  if (min !== null && max !== null && min > max) return { ok: false, errors: { price: '価格の下限は上限以下にしてください' } };
  return {
    ok: true,
    value: {
      league: LEAGUES.includes(raw.league as League) ? (raw.league as League) : null,
      team: raw.team || null,
      kind: UNIFORM_KINDS.includes(raw.kind as UniformKind) ? (raw.kind as UniformKind) : null,
      min,
      max,
      sort: raw.sort === 'price_asc' || raw.sort === 'price_desc' ? raw.sort : 'new',
    },
  };
}

function parsePriceBound(value: string | undefined): number | null | 'invalid' {
  if (value === undefined || value.trim() === '') return null;
  const price = parseNonNegativeInt(value);
  return price === null || price > PRICE_FILTER_MAX ? 'invalid' : price;
}

export function matchesListing(listing: ListingView, filter: ListingFilter): boolean {
  return (
    listing.status === 'active' &&
    (filter.league === null || listing.league === filter.league) &&
    (filter.team === null || listing.uniform.teamId === filter.team) &&
    (filter.kind === null || listing.uniform.kind === filter.kind) &&
    (filter.min === null || listing.price >= filter.min) &&
    (filter.max === null || listing.price <= filter.max)
  );
}

/** 新着順 (登録日時の降順) が既定。価格の順で同じ価格なら新着順 */
export function sortListings<T extends Pick<ListingRecord, 'price' | 'createdAt'>>(listings: T[], sort: ListingSort): T[] {
  const newer = (a: T, b: T) => Date.parse(b.createdAt) - Date.parse(a.createdAt);
  const byPrice = { new: () => 0, price_asc: (a: T, b: T) => a.price - b.price, price_desc: (a: T, b: T) => b.price - a.price }[sort];
  return [...listings].sort((a, b) => byPrice(a, b) || newer(a, b));
}

export type ListingInput = Pick<ListingRecord, 'uniformId' | 'siteName' | 'url' | 'price' | 'shopId'>;

/** 運営管理の登録。全項目をまとめて検証する */
export function validateListingInput(
  raw: Record<string, unknown>,
  context: { uniformIds: string[]; shopIds: string[] },
): Validated<ListingInput> {
  const errors: Record<string, string> = {};
  const uniformId = trimmed(raw.uniformId);
  const siteName = trimmed(raw.siteName);
  const url = trimmed(raw.url);
  const price = parseNonNegativeInt(raw.price);
  const shopId = trimmed(raw.shopId);

  if (!context.uniformIds.includes(uniformId)) errors.uniformId = 'ユニフォームを選択してください';
  if (siteName === '') errors.siteName = '販売サイト名を入力してください';
  else if (length(siteName) > SITE_NAME_MAX) errors.siteName = '販売サイト名は50文字以内で入力してください';
  if (!isHttpsUrl(url)) errors.url = 'URLは https:// で始まる形式で入力してください';
  if (price === null || price < PRICE_MIN || price > PRICE_MAX) errors.price = '価格は1〜1,000,000の整数で入力してください';

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: { uniformId, siteName, url, price: price!, shopId: context.shopIds.includes(shopId) ? shopId : null },
  };
}

function isHttpsUrl(value: string): boolean {
  if (!value.startsWith('https://') || value.length > URL_MAX) return false;
  try {
    return new URL(value).hostname !== '';
  } catch {
    return false;
  }
}

import { addDays, jstDate } from '../clock.js';
import type { ListingRecord, ReviewRecord, ShopRecord, Store } from '../store.js';
import { PREFECTURES } from './prefectures.js';
import { SEASON } from './teams.js';

/** 起動時に入れるサンプルデータ。店舗・ニックネーム・販売サイトは全て架空 (確認事項 Q-14) */

const SHOP_SUFFIXES = ['フットボールベース', 'ユニフォーム館', 'キックオフ', 'サッカーショップ', 'ゴールショップ', 'フットボールラボ'];
/** 2 店舗目を置く都道府県 (人口の多い地域) */
const SECOND_SHOP_PREFS = [1, 11, 13, 13, 14, 23, 27, 28, 40];
const NICKNAMES = ['ユニ好き太郎', 'ゴール裏のサポ', '遠征ママ', '背番号10', 'アウェイ旅人', 'GK推し', '週末フットボーラー', 'ユニコレクター', 'スタジアム通い', '初観戦デビュー'];
const BODIES = [
  'ホームとアウェイが両方そろっていて、サイズも豊富でした。',
  '店員さんがマーキングの相談に丁寧に乗ってくれました。',
  '試合前に寄りましたが、人気のサイズは売り切れていました。',
  '過去シーズンのユニフォームも置いてあって楽しめました。',
  '駅から近くて、遠征の途中でも立ち寄りやすいです。',
  '品数は少なめですが、地元クラブのグッズは充実しています。',
  'GK ユニフォームの取り扱いがあるのは貴重だと思います。',
  'レジが混んでいて、試合当日は時間に余裕を持つのがおすすめです。',
];
const SITES = [
  { name: 'ユニフォームストアA', host: 'store-a.example.com' },
  { name: 'フットボールモール', host: 'football-mall.example.com' },
  { name: 'サポーターズマーケット', host: 'supporters.example.com' },
  { name: 'キックスEC', host: 'kicks.example.com' },
];
const PRICES = [7700, 9800, 12980, 13200, 14300, 15400, 16500];

/** 決まった並びの乱数 (毎回同じデータにする) */
function random(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function loadSample(store: Store, now: Date): void {
  const rand = random(2026);
  const pick = <T>(items: T[]): T => items[Math.floor(rand() * items.length)]!;
  const prefs = [...PREFECTURES.map((p) => p.code), ...SECOND_SHOP_PREFS];

  prefs.forEach((prefCode, index) => {
    const pref = PREFECTURES[prefCode - 1]!;
    const city = pref.capital.replace(/[市区]$/, '');
    const teams = store.teams.filter((t) => t.homePref === null || t.homePref === prefCode || regionOf(t.homePref) === pref.region);
    const shop: ShopRecord = {
      id: store.nextId('s'),
      name: `${city}${SHOP_SUFFIXES[index % SHOP_SUFFIXES.length]}`,
      prefCode,
      address: `${pref.capital}中央${(index % 9) + 1}-${(index % 7) + 2}-${(index % 5) + 1}`,
      lat: round(pref.lat + (rand() - 0.5) * 0.06),
      lng: round(pref.lng + (rand() - 0.5) * 0.06),
      hours: index % 4 === 3 ? null : pick(['10:00〜20:00', '11:00〜21:00', '10:00〜19:00']),
      phone: index % 3 === 2 ? null : `0${(index % 9) + 1}-0000-${String(1000 + index).slice(-4)}`,
      teamIds: teams.map((t) => t.id),
      uniformIds: teams.flatMap((t) => [`${t.id}-${SEASON}-home`, `${t.id}-${SEASON}-away`, ...(rand() < 0.3 ? [`${t.id}-${SEASON}-gk`] : [])]),
      createdAt: new Date(now.getTime() - (400 - index) * 86_400_000).toISOString(),
    };
    store.shops.set(shop.id, shop);

    const reviewCount = Math.floor(rand() * 9);
    for (let i = 0; i < reviewCount; i += 1) {
      const review: ReviewRecord = {
        id: store.nextId('r'),
        shopId: shop.id,
        nickname: pick(NICKNAMES),
        rating: 1 + Math.floor(rand() * 5),
        body: pick(BODIES),
        createdAt: new Date(now.getTime() - Math.floor(rand() * 180 * 24) * 3_600_000 - 25 * 3_600_000).toISOString(),
        reportCount: 0,
        status: 'public',
      };
      store.reviews.set(review.id, review);
    }
  });

  const today = jstDate(now);
  const shops = [...store.shops.values()];
  store.uniforms.forEach((uniform, index) => {
    if (uniform.kind === 'third' && index % 3 !== 0) return;
    const site = SITES[index % SITES.length]!;
    const seller = shops.find((s) => s.uniformIds.includes(uniform.id) && rand() < 0.4) ?? null;
    const listing: ListingRecord = {
      id: store.nextId('l'),
      uniformId: uniform.id,
      siteName: site.name,
      url: `https://${site.host}/items/${uniform.id}`,
      price: pick(PRICES),
      shopId: seller?.id ?? null,
      lastCheckedOn: addDays(today, -Math.floor(rand() * 60)),
      status: index % 11 === 10 ? 'ended' : 'active',
      createdAt: new Date(now.getTime() - (200 - index) * 3_600_000).toISOString(),
    };
    store.listings.set(listing.id, listing);
  });
}

function regionOf(prefCode: number | null): string | undefined {
  return prefCode === null ? undefined : PREFECTURES[prefCode - 1]?.region;
}

function round(value: number): number {
  return Math.round(value * 10_000) / 10_000;
}

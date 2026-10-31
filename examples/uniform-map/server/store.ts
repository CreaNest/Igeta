import {
  KIND_LABEL,
  type League,
  type ListingStatus,
  type ListingView,
  type ReviewStatus,
  type ShopSummary,
  type Team,
  type UniformView,
} from '../shared/types.js';
import { daysBetween, jstDate } from './clock.js';
import { averageRating } from './domain/rating.js';
import { needsCheck } from './domain/listings.js';
import { PREFECTURES, type PrefectureSeed } from './seed/prefectures.js';
import { TEAMS, UNIFORMS, type TeamSeed, type UniformSeed } from './seed/teams.js';

export type ShopRecord = {
  id: string;
  name: string;
  prefCode: number;
  address: string;
  lat: number;
  lng: number;
  hours: string | null;
  phone: string | null;
  teamIds: string[];
  uniformIds: string[];
  createdAt: string;
};

export type ReviewRecord = {
  id: string;
  shopId: string;
  nickname: string;
  rating: number;
  body: string;
  createdAt: string;
  reportCount: number;
  status: ReviewStatus;
};

export type ListingRecord = {
  id: string;
  uniformId: string;
  siteName: string;
  url: string;
  price: number;
  shopId: string | null;
  lastCheckedOn: string;
  status: ListingStatus;
  createdAt: string;
};

/** メモリ上のデータ。マスタ (都道府県・チーム・ユニフォーム) は固定で、店舗・レビュー・通販リンクを持つ */
export class Store {
  readonly prefectures: PrefectureSeed[] = PREFECTURES;
  readonly teams: TeamSeed[] = TEAMS;
  readonly uniforms: UniformSeed[] = UNIFORMS;
  shops = new Map<string, ShopRecord>();
  reviews = new Map<string, ReviewRecord>();
  listings = new Map<string, ListingRecord>();
  private seq = 0;

  nextId(prefix: string): string {
    this.seq += 1;
    return `${prefix}${String(this.seq).padStart(5, '0')}`;
  }

  clear(): void {
    this.shops.clear();
    this.reviews.clear();
    this.listings.clear();
  }

  prefecture(code: number): PrefectureSeed | undefined {
    return this.prefectures.find((p) => p.code === code);
  }

  team(id: string): TeamSeed | undefined {
    return this.teams.find((t) => t.id === id);
  }

  uniformView(id: string): UniformView | undefined {
    const uniform = this.uniforms.find((u) => u.id === id);
    const team = uniform && this.team(uniform.teamId);
    if (!uniform || !team) return undefined;
    return {
      id: uniform.id,
      teamId: team.id,
      teamName: team.name,
      season: uniform.season,
      kind: uniform.kind,
      label: `${team.name} ${uniform.season} ${KIND_LABEL[uniform.kind]}`,
    };
  }

  publicReviews(shopId: string): ReviewRecord[] {
    return [...this.reviews.values()].filter((r) => r.shopId === shopId && r.status === 'public');
  }

  shopSummary(shop: ShopRecord): ShopSummary {
    return {
      id: shop.id,
      name: shop.name,
      prefCode: shop.prefCode,
      prefName: this.prefecture(shop.prefCode)?.name ?? '',
      address: shop.address,
      lat: shop.lat,
      lng: shop.lng,
      rating: averageRating(this.publicReviews(shop.id).map((r) => r.rating)),
    };
  }

  teamView(team: TeamSeed): Team {
    return { id: team.id, name: team.name, league: team.league };
  }

  leagueOf(uniformId: string): League {
    const uniform = this.uniforms.find((u) => u.id === uniformId);
    return this.team(uniform?.teamId ?? '')?.league ?? '1部リーグ';
  }

  listingView(listing: ListingRecord, now: Date): ListingView {
    const shop = listing.shopId ? this.shops.get(listing.shopId) : undefined;
    return {
      id: listing.id,
      uniform: this.uniformView(listing.uniformId)!,
      league: this.leagueOf(listing.uniformId),
      siteName: listing.siteName,
      url: listing.url,
      price: listing.price,
      shop: shop ? { id: shop.id, name: shop.name } : null,
      lastCheckedOn: listing.lastCheckedOn,
      needsCheck: needsCheck(daysBetween(listing.lastCheckedOn, jstDate(now))),
      status: listing.status,
      createdAt: listing.createdAt,
    };
  }
}

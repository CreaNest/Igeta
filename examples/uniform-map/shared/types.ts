// 画面と API が共有する型。API の契約そのもの (docs/ai/architecture.md 2. API)。

export const LEAGUES = ['1部リーグ', '2部リーグ', '3部リーグ', '代表チーム'] as const;
export type League = (typeof LEAGUES)[number];

export const UNIFORM_KINDS = ['home', 'away', 'third', 'gk'] as const;
export type UniformKind = (typeof UNIFORM_KINDS)[number];
export const KIND_LABEL: Record<UniformKind, string> = {
  home: 'ホーム',
  away: 'アウェイ',
  third: 'サード',
  gk: 'GK',
};

export type Prefecture = { code: number; name: string; region: string; lat: number; lng: number };
export type Team = { id: string; name: string; league: League };
export type UniformView = { id: string; teamId: string; teamName: string; season: number; kind: UniformKind; label: string };

export type Rating = { average: number | null; count: number };

export type ShopSummary = {
  id: string;
  name: string;
  prefCode: number;
  prefName: string;
  address: string;
  lat: number;
  lng: number;
  rating: Rating;
};

export type ShopDetail = ShopSummary & {
  hours: string | null;
  phone: string | null;
  teams: Team[];
  uniforms: UniformView[];
};

export type ReviewSort = 'new' | 'high' | 'low';
export type ReviewView = { id: string; nickname: string; rating: number; body: string; createdAt: string };

export type ReviewStatus = 'public' | 'hidden_report' | 'hidden_admin';
export type AdminReviewView = ReviewView & { shopId: string; shopName: string; reportCount: number; status: ReviewStatus };

export type ListingSort = 'new' | 'price_asc' | 'price_desc';
export type ListingStatus = 'active' | 'ended';
export type ListingView = {
  id: string;
  uniform: UniformView;
  league: League;
  siteName: string;
  url: string;
  price: number;
  shop: { id: string; name: string } | null;
  lastCheckedOn: string; // YYYY-MM-DD (日本時間)
  needsCheck: boolean;
  status: ListingStatus;
  createdAt: string;
};

export type Page<T> = { items: T[]; total: number };

/** 検証エラーの応答。値は画面にそのまま出す文言 */
export type ErrorBody = { errors: Record<string, string> };

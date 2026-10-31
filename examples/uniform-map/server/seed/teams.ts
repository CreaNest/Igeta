import { UNIFORM_KINDS, type League, type Team, type UniformKind } from '../../shared/types.js';

/** チームのマスタ。全て架空。homePref はサンプルデータで取扱店舗を決めるためだけに使う */
export type TeamSeed = Team & { homePref: number | null };

export const TEAMS: TeamSeed[] = [
  ['t01', '札幌ノーススターズ', '1部リーグ', 1],
  ['t02', '仙台グリーンウインズ', '1部リーグ', 4],
  ['t03', '東京ベイユナイテッド', '1部リーグ', 13],
  ['t04', '横浜マリンフォース', '1部リーグ', 14],
  ['t05', '名古屋ゴールデンズ', '1部リーグ', 23],
  ['t06', '大阪ブルーラインズ', '1部リーグ', 27],
  ['t07', '広島ブリッジス', '1部リーグ', 34],
  ['t08', '福岡ハーバースターズ', '1部リーグ', 40],
  ['t09', '新潟ライスフィールズ', '2部リーグ', 15],
  ['t10', '静岡マウンテンFC', '2部リーグ', 22],
  ['t11', '神戸ポートシティ', '2部リーグ', 28],
  ['t12', '熊本ボルケーノズ', '2部リーグ', 43],
  ['t13', '青森アップルズ', '3部リーグ', 2],
  ['t14', '松山オレンジーズ', '3部リーグ', 38],
  ['t15', '那覇シーサーズ', '3部リーグ', 47],
  ['t16', 'ジャパンナショナルズ', '代表チーム', null],
].map(([id, name, league, homePref]) => ({
  id: id as string,
  name: name as string,
  league: league as League,
  homePref: homePref as number | null,
}));

export const SEASON = 2026;

export type UniformSeed = { id: string; teamId: string; season: number; kind: UniformKind };

/** 全チームの 2026 シーズンの 4 種別 */
export const UNIFORMS: UniformSeed[] = TEAMS.flatMap((team) =>
  UNIFORM_KINDS.map((kind) => ({ id: `${team.id}-${SEASON}-${kind}`, teamId: team.id, season: SEASON, kind })),
);

# ユニフォームマップ 技術設計

PRD (docs/person/prd/) の How。spec・plan はこの文書を技術設計書として読む。

## 1. 構成

| 層 | 技術 | 置き場所 |
|---|---|---|
| 画面 | React 18 + Vite + TypeScript、react-router、Leaflet (react-leaflet)、地図タイルは OpenStreetMap | `src/` |
| API | Hono (Node.js、`@hono/node-server`) | `server/` |
| データ | サーバーのメモリ。起動時にサンプルデータ (全 47 都道府県の架空の店舗) を入れる | `server/store.ts`・`server/seed/` |
| API の型 | 画面と API で共有する型 | `shared/types.ts` |
| 単体テスト | Vitest。業務ルール (`server/domain/`) を検証する | `tests/unit/` |
| E2E | Playwright + playwright-bdd。PRD の Scenario を Gherkin (日本語) で書く | `e2e/features/`・`e2e/steps/` |

```text
server/
├── main.ts          # 起動。API と build した画面 (dist/) を 1 つのポートで出す
├── app.ts           # Hono のアプリを組み立てる (store・clock を受け取る)
├── clock.ts         # 現在時刻。E2E では進められる
├── store.ts         # メモリ上のデータ
├── seed/            # 都道府県・チーム・サンプルデータ
├── domain/          # 業務ルール (検証・平均評価・連投・通報・要確認・ログインのロック)
└── routes/          # shops / reviews / listings / admin / testing
src/
├── App.tsx・api.ts・format.ts
└── features/        # shop-map / shop-detail / reviews / online-listings / admin
```

## 2. API

全て JSON。検証エラーは 400 で `{ "errors": { "<項目>": "<画面に出す文言>" } }` を返す。文言は PRD の文言そのもの。

| メソッド・パス | 用途 | 主な応答 | 機能 |
|---|---|---|---|
| GET `/api/prefectures` | 都道府県 (コード順) | 200 | FN_1・FN_4 |
| GET `/api/teams` | チーム (リーグ付き) | 200 | FN_1・FN_3・FN_4 |
| GET `/api/uniforms` | ユニフォーム | 200 | FN_4 |
| GET `/api/shops?q=&pref=&team=` | 店舗の検索 (要約・平均評価付き) | 200 `{ shops, total }` | FN_1 |
| GET `/api/shops/:id` | 店舗詳細 | 200 / 404 | FN_1 |
| GET `/api/shops/:id/reviews?sort=new\|high\|low&offset=&limit=` | 公開中のレビュー | 200 `{ reviews, total }` / 404 | FN_2 |
| POST `/api/shops/:id/reviews` | レビューの投稿 | 201 / 400 / 404 / 409 (24 時間の制限) | FN_2 |
| POST `/api/reviews/:id/reports` | 通報 | 200 `{ hidden }` / 404 | FN_2 |
| GET `/api/listings?league=&team=&kind=&min=&max=&sort=new\|price_asc\|price_desc&offset=&limit=` | 販売中の通販リンク | 200 `{ listings, total }` / 400 | FN_3 |
| GET `/api/shops/:id/listings` | その店舗の販売中の通販リンク | 200 | FN_3 |
| POST `/api/admin/login` | ログイン (Cookie `um_admin` を発行) | 200 / 400 / 401 / 429 (ロック) | FN_4 |
| POST `/api/admin/logout` | ログアウト | 204 | FN_4 |
| GET `/api/admin/session` | ログイン中か | 200 / 401 | FN_4 |
| GET `/api/admin/reviews?hiddenOnly=1` | 全レビュー | 200 / 401 | FN_4 |
| POST `/api/admin/reviews/:id/hide`・`/restore` | 非表示・再表示 | 200 / 401 / 404 | FN_4 |
| GET・POST `/api/admin/listings` | 通販リンクの一覧・登録 | 200・201 / 400 / 401 / 409 (URL の重複) | FN_4 |
| POST `/api/admin/listings/:id/check`・`/end` | 確認済みにする・販売終了にする | 200 / 401 / 404 | FN_4 |
| POST `/api/admin/shops` | 店舗の登録 | 201 / 400 / 401 / 409 (重複) | FN_4 |

`/api/__test__/*` (データの初期化・投入、時計を進める) は環境変数 `E2E=1` のときだけ生える。本番では 404。

## 3. 業務ルールの置き場所

| ルール | 置き場所 | 機能 |
|---|---|---|
| 店舗の検索 (AND・部分一致・前後の空白) と並び順 | `server/domain/shops.ts` | FN_1 |
| 平均評価 (小数第 2 位で四捨五入) | `server/domain/rating.ts` | FN_1・FN_2 |
| レビューの検証・24 時間の連投制限・並び順・通報 3 件で非表示 | `server/domain/reviews.ts` | FN_2 |
| 通販リンクの絞り込み・並び順・要確認 (経過日数 ≥ 31)・登録の検証 | `server/domain/listings.ts` | FN_3・FN_4 |
| ログインの検証と 5 回で 15 分ロック | `server/domain/admin-auth.ts` | FN_4 |
| 店舗登録の検証 (緯度経度の範囲・重複) | `server/domain/shops.ts` | FN_4 |

画面側の検証は、検索の条件 (キーワード 50 文字・価格の範囲) だけ。フォームの検証はサーバーが正本で、画面は返った文言を項目の下に出す。

## 4. 日付と時刻

- 日付の判定 (最終確認日・経過日数・今日) は日本時間 (UTC+9) で行う
- 時刻は `server/clock.ts` から取る。E2E は `/api/__test__/clock` で時計を進め、24 時間・15 分の境界を検証する

## 5. 起動とテスト

| コマンド | 内容 |
|---|---|
| `npm run dev` | API (8787) と Vite (5173) を起動。Vite が `/api` を API へ中継する |
| `npm test` | 単体テスト |
| `npm run e2e` | build して `E2E=1` で起動し、`@wip` 以外の全 Scenario を流す |

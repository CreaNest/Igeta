# ユニフォームマップ — PRD から E2E までのサンプル

日本全国のサッカーユニフォーム販売店を地図で探し、店舗のレビューを集め、ネットで買えるユニフォームを 1 ページに集めて見せる Web アプリ。
Igeta の PRD 系スキルを順に使い、**PRD → spec → 計画 → 実装 → E2E** を 1 本の糸でつないだ見本です。

掲載している店舗・チーム・販売サイト・ニックネームは全て架空です (確認事項 Q-14)。

## 何がどこにあるか

```mermaid
flowchart LR
  P0[PRD 概要<br>docs/person/prd/00] --> P1[機能別 PRD<br>FN_1〜FN_4<br>EPIC / Feature / Rule / Scenario]
  P1 --> S[spec・打鍵テスト<br>docs/ai/specs/*/]
  P1 --> E[Gherkin E2E<br>e2e/features/]
  S --> T[計画・PBI<br>docs/ai/specs/*/tasks/]
  P1 --> B[基本設計の一覧<br>docs/ai/basic-design/]
  T --> C[実装<br>server/ src/]
  E --> C
```

| 段 | 使ったスキル | 置き場所 |
|---|---|---|
| 案件の知識 | `create-prd-overview` のアセットスキルの雛形 | [skills/describe-uniform-map-assets/](./skills/describe-uniform-map-assets/SKILL.md) |
| アプリ全体の What | `create-prd-overview` | [docs/person/prd/00-prd-overview.md](./docs/person/prd/00-prd-overview.md)・[確認事項リスト](./docs/person/prd/01-questions.md) |
| 機能ごとの What | `create-prd-overview` の機能別 PRD の雛形 | [docs/person/prd/](./docs/person/prd/) の `FN_*_PRD.md` |
| 技術設計 | — | [docs/ai/architecture.md](./docs/ai/architecture.md) |
| 基本設計の一覧 | `prd-to-basic-design` | [docs/ai/basic-design/](./docs/ai/basic-design/) |
| 仕様・E2E・打鍵テスト | `specify` | [docs/ai/specs/](./docs/ai/specs/) の `spec.md`・`test-manual.md`、[e2e/features/](./e2e/features/) |
| 計画・タスク | `plan-by-feature` | [docs/ai/specs/](./docs/ai/specs/) の `plan.md`・`tasks.md`・`tasks/pbi-*.md` |

`docs/person/` は人が承認する文書 (What)、`docs/ai/` は AI の持ち場 (How) という Igeta の分け方に合わせています。

## 機能と EPIC

| 機能 ID | 機能 | EPIC | Scenario | E2E |
|---|---|---|---|---|
| FN_1 | 店舗マップ | 1 地図で店舗を探す / 2 条件で絞り込む / 3 店舗詳細を見る | 24 | [fn1-shop-map.feature](./e2e/features/fn1-shop-map.feature) |
| FN_2 | レビュー | 1 投稿する / 2 読む / 3 通報する | 23 | [fn2-reviews.feature](./e2e/features/fn2-reviews.feature) |
| FN_3 | ネット販売一覧 | 1 一覧する / 2 販売ページへ移る | 22 | [fn3-online-listings.feature](./e2e/features/fn3-online-listings.feature) |
| FN_4 | 運営管理 | 1 ログイン / 2 レビュー管理 / 3 通販リンク管理 / 4 店舗登録 | 31 | [fn4-admin.feature](./e2e/features/fn4-admin.feature) |

PRD の `Scenario n.m.l.k` と、feature の `シナリオ: n.m.l.k` は 1 対 1 です。番号で PRD と E2E を行き来できます。

## 動かす

Node.js 22 以上。

```bash
cd examples/uniform-map
npm install
npm run dev          # http://localhost:5173 (API は 8787)
```

起動時に全 47 都道府県の架空の店舗 56 件・レビュー・通販リンクが入ります。データはサーバーのメモリにあり、再起動で初期値に戻ります (確認事項 Q-16)。
運営管理のパスコードは環境変数 `ADMIN_PASSCODE` (未設定なら `uniform-admin`)。

| 画面 | パス |
|---|---|
| 店舗マップ | `/` (`?q=&pref=&team=` で条件を共有) |
| 店舗詳細・レビュー・ネット販売欄 | `/shops/{店舗ID}` |
| レビュー投稿 | `/shops/{店舗ID}/reviews/new` |
| ネット販売一覧 | `/online` |
| 運営管理 | `/admin` (未ログインなら `/admin/login` へ) |

## テスト

```bash
npm test             # 業務ルールの単体テスト (Vitest)
npm run e2e          # build して E2E=1 で起動し、全 Scenario を流す (Playwright + playwright-bdd)
npm run typecheck
```

初回は `npx playwright install --with-deps chromium` で Chromium を入れてください。

E2E の前提データは、`E2E=1` のときだけ生えるテスト専用 API (`/api/__test__/*`) で、店舗名・チーム名のまま入れます。
時刻の境界 (24 時間の連投制限、15 分のログインのロック) は、サーバーの時計を進めて確かめます。

## 仕様を変えるとき

1. PRD の Scenario を直す (仮の値なら確認事項リストも)
2. 同じ番号の feature のシナリオを直す
3. spec・PBI を直し、冒頭の `sync_hash` を計算し直す
4. 実装を直し、`npm test` と `npm run e2e` を通す

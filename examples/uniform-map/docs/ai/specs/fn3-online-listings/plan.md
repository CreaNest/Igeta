---
meta:
  depends_on:
    - docs/person/prd/FN_3_ネット販売一覧_MVP_PRD.md
    - docs/ai/architecture.md
  sync_hash:
    docs/person/prd/FN_3_ネット販売一覧_MVP_PRD.md: d957fa6ee4d993c6f6c269721d0b5e984f3a59705de30898102199861aec4d0f
    docs/ai/architecture.md: 0e5e10083494287e8c880cf15efcc6e8d0a1bff0c35959480601e5050cd18f8d
---

# FN_3 ネット販売一覧 実装計画

入力: [spec.md](./spec.md)。タスク: [tasks.md](./tasks.md)。技術設計: [architecture.md](../../architecture.md)。

## 1. 方針

- PRD の Feature ごとに縦に切る (PBI-11・PBI-12・PBI-21)。各 PBI が API・画面・E2E のステップ定義まで持ち、単独で PR を出せる
- 複数の Feature が使うもの (通販リンクの型と store、日本時間の日付、金額・日付の表示書式、E2E のデータ投入) だけを PBI-00 に置く
- 業務ルール (販売中だけ・絞り込み・並び順・ページ送り・要確認・価格の検証) は `server/domain/listings.ts` に置き、Vitest で境界値を検証する
- 価格の検証はサーバーが正本。画面も同じ条件で先に検証し、エラーなら API を呼ばずに一覧を変えない (architecture.md §3 「画面側の検証は検索の条件だけ」)
- 日付は日本時間 (UTC+9)。今日は `server/clock.ts` から取る
- 異常系 (FR-W) は対応する Feature の PBI で実装する。横断の PBI-90 は置かない (全 FR が Feature か PBI-00 に入るため)

## 2. ファイル構成

`examples/uniform-map/` からの相対。新規 (新) と、他の機能と共有して手を入れるもの (改) を分ける。

| ファイル | 新/改 | 中身 | PBI |
|---|---|---|---|
| `shared/types.ts` | 改 | 通販リンク・一覧の応答・状態 (`on_sale` / `ended`) の型 | 00 |
| `server/store.ts` | 改 | 通販リンクの保持と読み出し | 00 |
| `server/seed/listings.ts` | 新 | サンプルの通販リンク (架空) | 00 |
| `server/domain/dates.ts` | 新 | 日本時間の今日・経過日数・`YYYY/MM/DD` | 00 |
| `src/format.ts` | 改 | 「¥{3 桁区切り}（税込）」と `YYYY/MM/DD` | 00 |
| `server/routes/testing.ts` | 改 | E2E 用の通販リンクの投入 (`E2E=1` のときだけ) | 00 |
| `e2e/steps/fn3-online-listings.steps.ts` | 新 | Given (通販リンクの投入) と、各 PBI の When / Then | 00・11・12・21 |
| `server/domain/listings.ts` | 新 | 販売中だけ・ページ送り (11)、絞り込み・並び順・価格の検証 (12)、要確認 (21)、店舗ごとの抽出 (21) | 11・12・21 |
| `server/routes/listings.ts` | 新 | `GET /api/listings`、`GET /api/shops/:id/listings` | 11・12・21 |
| `server/app.ts` | 改 | listings のルートを組み込む | 11 |
| `src/api.ts` | 改 | 一覧と店舗ごとの通販リンクの取得 | 11・21 |
| `src/App.tsx` | 改 | `/online` のルートとヘッダーの「ネット販売一覧」 | 11 |
| `src/features/online-listings/OnlineListingsPage.tsx` | 新 | 見出し・件数・カード・「もっと見る」・メッセージ | 11 |
| `src/features/online-listings/ListingCard.tsx` | 新 | カード | 11・21 |
| `src/features/online-listings/ListingFilters.tsx` | 新 | 絞り込みのフォームと画面側の価格の検証 | 12 |
| `src/features/shop-detail/ShopOnlineListings.tsx` | 新 | SCR-FN1-02 の区画「ネットで買えるユニフォーム」 | 21 |
| `src/features/shop-detail/` の店舗詳細画面 | 改 | 区画を差し込む (FN_1 が作る) | 21 |
| `tests/unit/dates.test.ts` | 新 | 日本時間の日付 | 00 |
| `tests/unit/format.test.ts` | 新 | 金額・日付の表示書式 | 00 |
| `tests/unit/store-listings.test.ts` | 新 | 通販リンクの store と seed | 00 |
| `tests/unit/listings.test.ts` | 新 | `server/domain/listings.ts` | 11・12・21 |

`server/domain/listings.ts` は FN_4 (登録の検証・「販売中（要確認）」) と共有する。要確認の判定は FN_4 から同じ関数を呼べるように 1 か所に置く。

## 3. API

architecture.md §2 のとおり。FN_3 が使うものだけを書く。

| メソッド・パス | 条件 | 応答 | PBI |
|---|---|---|---|
| GET `/api/listings` | `offset`・`limit` (20) | 200 `{ listings, total }`。販売中だけ。`total` は条件に合う総数 | 11 |
| GET `/api/listings` | `league`・`team`・`kind`・`min`・`max`・`sort=new\|price_asc\|price_desc` | 200 / 400 | 12 |
| GET `/api/shops/:id/listings` | — | 200。その店舗の販売中、新着順、全件 | 21 |
| GET `/api/teams` | — | 200。「チーム」の選択肢 (FN_1 が用意する) | 12 |

`listings` の各要素に持たせる値: 通販リンク ID・チーム名・シーズン・種別・価格・販売サイト名・URL・取扱店舗 (ID と店舗名、無ければ無し)・最終確認日 (`YYYY-MM-DD`)・要確認か (21 で足す)。

## 4. 異常系とバリデーション

| 対象 | 条件 | 画面 | API | FR-W |
|---|---|---|---|---|
| 価格の範囲・整数 | 下限・上限が 0〜1,000,000 の整数でない (空欄は条件なし) | 「価格は0〜1,000,000の整数で入力してください」。一覧は変えない | 400 `{ "errors": { "min": "価格は0〜1,000,000の整数で入力してください" } }` (上限なら `max`) | FR-W-05 |
| 下限 > 上限 | 両方が範囲内の整数で下限が大きい | 「価格の下限は上限以下にしてください」。一覧は変えない | 400 `{ "errors": { "min": "価格の下限は上限以下にしてください" } }` | FR-W-04 |
| 0 件 | 条件に合う販売中が無い | 「条件に合うユニフォームが見つかりません」 | 200 `{ "listings": [], "total": 0 }` | FR-W-02・FR-W-03 |
| 取得失敗 | API が 2xx 以外を返す、または通信できない | 「ユニフォーム情報を取得できませんでした。時間をおいて再度お試しください」 | 5xx・通信エラー | FR-W-01 |
| 店舗に通販リンクが無い | 取扱店舗がその店舗の販売中が無い | 「この店舗のネット販売情報はありません」 | 200 空配列 | FR-W-06 |
| `sort`・`league`・`kind` の不正値 | 画面の選択肢以外 | 画面からは送られない | PRD に記載が無い。計画の承認時に人が決める (案: 400 にせず、条件なし・新着順として扱う) | — |

## 5. 実装フェーズ (PBI)

| 順 | PBI | Feature | 内容 | 依存 |
|---|---|---|---|---|
| 1 | [PBI-00](./tasks/pbi-00-foundation.md) | 基盤 | 通販リンクの型と store・seed、日本時間の日付、表示書式、E2E の投入 | FN_1 の基盤 (チーム・ユニフォーム・店舗の store、`server/clock.ts`、`/api/__test__`) |
| 2 | [PBI-11](./tasks/pbi-11-view-listings.md) | 1.1 | 販売中の一覧・カード・20 件ずつ・0 件・取得エラー | PBI-00 |
| 3 | [PBI-12](./tasks/pbi-12-filter-and-sort.md) [P] | 1.2 | 絞り込み・価格の検証・並び順 | PBI-11 |
| 3 | [PBI-21](./tasks/pbi-21-open-sales-page.md) [P] | 2.1 | 要確認の印・販売ページのリンク・取扱店舗・店舗詳細の区画 | PBI-11、FN_1 の SCR-FN1-02 |

PBI-12 と PBI-21 は互いに依存しないので並行できる。

## 6. 検証

| コマンド | 期待結果 |
|---|---|
| `npm test` | `tests/unit/` が全て PASS |
| `npm run typecheck` | エラー 0 |
| `npm run e2e` | `@wip` を外した FN_3 の Scenario が全て PASS |

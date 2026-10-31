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
- 複数の Feature が使うもの (通販リンクの型と store・seed、日本時間の日付、金額・日付の表示書式、E2E のデータ投入) だけを PBI-00 に置く
- 業務ルール (販売中だけ・絞り込み・並び順・要確認・価格の検証) は `server/domain/listings.ts` に置き、Vitest で境界値を検証する
- 価格の検証はサーバーが正本。画面は同じ関数 (`parseListingFilter`) を `server/domain/listings.ts` から読み込んで先に検証し、エラーなら API を呼ばずに一覧を変えない (architecture.md §3 「画面側の検証は検索の条件だけ」)
- 日付は日本時間 (UTC+9)。今日は `server/clock.ts` の `Clock` から取り、日付の計算は同じファイルの `jstDate`・`daysBetween`・`addDays` で行う
- 異常系 (FR-W) は対応する Feature の PBI で実装する。横断の PBI-90 は置かない (全 FR が Feature か PBI-00 に入るため)

## 2. ファイル構成

`examples/uniform-map/` からの相対。実装済みの置き場所。他の機能と共有するものは「共有」と書く。

| ファイル | 中身 | PBI |
|---|---|---|
| `shared/types.ts` (共有) | `ListingView`・`ListingStatus` (`active` / `ended`)・`ListingSort` (`new` / `price_asc` / `price_desc`)・`Page<T>` (`{ items, total }`) | 00 |
| `server/store.ts` (共有) | `ListingRecord` の保持 (`listings` の Map)、`listingView` (ユニフォーム・リーグ・取扱店舗・要確認を引いて画面向けの形にする) | 00・21 |
| `server/seed/sample.ts` (共有) | 起動時のサンプルデータ。通販リンクも入れる (販売終了・取扱店舗の有無・最終確認日 0〜59 日前を含む) | 00 |
| `server/clock.ts` (共有) | `Clock` (E2E で進められる)、`jstDate`・`daysBetween`・`addDays` | 00 |
| `src/format.ts` (共有) | `formatPrice` (「¥{3 桁区切り}（税込）」)・`formatDate` (`YYYY/MM/DD`) | 00 |
| `server/routes/testing.ts` (共有) | `POST /api/__test__/listings` (`E2E=1` のときだけ) | 00 |
| `server/domain/listings.ts` (FN_4 と共有) | `LISTING_PAGE_SIZE`・`STALE_DAYS`・`needsCheck`・`parseListingFilter`・`matchesListing`・`sortListings` (と FN_4 の `validateListingInput`) | 11・12・21 |
| `server/routes/listings.ts` | `GET /api/listings` | 11・12 |
| `server/routes/shops.ts` (FN_1 と共有) | `GET /api/shops/:id/listings` | 21 |
| `server/app.ts` (共有) | listings のルートを組み込む | 11 |
| `src/App.tsx` (共有) | `/online` のルートとヘッダーの「ネット販売一覧」 | 11 |
| `src/features/online-listings/OnlineListPage.tsx` | SCR-FN3-01。絞り込みのフォーム・件数・カード・「もっと見る」・メッセージ | 11・12 |
| `src/features/online-listings/ListingCard.tsx` | カードと「販売ページを開く」(`ExternalLink`) | 11・21 |
| `src/features/online-listings/ShopListings.tsx` | SCR-FN1-02 の区画「ネットで買えるユニフォーム」 | 21 |
| `src/features/shop-detail/ShopDetailPage.tsx` (FN_1) | 区画を差し込む | 21 |
| `tests/unit/listings.test.ts` (FN_4 と共有) | 要確認・日本時間の経過日数・価格の検証・並び順 (と FN_4 の登録の検証) | 00・12・21 |
| `e2e/steps/data.steps.ts` (共有) | Given「次の通販リンクが登録されている:」「販売中の通販リンクが{int}件登録されている」 | 00 |
| `e2e/steps/listings.steps.ts` | FN_3 の When / Then (一覧を開く・カード・並び・区画) | 11・12・21 |
| `e2e/steps/ui.steps.ts` (共有) | 押す・入れる・選ぶ・文言の表示・「{q}の取得が失敗する」 | 11・12 |

`server/domain/listings.ts` は FN_4 (登録の検証・「販売中（要確認）」) と共有する。要確認の判定 `needsCheck` は `server/store.ts` の `listingView` から 1 か所で呼ぶ。

## 3. API

architecture.md §2 のとおり。FN_3 が使うものだけを書く。

| メソッド・パス | 条件 | 応答 | PBI |
|---|---|---|---|
| GET `/api/listings` | `offset` (既定 0)。1 ページの件数は 20 で固定 (`limit` は取らない) | 200 `{ items, total }`。販売中だけ。`total` は条件に合う総数 | 11 |
| GET `/api/listings` | `league`・`team`・`kind`・`min`・`max`・`sort=new\|price_asc\|price_desc` | 200 / 400 `{ errors: { price } }` | 12 |
| GET `/api/shops/:id/listings` | — | 200 `ListingView` の配列。その店舗の販売中、新着順、全件。存在しない店舗は 404 | 21 |
| GET `/api/teams` | — | 200。「チーム」の選択肢 (FN_1 が用意する) | 12 |

`items` の各要素 (`ListingView`): 通販リンク ID・`uniform` (チーム ID・チーム名・シーズン・種別・見出しの文字列 `label`)・リーグ・販売サイト名・URL・価格・取扱店舗 (ID と店舗名、無ければ `null`)・最終確認日 (`YYYY-MM-DD`、日本時間)・`needsCheck`・状態・登録日時。

## 4. 異常系とバリデーション

| 対象 | 条件 | 画面 | API | FR-W |
|---|---|---|---|---|
| 価格の範囲・整数 | 下限・上限が 0〜1,000,000 の整数でない (空欄は条件なし) | 「価格は0〜1,000,000の整数で入力してください」。一覧は変えない | 400 `{ "errors": { "price": "価格は0〜1,000,000の整数で入力してください" } }` | FR-W-05 |
| 下限 > 上限 | 両方が範囲内の整数で下限が大きい | 「価格の下限は上限以下にしてください」。一覧は変えない | 400 `{ "errors": { "price": "価格の下限は上限以下にしてください" } }` | FR-W-04 |
| 両方に当たる | 範囲外かつ下限 > 上限 | 範囲外の文言だけ (未確定。PRD 未記載) | 同じ | — |
| 0 件 | 条件に合う販売中が無い | 「条件に合うユニフォームが見つかりません」 | 200 `{ "items": [], "total": 0 }` | FR-W-02・FR-W-03 |
| 取得失敗 | API が 2xx 以外を返す、または通信できない | 「ユニフォーム情報を取得できませんでした。時間をおいて再度お試しください」 | 5xx・通信エラー | FR-W-01 |
| 「もっと見る」の取得失敗 | 続きの取得が失敗する | 何も出さず、カードは押す前のまま (未確定。PRD 未記載) | — | — |
| 店舗に通販リンクが無い | 取扱店舗がその店舗の販売中が無い | 「この店舗のネット販売情報はありません」 | 200 空配列 | FR-W-06 |
| 区画の取得失敗 | `GET /api/shops/:id/listings` が失敗する | 0 件と同じ文言 (未確定。PRD 未記載) | — | — |
| `sort`・`league`・`kind` の不正値 | 画面の選択肢以外 | 画面からは送られない | 400 にせず、条件なし・新着順として扱う (未確定。PRD 未記載で、実装の扱い) | — |

## 5. 実装フェーズ (PBI)

全 PBI を実装済み。チェックの状況は各 PBI のファイル。

| 順 | PBI | Feature | 内容 | 依存 |
|---|---|---|---|---|
| 1 | [PBI-00](./tasks/pbi-00-foundation.md) | 基盤 | 通販リンクの型と store・seed、日本時間の日付、表示書式、E2E の投入 | FN_1 の基盤 (チーム・ユニフォーム・店舗の store、`server/clock.ts`、`/api/__test__`) |
| 2 | [PBI-11](./tasks/pbi-11-view-listings.md) | 1.1 | 販売中の一覧・カード・20 件ずつ・0 件・取得エラー | PBI-00 |
| 3 | [PBI-12](./tasks/pbi-12-filter-and-sort.md) [P] | 1.2 | 絞り込み・価格の検証・並び順・「条件をクリア」 | PBI-11 |
| 3 | [PBI-21](./tasks/pbi-21-open-sales-page.md) [P] | 2.1 | 要確認の印・販売ページのリンク・取扱店舗・店舗詳細の区画 | PBI-11、FN_1 の SCR-FN1-02 |

PBI-12 と PBI-21 は互いに依存しないので並行できる。

## 6. 検証

| コマンド | 期待結果 |
|---|---|
| `npm test` | `tests/unit/` が全て PASS |
| `npm run typecheck` | エラー 0 |
| `npm run e2e` | FN_3 の 22 Scenario を含む全 Scenario が PASS (`@wip` は無い) |

---
meta:
  depends_on:
    - docs/person/prd/FN_3_ネット販売一覧_MVP_PRD.md
    - docs/ai/architecture.md
  sync_hash:
    docs/person/prd/FN_3_ネット販売一覧_MVP_PRD.md: d957fa6ee4d993c6f6c269721d0b5e984f3a59705de30898102199861aec4d0f
    docs/ai/architecture.md: 0e5e10083494287e8c880cf15efcc6e8d0a1bff0c35959480601e5050cd18f8d
---

# PBI-11: Feature 1.1 ネットで買えるユニフォームを見る

**PRD**: EPIC 1 > Feature 1.1
**対応 FR**: FR-01, FR-02, FR-03, FR-04, FR-W-01, FR-W-02
**対応 E2E シナリオ**: 1.1.1.1, 1.1.1.2, 1.1.1.3, 1.1.2.1, 1.1.2.2, 1.1.2.3
**依存**: PBI-00
**DoD**: 配下タスクが全て PASS ＋ 対応 E2E シナリオの @wip を解除 ＋ この PBI 単独で PR を出せる

並びはこの PBI では登録日時の降順で固定する。並び順の選択と絞り込みは PBI-12。

## T005 販売中だけを抜き出し、20 件ずつに切る

ファイル: `server/domain/listings.ts`・`tests/unit/listings.test.ts`

- [ ] RED
  - 販売中 3 件・販売終了 1 件 → 3 件、総数 3
  - 販売中 20 件、取得位置 0 → 20 件、総数 20 (残り無し)
  - 販売中 21 件、取得位置 0 → 20 件、総数 21 (残りあり)
  - 販売中 21 件、取得位置 20 → 1 件 (21 件目)
  - 販売中 0 件 → 0 件、総数 0
  - 登録日時が 3 日前・2 日前・1 日前 → 1 日前・2 日前・3 日前の順
- [ ] GREEN
  1. 状態が `on_sale` の通販リンクだけを残す
  2. 登録日時の降順に並べる
  3. 総数を数えてから、取得位置から最大 20 件を切り出す。件数の上限 20 は 1 か所の定数にする (Q-09 で変わるため)
  4. ユニフォーム・チーム・取扱店舗を引いて、カードに出す値 (チーム名・シーズン・種別・価格・販売サイト名・URL・取扱店舗の ID と名前・最終確認日) を組み立てる。取扱店舗 ID が store に無いときは取扱店舗を無しにする
  5. 読み取りだけで、排他・冪等性の考慮は不要。参考: `server/domain/shops.ts` の検索と並び順
- [ ] REFACTOR
  - `npm test` が全て PASS、`npm run typecheck` がエラー 0

## T006 GET /api/listings (ページ送り)

ファイル: `server/routes/listings.ts`・`server/app.ts`・`tests/unit/listings.test.ts`

- [ ] RED
  - `offset` 無し → 先頭から 20 件と `total`
  - `offset=20` → 21 件目以降
  - `limit` 無し → 20 件
  - store の読み出しで例外 → 500、本文に通販リンクを含めない
- [ ] GREEN
  1. クエリの `offset`・`limit` を数値にする。無ければ 0・20
  2. T005 を呼び、200 `{ listings, total }` を返す
  3. 例外は 500 にし、ログにルート (`/api/listings`)・クエリ・エラーの内容を出す
  4. `server/app.ts` にルートを組み込む。参考: `server/routes/shops.ts`
- [ ] REFACTOR
  - `npm test` が全て PASS、`npm run typecheck` がエラー 0

## T007 SCR-FN3-01 の一覧とカード

ファイル: `src/App.tsx`・`src/api.ts`・`src/features/online-listings/OnlineListingsPage.tsx`・`src/features/online-listings/ListingCard.tsx`

- [ ] RED
  - ヘッダーの「ネット販売一覧」 → `/online` に移り、見出し「ネットで買えるユニフォーム」が出る
  - 販売中 3 件 → 「3件のユニフォーム」とカード 3 枚
  - カード → 「{チーム名} {シーズン} {種別}」「¥{価格}（税込）」「販売サイト: {販売サイト名}」「最終確認日: YYYY/MM/DD」「販売ページを開く」。取扱店舗があるときだけ「取扱店舗: {店舗名}」
  - 総数 20 → カード 20 枚、「もっと見る」無し
  - 総数 21 → カード 20 枚と「もっと見る」。押すと 21 枚、「もっと見る」が消える
  - 総数 0 → 「条件に合うユニフォームが見つかりません」
  - API が 2xx 以外・通信エラー → 「ユニフォーム情報を取得できませんでした。時間をおいて再度お試しください」
- [ ] GREEN
  1. `/online` のルートと、ヘッダーの「ネット販売一覧」のリンクを足す
  2. 開いたとき `GET /api/listings` を取得位置 0 で呼ぶ
  3. 成功なら件数「{total}件のユニフォーム」とカードを出す。総数 0 なら 0 件の文言を出す
  4. 表示中の枚数 < 総数のときだけ「もっと見る」を出す。押したら取得位置を表示中の枚数にして呼び、カードを後ろに足す
  5. 失敗ならメッセージに取得エラーの文言を出し、件数とカードは出さない
  6. 価格と日付は `src/format.ts` (T003) で整える。「販売ページを開く」はこの時点では URL へのリンクとして出し、新しいタブと `rel` は T016 で決める
  7. 参考: `src/features/shop-map/` の一覧と取得エラーの出し方
- [ ] REFACTOR
  - `npm test` が全て PASS、`npm run typecheck` がエラー 0、`npm run build` が成功

## T008 E2E: Feature 1.1 のステップ

ファイル: `e2e/steps/fn3-online-listings.steps.ts`・`e2e/features/fn3-online-listings.feature` (`@wip` を外すだけ)

- [ ] RED
  - Scenario 1.1.1.1〜1.1.2.3 の 6 本を `@wip` 付きで流すと、未実装のステップで落ちる
- [ ] GREEN
  1. When「ネット販売一覧を開く」・「もっと見る」を押す、Then の件数・カード枚数・カードの文言・「もっと見る」の有無・メッセージのステップを書く
  2. 1.1.1.3 の取得失敗は、ブラウザ側で `/api/listings` の応答を 500 に差し替えて再現する
  3. 6 本の `@wip` を外す。Scenario 名と手順の文言は変えない
- [ ] REFACTOR
  - `npm run e2e` で 6 本と既存の Scenario が PASS

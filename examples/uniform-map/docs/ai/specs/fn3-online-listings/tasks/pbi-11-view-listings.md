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
**DoD**: 配下タスクが全て PASS ＋ 対応 E2E シナリオの @wip を解除 (済み) ＋ この PBI 単独で PR を出せる

## T005 販売中だけを抜き出し、20 件ずつに切る

ファイル: `server/domain/listings.ts`・`server/routes/listings.ts`

- [x] RED (E2E で確かめる)
  - 販売中 3 件・販売終了 1 件 → 3 件、総数 3 (Scenario 1.1.1.1)
  - 販売中 20 件 → 20 件、「もっと見る」無し (Scenario 1.1.2.1)
  - 販売中 21 件 → 20 件と「もっと見る」、続きで 21 件目 (Scenario 1.1.2.2)
  - 販売中 0 件 → 0 件 (Scenario 1.1.2.3)
- [ ] RED (残り): `matchesListing` の販売中だけ・`offset` での切り出しの単体テスト
- [x] GREEN
  1. `matchesListing` で状態が `active` のものだけを残す
  2. `sortListings` で登録日時の降順に並べる
  3. 総数を数えてから、`offset` から `LISTING_PAGE_SIZE` (20) 件を切り出す。20 は 1 か所の定数 (Q-09 で変わるため)
  4. 各要素は `server/store.ts` の `listingView` で組み立てる。取扱店舗 ID が store に無いときは取扱店舗を `null` にする
- [x] REFACTOR
  - `npm test` が全て PASS、`npm run typecheck` がエラー 0

## T006 GET /api/listings (ページ送り)

ファイル: `server/routes/listings.ts`・`server/app.ts`

- [x] RED (E2E で確かめる)
  - `offset` 無し → 先頭から 20 件と `total`
  - `offset=20` → 21 件目以降
- [ ] RED (残り): store の読み出しで例外 → 500 とログ (ルート・クエリ・エラーの内容)。いまは Hono の既定の 500 で、ログの形を決めていない
- [x] GREEN
  1. クエリの `offset` を数値にする。無い・不正なら 0。`limit` は取らない (20 件固定)
  2. T005 を当て、200 `{ items, total }` を返す
  3. `server/app.ts` の `createApi` にルートを組み込む
- [x] REFACTOR
  - `npm test` が全て PASS、`npm run typecheck` がエラー 0

## T007 SCR-FN3-01 の一覧とカード

ファイル: `src/App.tsx`・`src/features/online-listings/OnlineListPage.tsx`・`src/features/online-listings/ListingCard.tsx`

- [x] RED (E2E で確かめる)
  - 販売中 3 件 → 「3件のユニフォーム」とカード 3 枚 (Scenario 1.1.1.1)
  - カード → 「{チーム名} {シーズン} {種別}」「¥{価格}（税込）」「販売サイト: {販売サイト名}」「取扱店舗: {店舗名}」「最終確認日: YYYY/MM/DD」「販売ページを開く」(Scenario 1.1.1.2)
  - 総数 20 → カード 20 枚、「もっと見る」無し。総数 21 → 20 枚と「もっと見る」、押すと 21 枚で「もっと見る」が消える (Scenario 1.1.2.1・1.1.2.2)
  - 総数 0 → 「条件に合うユニフォームが見つかりません」(Scenario 1.1.2.3)
  - 通信エラー → 「ユニフォーム情報を取得できませんでした。時間をおいて再度お試しください」(Scenario 1.1.1.3)
- [ ] RED (残り): ヘッダーの「ネット販売一覧」から `/online` へ移ること、「読み込み中…」の表示は E2E に無い (打鍵テスト No.1・27)
- [x] GREEN
  1. `src/App.tsx` に `/online` のルートと、ヘッダーの「ネット販売一覧」のリンクを置く
  2. 開いたとき `GET /api/listings` を取得位置 0 で呼ぶ。待つ間は「読み込み中…」
  3. 成功なら件数「{total}件のユニフォーム」とカードを出す。0 件なら 0 件の文言を出す
  4. 表示中の枚数 < 総数のときだけ「もっと見る」を出す。押したら `offset` を表示中の枚数にして呼び、カードを後ろに足す
  5. 失敗ならメッセージに取得エラーの文言を出し、件数とカードは出さない
  6. 価格と日付は `src/format.ts` で整える
- [x] REFACTOR
  - `npm run typecheck` がエラー 0、`npm run build` が成功

## T008 E2E: Feature 1.1 のステップ

ファイル: `e2e/steps/listings.steps.ts`・`e2e/steps/ui.steps.ts`

- [x] RED
  - Scenario 1.1.1.1〜1.1.2.3 の 6 本が、ステップ定義が無いと落ちる
- [x] GREEN
  1. `listings.steps.ts` に When「ネット販売一覧を開く」、Then「カードが{int}枚表示される」「{q}のカードに次の内容が表示される:」を書く
  2. 押す・文言の表示・ボタンの有無は `ui.steps.ts` の汎用のステップを使う
  3. 1.1.1.3 の取得失敗は、`ui.steps.ts` の「「ユニフォーム情報」の取得が失敗する」でブラウザ側の `/api/listings` を通信エラーにして再現する
  4. 6 本の `@wip` を外した。Scenario 名と手順の文言は変えていない
- [x] REFACTOR
  - `npm run e2e` で 6 本と既存の Scenario が PASS

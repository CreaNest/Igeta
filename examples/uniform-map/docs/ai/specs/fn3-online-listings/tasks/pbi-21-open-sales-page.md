---
meta:
  depends_on:
    - docs/person/prd/FN_3_ネット販売一覧_MVP_PRD.md
    - docs/ai/architecture.md
  sync_hash:
    docs/person/prd/FN_3_ネット販売一覧_MVP_PRD.md: d957fa6ee4d993c6f6c269721d0b5e984f3a59705de30898102199861aec4d0f
    docs/ai/architecture.md: 0e5e10083494287e8c880cf15efcc6e8d0a1bff0c35959480601e5050cd18f8d
---

# PBI-21: Feature 2.1 販売状況を確かめて販売ページへ移る [P]

**PRD**: EPIC 2 > Feature 2.1
**対応 FR**: FR-10, FR-11, FR-12, FR-13, FR-W-06
**対応 E2E シナリオ**: 2.1.1.1, 2.1.1.2, 2.1.1.3, 2.1.2.1, 2.1.2.2, 2.1.2.3, 2.1.2.4
**依存**: PBI-11、FN_1 の SCR-FN1-02 (`/shops/{店舗ID}` と `src/features/shop-detail/ShopDetailPage.tsx`)
**DoD**: 配下タスクが全て PASS ＋ 対応 E2E シナリオの @wip を解除 (済み) ＋ この PBI 単独で PR を出せる

## T015 「販売状況要確認」の判定

ファイル: `server/domain/listings.ts`・`server/store.ts`・`tests/unit/listings.test.ts`

- [x] RED
  - 経過 0 日・30 日 → 要確認でない
  - 経過 31 日 → 要確認
  - UTC 2026-10-31T15:00:00Z は日本時間で 2026-11-01。最終確認日 2026-10-01 からの経過は 31 日
- [ ] RED (残り): 最終確認日が今日より後 (経過日数が負) → 要確認でない、の単体テスト
- [x] GREEN
  1. `needsCheck(経過日数)` は経過日数 ≥ `STALE_DAYS` (31) なら真。31 は 1 か所の定数 (Q-06 で変わるため)
  2. `server/store.ts` の `listingView` が、`Clock.now()` から `jstDate` で今日を出し、`daysBetween` で経過日数を出して `needsCheck` を呼ぶ
  3. FN_4 の「販売中（要確認）」も同じ `ListingView.needsCheck` を使う
- [x] REFACTOR
  - `npm test` が全て PASS、`npm run typecheck` がエラー 0

## T016 カードの印・販売ページのリンク・取扱店舗のリンク

ファイル: `shared/types.ts`・`server/store.ts`・`src/features/online-listings/ListingCard.tsx`

- [x] RED (E2E で確かめる)
  - 最終確認日が今日・30 日前 → カードに「販売状況要確認」が出ない (Scenario 2.1.1.1・2.1.1.2)
  - 最終確認日が 31 日前 → カードに「販売状況要確認」が出る (Scenario 2.1.1.3)
  - URL `https://store-a.example.com/items/tokyo-bay-2026-home` → 「販売ページを開く」の `href` がその URL、`target="_blank"`、`rel` に `noopener`・`noreferrer` (Scenario 2.1.2.1)
  - 取扱店舗「渋谷キックオフ」 → 「取扱店舗: 渋谷キックオフ」を押すと同じタブでその店舗詳細へ移る (Scenario 2.1.2.2)
- [ ] RED (残り): `rel` の `nofollow` は E2E で見ていない (打鍵テスト No.19)
- [x] GREEN
  1. `ListingView` に `needsCheck` を持たせる。値はサーバーが T015 で決める (画面で日付を計算しない)
  2. カードは `needsCheck` が真のときだけ印「販売状況要確認」を出す
  3. 「販売ページを開く」(`ExternalLink`) は `target="_blank"`・`rel="noopener noreferrer nofollow"` のリンクにする
  4. 「取扱店舗: {店舗名}」を、react-router のリンクで `/shops/{店舗ID}` に向ける。取扱店舗が無ければ出さない
- [x] REFACTOR
  - `npm run typecheck` がエラー 0、`npm run build` が成功

## T017 GET /api/shops/:id/listings

ファイル: `server/routes/shops.ts`・`server/domain/listings.ts`

- [x] RED (E2E で確かめる)
  - 取扱店舗が「渋谷キックオフ」の販売中 1 件・販売終了 1 件 → 販売中の 1 件 (Scenario 2.1.2.3)
  - 「札幌ゴールショップ」を取扱店舗とする通販リンクが無い → 空配列 (Scenario 2.1.2.4)
- [ ] RED (残り): 21 件以上でも全件返す、登録日時の降順、存在しない店舗 ID → 404 の単体テスト
- [x] GREEN
  1. 状態が `active` で、取扱店舗 ID がその店舗の通販リンクを抜き出す
  2. `sortListings(..., 'new')` で登録日時の降順に並べ、全件を `ListingView` の配列で返す (ページ送りしない)
  3. 存在しない店舗 ID は 404 `{ "errors": { "form": "店舗が見つかりません" } }` (FN_1 の `GET /api/shops/:id` に合わせた)
- [x] REFACTOR
  - `npm test` が全て PASS、`npm run typecheck` がエラー 0

## T018 SCR-FN1-02 の区画「ネットで買えるユニフォーム」

ファイル: `src/features/online-listings/ShopListings.tsx`・`src/features/shop-detail/ShopDetailPage.tsx` (区画を差し込むだけ)

- [x] RED (E2E で確かめる)
  - 販売中 1 件・販売終了 1 件の店舗 → 区画「ネットで買えるユニフォーム」に 1 行 (Scenario 2.1.2.3)
  - 通販リンクが無い店舗 → 「この店舗のネット販売情報はありません」(Scenario 2.1.2.4)
- [ ] RED (残り): 行の価格と「販売ページを開く」の属性は E2E で見ていない (打鍵テスト No.21)
- [x] GREEN
  1. 店舗詳細を開いたとき `GET /api/shops/:id/listings` を呼ぶ
  2. 1 件以上なら行 (「{チーム名} {シーズン} {種別}」「¥{価格}（税込）」「販売ページを開く」) を並べる。価格は `formatPrice`
  3. 0 件なら「この店舗のネット販売情報はありません」を出す
  4. 取得失敗は 0 件と同じ文言を出す (未確定。PRD 未記載で、実装の扱い)。店舗詳細の他の区画は出す
- [x] REFACTOR
  - `npm run typecheck` がエラー 0、`npm run build` が成功

## T019 E2E: Feature 2.1 のステップ

ファイル: `e2e/steps/listings.steps.ts`・`e2e/steps/shop.steps.ts`・`e2e/steps/data.steps.ts`

- [x] RED
  - Scenario 2.1.1.1〜2.1.2.4 の 7 本が、ステップ定義が無いと落ちる
- [x] GREEN
  1. `listings.steps.ts` に Then「{q}のカードに{q}が表示される」「{q}のカードに{q}は表示されない」を書く。最終確認日は T004 の投入で「N日前」を指定する
  2. Then「「販売ページを開く」は{q}を新しいタブで開く」は、`href`・`target`・`rel` の属性で確かめる (外部サイトへは移らない)
  3. Then「店舗詳細の「ネットで買えるユニフォーム」は次のとおりである:」を書く。店舗詳細を開くのは `shop.steps.ts` の「{q}の店舗詳細を開く」
  4. 7 本の `@wip` を外した。Scenario 名と手順の文言は変えていない
- [x] REFACTOR
  - `npm run e2e` で 7 本と既存の Scenario が PASS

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
**依存**: PBI-11、FN_1 の SCR-FN1-02 (`/shops/{店舗ID}` と `src/features/shop-detail/`)
**DoD**: 配下タスクが全て PASS ＋ 対応 E2E シナリオの @wip を解除 ＋ この PBI 単独で PR を出せる

## T015 「販売状況要確認」の判定

ファイル: `server/domain/listings.ts`・`tests/unit/listings.test.ts`

- [ ] RED
  - 今日 (日本時間) 2026-10-31、最終確認日 2026-10-31 (経過 0 日) → 要確認でない
  - 最終確認日 2026-10-01 (経過 30 日) → 要確認でない
  - 最終確認日 2026-09-30 (経過 31 日) → 要確認
  - 現在時刻 UTC 2026-10-31T14:59:59Z、最終確認日 2026-10-01 → 要確認でない。UTC 2026-10-31T15:00:00Z → 要確認 (日本時間で日付が変わる)
  - 最終確認日が今日より後 (経過日数が負) → 要確認でない
- [ ] GREEN
  1. 現在時刻を `server/clock.ts` から受け取り、T002 で日本時間の今日と経過日数を出す
  2. 経過日数 ≥ 31 なら要確認。31 は 1 か所の定数にする (Q-06 で変わるため)
  3. FN_4 の「販売中（要確認）」も同じ判定を呼ぶので、通販リンク 1 件と現在時刻だけで判定できる形にする
- [ ] REFACTOR
  - `npm test` が全て PASS、`npm run typecheck` がエラー 0

## T016 カードの印・販売ページのリンク・取扱店舗のリンク

ファイル: `shared/types.ts`・`server/routes/listings.ts`・`server/domain/listings.ts`・`src/features/online-listings/ListingCard.tsx`

- [ ] RED
  - 最終確認日が今日・30 日前 → カードに「販売状況要確認」が出ない
  - 最終確認日が 31 日前 → カードに「販売状況要確認」が出る
  - URL `https://store-a.example.com/items/tokyo-bay-2026-home` → 「販売ページを開く」の `href` がその URL、`target="_blank"`、`rel="noopener noreferrer nofollow"`
  - 取扱店舗「渋谷キックオフ」 → 「取扱店舗: 渋谷キックオフ」が `/shops/{店舗ID}` へのリンク。同じタブで移る
  - 取扱店舗無し → 「取扱店舗:」を出さない
- [ ] GREEN
  1. 一覧の各要素に「要確認か」を足す。値はサーバーが T015 で決める (画面で日付を計算しない)
  2. カードは「要確認か」が真のときだけ印「販売状況要確認」を出す
  3. 「販売ページを開く」を、新しいタブで開き `rel` に `noopener`・`noreferrer`・`nofollow` を持つリンクにする
  4. 「取扱店舗: {店舗名}」を、react-router のリンクで `/shops/{店舗ID}` に向ける
- [ ] REFACTOR
  - `npm test` が全て PASS、`npm run typecheck` がエラー 0、`npm run build` が成功

## T017 GET /api/shops/:id/listings

ファイル: `server/domain/listings.ts`・`server/routes/listings.ts`・`tests/unit/listings.test.ts`

- [ ] RED
  - 取扱店舗が「渋谷キックオフ」の販売中 1 件・販売終了 1 件 → 販売中の 1 件
  - 同じ店舗の販売中が 21 件 → 21 件全て (20 件で切らない)
  - 登録日時が 3 日前・1 日前 → 1 日前・3 日前の順
  - 「札幌ゴールショップ」を取扱店舗とする通販リンクが無い → 200 空配列
  - 取扱店舗が無い通販リンク → どの店舗にも出ない
- [ ] GREEN
  1. 状態が `on_sale` で、取扱店舗 ID がその店舗の通販リンクを抜き出す
  2. 登録日時の降順に並べ、全件返す
  3. 各要素はチーム名・シーズン・種別・価格・URL を持つ
  4. 存在しない店舗 ID の扱いは architecture.md §2 に 200 しか無いため、空配列の 200 にする。例外は 500 にし、ログにルート (`/api/shops/:id/listings`)・店舗 ID・エラーの内容を出す
- [ ] REFACTOR
  - `npm test` が全て PASS、`npm run typecheck` がエラー 0

## T018 SCR-FN1-02 の区画「ネットで買えるユニフォーム」

ファイル: `src/features/shop-detail/ShopOnlineListings.tsx`・`src/features/shop-detail/` の店舗詳細画面 (区画を差し込むだけ)・`src/api.ts`

- [ ] RED
  - 販売中 1 件・販売終了 1 件の店舗 → 区画「ネットで買えるユニフォーム」に 1 行
  - 行 → 「{チーム名} {シーズン} {種別}」「¥{価格}（税込）」「販売ページを開く」
  - 「販売ページを開く」 → `target="_blank"`、`rel="noopener noreferrer nofollow"`
  - 通販リンクが無い店舗 → 「この店舗のネット販売情報はありません」
- [ ] GREEN
  1. 店舗詳細を開いたとき `GET /api/shops/:id/listings` を呼ぶ
  2. 1 件以上なら行を並べる。価格は `src/format.ts` で整える
  3. 0 件なら「この店舗のネット販売情報はありません」を出す
  4. 取得失敗の表示は PRD に記載が無いため、確認を待つ。決まるまでは区画に何も出さず、店舗詳細の他の区画は出す
  5. 参考: FN_2 のレビュー欄の差し込み方
- [ ] REFACTOR
  - `npm test` が全て PASS、`npm run typecheck` がエラー 0、`npm run build` が成功

## T019 E2E: Feature 2.1 のステップ

ファイル: `e2e/steps/fn3-online-listings.steps.ts`・`e2e/features/fn3-online-listings.feature` (`@wip` を外すだけ)

- [ ] RED
  - Scenario 2.1.1.1〜2.1.2.4 の 7 本を `@wip` 付きで流すと、未実装のステップで落ちる
- [ ] GREEN
  1. Then「そのカードに「販売状況要確認」は表示されない / が表示される」のステップを書く。最終確認日は T004 の投入で「N 日前」を指定する
  2. Then「「販売ページを開く」はその URL を新しいタブで開くリンクで、`noopener` と `noreferrer` が付いている」は、`href`・`target`・`rel` の属性で確かめる (外部サイトへは移らない)
  3. When「「取扱店舗: {店舗名}」を押す」、「「{店舗名}」の店舗詳細を開く」と、区画の行数・文言の Then を書く
  4. 7 本の `@wip` を外す。Scenario 名と手順の文言は変えない
- [ ] REFACTOR
  - `npm run e2e` で 7 本と既存の Scenario が PASS

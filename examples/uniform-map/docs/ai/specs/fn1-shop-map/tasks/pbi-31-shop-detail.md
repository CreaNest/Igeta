---
meta:
  depends_on:
    - docs/person/prd/FN_1_店舗マップ_MVP_PRD.md
    - docs/ai/architecture.md
  sync_hash:
    docs/person/prd/FN_1_店舗マップ_MVP_PRD.md: sha256:278869fcf14ac4b7329d922ef7d1cde3e139746695581931772e8573770f65dd
    docs/ai/architecture.md: sha256:0e5e10083494287e8c880cf15efcc6e8d0a1bff0c35959480601e5050cd18f8d
---

# PBI-31: Feature 3.1 店舗の基本情報と取扱ユニフォームを見る

**PRD**: EPIC 3 > Feature 3.1
**対応 FR**: FR-20, FR-21, FR-22, FR-23, FR-24, FR-25, FR-26, FR-29 (SCR-FN1-02), FR-W-08, FR-W-09
**対応 E2E シナリオ**: 3.1.1.1〜3.1.3.3
**依存**: PBI-00
**DoD**: 配下タスクが全て PASS ＋ Scenario 3.1.1.1〜3.1.3.3 の @wip を解除 (済み) ＋ 打鍵 TM-16〜TM-20 が期待結果どおり ＋ この PBI 単独で PR を出せる

参考にする既存の実装: PBI-00 の `server/domain/rating.ts`・`src/format.ts`・`src/api.ts`。

## タスク

### T007 店舗詳細の組み立てと取扱ユニフォームの並び

- [ ] 対象: `server/routes/shops.ts` (取扱ユニフォームの並びは `GET /api/shops/:id` の中に置いた)、`server/store.ts` (`shopSummary`・`uniformView`)、`tests/unit/domain/shops.test.ts`

実装は済み。並びは E2E (Scenario 3.1.3.1) で確かめている。並びの単体テストは無い

**RED**

- 「東京ベイユナイテッド 2026 アウェイ」「東京ベイユナイテッド 2026 ホーム」を扱う → ホーム、アウェイの順 (Scenario 3.1.3.1)
- 同じチームの GK・サード・アウェイ・ホーム → ホーム、アウェイ、サード、GK の順
- 2 チームのユニフォーム → チーム名の昇順、チームの中は種別の順
- 取扱ユニフォームが 0 件 → 空の並び (Scenario 3.1.3.2)
- 取扱チーム「東京ベイユナイテッド」 → チーム名の並びに「東京ベイユナイテッド」(Scenario 3.1.1.1)
- 公開中の評価 4・4・5 と非表示 1 → 平均 4.3、件数 3
- 存在しない店舗 ID → 該当なし

**GREEN**

1. 店舗 ID で店舗を探す。無ければ該当なしを返す
2. 都道府県コードから都道府県名を、取扱チーム ID からチーム名を引く
3. 取扱ユニフォーム ID からユニフォームを引き、チーム名の昇順、同じチームは種別をホーム・アウェイ・サード・GK の順に並べる
4. 平均評価と件数は `server/domain/rating.ts` (T003) で求める
5. 営業時間・電話番号・取扱チームが無いときは、値なしのまま返す。「未登録」の文言は画面が出す
6. チーム名の比較は `localeCompare(…, 'ja')`。シーズンはマスタに 2026 しか無い (spec.md §9 U-07)

**REFACTOR**: `npm test` が PASS、`npm run typecheck` のエラーが 0 件

### T008 店舗詳細の API

- [ ] 対象: `server/routes/shops.ts`、`server/app.ts`、`tests/unit/routes/shops.test.ts`

実装は済み。404 の本文は `{ errors: { form: '店舗が見つかりません' } }`。E2E (Scenario 3.1.1.1・3.1.1.2) で確かめている。単体テスト `tests/unit/routes/shops.test.ts` は無い

**RED**

- 登録済みの店舗 ID で `GET /api/shops/:id` → 200。店舗名・都道府県名・住所・営業時間・電話番号・取扱チーム名・平均評価・件数・取扱ユニフォームを含む
- 存在しない店舗 ID → 404
- 店舗 ID に数字以外の文字列 → 404
- 非表示のレビューだけの店舗 → 平均なし・件数 0

**GREEN**

1. パスの店舗 ID で T007 を呼ぶ
2. 該当なしなら 404 を返す。本文は画面で使わない
3. 該当すれば 200 で `shared/types.ts` の店舗詳細の形を返す
4. 読み取りだけ。トランザクション・排他は不要
5. ログのキーは architecture.md に定めが無いため足さない

**REFACTOR**: `npm test` が PASS、`npm run typecheck` のエラーが 0 件

### T009 店舗詳細の画面

- [x] 対象: `src/features/shop-detail/ShopDetailPage.tsx`、`src/App.tsx`、`src/api.ts`、`src/format.ts`

**RED** (E2E と打鍵で確かめる)

- 「渋谷キックオフ」を開く → 見出し「渋谷キックオフ」、「住所」「東京都渋谷区神南9-9-9」、「営業時間」「10:00〜20:00」、「電話番号」「03-0000-0000」、「取扱チーム」「東京ベイユナイテッド」
- 電話番号の無い店舗 → 「電話番号」に「未登録」。営業時間・取扱チームも同じ
- 評価 4・4・5 → 「★4.3」と「レビュー3件」。0 件 → 「レビューはまだありません」
- 取扱ユニフォーム 0 件 → 「取扱ユニフォームの情報はありません」
- 404 → 「店舗が見つかりません」と「マップに戻る」だけ
- 通信の失敗・5xx → 「店舗情報を取得できませんでした。時間をおいて再度お試しください」
- 「マップに戻る」を押す → `/` の店舗マップ

**GREEN**

1. パスの店舗 ID で `GET /api/shops/:id` を呼ぶ
2. 404 なら「店舗が見つかりません」と「マップに戻る」だけを出し、他の欄を出さない
3. 404 以外の失敗なら取得失敗の文言だけを出す (「マップに戻る」は出さない。spec.md §9 U-09)
4. 成功なら、見出し・基本情報 (「住所」「営業時間」「電話番号」「取扱チーム」)・評価・「取扱ユニフォーム」を出す。値の無い項目は「未登録」、取扱チームは「、」で区切る
5. 「ネットで買えるユニフォーム」(FN_3 `ShopListings`) と「レビュー」(FN_2 `ReviewSection`) の欄を埋め込む
6. 「マップに戻る」は `/` へのリンクにした (PRD は BTN)
7. 幅 375px で横スクロールが出ない並びにする (FR-29)

**REFACTOR**: `npm test` が PASS、`npm run typecheck` のエラーが 0 件

### T010 E2E のステップと打鍵

- [x] 対象: `e2e/steps/shop.steps.ts`、`e2e/steps/ui.steps.ts`、`e2e/features/fn1-shop-map.feature` (`@wip` は外し済み)

**RED**

- Scenario 3.1.1.1〜3.1.1.3 (基本情報・存在しない店舗 ID・電話番号の未登録) が失敗する状態から始める
- Scenario 3.1.2.1〜3.1.2.3 (★4.3・小数第 2 位が 5・0 件)
- Scenario 3.1.3.1〜3.1.3.3 (並び順・0 件・「マップに戻る」)

**GREEN**

1. 「「{店舗名}」の店舗詳細を開く」は、`GET /api/shops` で店舗名から ID を引き (`fixtures.ts` の `shopIdByName`)、`/shops/{店舗ID}` を開く
2. 「存在しない店舗 ID」は、投入していない ID を使う
3. マップへ戻ったことは「見出し「ユニフォーム販売店マップ」が表示される」で確かめる
4. 9 本の Scenario の `@wip` を外した。Scenario の文言は変えない
5. [test-manual.md](../test-manual.md) の TM-16〜TM-20 を打鍵する

**REFACTOR**: `npm run e2e` で Scenario 3.1.1.1〜3.1.3.3 が PASS、`npm test` が PASS

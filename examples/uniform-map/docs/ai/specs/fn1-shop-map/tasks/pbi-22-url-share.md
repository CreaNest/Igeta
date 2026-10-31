---
meta:
  depends_on:
    - docs/person/prd/FN_1_店舗マップ_MVP_PRD.md
    - docs/ai/architecture.md
  sync_hash:
    docs/person/prd/FN_1_店舗マップ_MVP_PRD.md: sha256:278869fcf14ac4b7329d922ef7d1cde3e139746695581931772e8573770f65dd
    docs/ai/architecture.md: sha256:0e5e10083494287e8c880cf15efcc6e8d0a1bff0c35959480601e5050cd18f8d
---

# PBI-22: Feature 2.2 検索条件を URL で共有する

**PRD**: EPIC 2 > Feature 2.2
**対応 FR**: FR-17, FR-18, FR-19, FR-W-05, FR-W-06
**対応 E2E シナリオ**: 2.2.1.1〜2.2.1.3
**依存**: PBI-21
**DoD**: 配下タスクが全て PASS ＋ Scenario 2.2.1.1〜2.2.1.3 の @wip を解除 (済み) ＋ 打鍵 TM-14 が期待結果どおり ＋ この PBI 単独で PR を出せる

参考にする既存の実装: PBI-21 の `server/domain/shops.ts` (検索)・`src/features/shop-map/MapPage.tsx`。

## タスク

### T020 URL の範囲外の値

- [x] 対象: `server/domain/shops.ts` (`parseShopQuery`)、`tests/unit/shops.test.ts`

**RED**

- 都道府県コード 1 → 北海道で絞る。47 → 沖縄県で絞る
- 都道府県コード 0・48 → 都道府県の条件なし (Scenario 2.2.1.3 は 48)
- 都道府県コードが整数でない (「abc」「1.5」) → 都道府県の条件なし
- 存在しないチーム ID → チームの条件なし (FR-W-06)
- 都道府県コード 48 とキーワード「札幌」 → キーワードだけで絞る

**GREEN**

1. 都道府県コードが 1〜47 の整数でなければ、都道府県の条件を外す
2. チーム ID がストアのチームに無ければ、チームの条件を外す
3. 残った条件で T016 の検索をする
4. 範囲外の値はエラーにせず 200 で返す (PRD §6-2)。ログは出さない

**REFACTOR**: `npm test` が PASS、`npm run typecheck` のエラーが 0 件

### T021 URL と検索条件の行き来

- [x] 対象: `src/features/shop-map/MapPage.tsx`

**RED** (E2E と打鍵で確かめる)

- 「東京都」で検索 → URL に `pref=13` が入る
- その URL を開き直す → 「都道府県」が「東京都」、「2件の店舗」(Scenario 2.2.1.1)
- 「条件をクリア」を押す → 「すべての都道府県」に戻り、「3件の店舗」、URL から検索条件が消える (Scenario 2.2.1.2)
- `/?pref=48` を開く → 「すべての都道府県」、「3件の店舗」(Scenario 2.2.1.3)
- `/?team={存在しない ID}` を開く → 「すべてのチーム」、全店舗
- キーワードが 51 文字以上で「検索」 → URL は変わらない (FR-W-04)

**GREEN**

1. 開いたとき、URL の `q`・`pref`・`team` を検索条件に入れ、その条件で `GET /api/shops` を呼ぶ
2. URL の `pref`・`team` が選択肢に無い値なら、選択を「すべての都道府県」「すべてのチーム」にする。API は T020 で同じ値を条件なしと扱う
3. 検索が通ったら、検索した条件を URL の `?q=&pref=&team=` に書く。値の無い条件は書かない (spec.md §9 U-06)。URL が今と同じなら取り直しだけをする
4. 「条件をクリア」は、キーワードを空、都道府県を「すべての都道府県」、チームを「すべてのチーム」に戻し、URL から検索条件を消し、全店舗を取り直す
5. URL の `q` が 51 文字以上のときは、API の 400 を取得の失敗として出している (spec.md §9 U-05。未確定)

**REFACTOR**: `npm test` が PASS、`npm run typecheck` のエラーが 0 件

### T022 E2E のステップと打鍵

- [x] 対象: `e2e/steps/ui.steps.ts` (「今の URL を開き直す」「URL「…」を開く」)、`e2e/steps/shop.steps.ts` (「URL に検索条件が無い」)、`e2e/features/fn1-shop-map.feature` (`@wip` は外し済み)

**RED**

- Scenario 2.2.1.1〜2.2.1.3 (開き直し・条件をクリア・範囲外の都道府県コード) が失敗する状態から始める

**GREEN**

1. 「今の URL を開き直す」は、今の URL を取り、新しく開く
2. 「URL に検索条件が無い」は、URL に `q`・`pref`・`team` のどれも無いかで確かめる
3. 「URL「/?pref=48」を開く」は、その URL を直接開く
4. 3 本の Scenario の `@wip` を外した。Scenario の文言は変えない
5. [test-manual.md](../test-manual.md) の TM-14 を打鍵する

**REFACTOR**: `npm run e2e` で Scenario 2.2.1.1〜2.2.1.3 が PASS、`npm test` が PASS

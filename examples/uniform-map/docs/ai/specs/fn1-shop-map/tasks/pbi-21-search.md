---
meta:
  depends_on:
    - docs/person/prd/FN_1_店舗マップ_MVP_PRD.md
    - docs/ai/architecture.md
  sync_hash:
    docs/person/prd/FN_1_店舗マップ_MVP_PRD.md: sha256:278869fcf14ac4b7329d922ef7d1cde3e139746695581931772e8573770f65dd
    docs/ai/architecture.md: sha256:0e5e10083494287e8c880cf15efcc6e8d0a1bff0c35959480601e5050cd18f8d
---

# PBI-21: Feature 2.1 都道府県・チーム・キーワードで絞り込む

**PRD**: EPIC 2 > Feature 2.1
**対応 FR**: FR-11, FR-12, FR-13, FR-14, FR-15, FR-16, FR-W-03, FR-W-04
**対応 E2E シナリオ**: 2.1.1.1〜2.1.2.3
**依存**: PBI-11
**DoD**: 配下タスクが全て PASS ＋ Scenario 2.1.1.1〜2.1.2.3 の @wip を解除 (2.1.1.2 は spec.md §9 U-01 が決まってから) ＋ 打鍵 TM-11〜TM-13 が期待結果どおり ＋ この PBI 単独で PR を出せる

参考にする既存の実装: PBI-11 の `server/domain/shops.ts` (一覧の並び)・`src/features/shop-map/ShopMapPage.tsx`。

キーワードの上限 50 文字は Q-01 の仮の値。値が変わったら T016・T018 の境界値を直す。

## タスク

### T016 検索のルール

- [ ] 対象: `server/domain/shops.ts`、`tests/unit/domain/shops.test.ts`

**RED**

- 東京都 2 店舗・北海道 1 店舗、都道府県 13 → 2 件 (Scenario 2.1.1.1)
- 北海道の店舗だけ、都道府県 47 → 0 件 (Scenario 2.1.1.3)
- キーワード「　札幌　」(全角の空白) → 「札幌ゴールショップ」だけ (Scenario 2.1.2.3)
- キーワードが住所だけに部分一致 → 該当。取扱チーム名だけに部分一致 → 該当
- キーワードが空白だけ → キーワードの条件なし (FR-15)
- 3 条件の AND → 3 つ全てを満たす店舗だけ。結果は T011 と同じ並び順
- 50 文字のキーワード → 文字数で弾かず検索する (検証は画面。architecture.md §3)

**GREEN**

1. キーワードの前後の空白 (半角・全角) を除く。空になったらキーワードの条件なしとする
2. 都道府県コードがあれば、その都道府県の店舗に絞る
3. チーム ID があれば、取扱チーム ID にそれを含む店舗に絞る
4. キーワードがあれば、店舗名・住所・取扱チーム名のどれかに部分一致する店舗に絞る。大文字・小文字・全角半角の同一視は PRD に無いため、しない
5. 残った店舗を T011 の並び順で並べ、件数を数える
6. Scenario 2.1.1.2 は、手順 4 のとおりなら「川崎キッカーズ」も該当し、期待結果と食い違う (spec.md §9 U-01)。PRD で決まるまで RED に入れない

**REFACTOR**: `npm test` が PASS、`npm run typecheck` のエラーが 0 件

### T017 検索の API と選択肢の API

- [ ] 対象: `server/routes/shops.ts`、`tests/unit/routes/shops.test.ts`

**RED**

- `GET /api/shops?pref=13` → 東京都の店舗だけ、`total` が件数
- `GET /api/shops?q=札幌&pref=1&team={ID}` → 3 条件の AND
- `GET /api/shops?q=` (空) → 全店舗
- `GET /api/prefectures` → 47 件、コード順
- `GET /api/teams` → 全チーム、リーグ付き

**GREEN**

1. クエリの `q`・`pref`・`team` を T016 に渡す。無い値は条件なしとする
2. 結果を `{ shops, total }` の 200 で返す。0 件も 200
3. 都道府県とチームはストアのマスタをそのまま返す。チームの並び順は spec.md §9 U-07 で、決まるまで RED に入れない
4. `pref`・`team` の範囲外の値の扱いは PBI-22 (T020) で足す
5. 読み取りだけ。ログのキーは足さない

**REFACTOR**: `npm test` が PASS、`npm run typecheck` のエラーが 0 件

### T018 検索条件の画面

- [ ] 対象: `src/features/shop-map/SearchForm.tsx`、`src/features/shop-map/ShopMapPage.tsx`、`src/api.ts`

**RED** (E2E と打鍵で確かめる)

- 「都道府県」の選択肢 → 「すべての都道府県」と 47 都道府県 (コード順)。「チーム」 → 「すべてのチーム」と全チーム (TM-13)
- 「東京都」を選んで「検索」 → 「2件の店舗」、ピン 2 個 (Scenario 2.1.1.1)
- キーワード欄で Enter → 「検索」を押したときと同じ結果
- 結果 0 件 → 「条件に合う店舗が見つかりません」、ピン無し、地図の範囲は変わらない (Scenario 2.1.1.3、TM-11)
- 50 文字 → 検索する (Scenario 2.1.2.1)
- 51 文字 → 「キーワードは50文字以内で入力してください」、件数・ピン・リストは変わらない (Scenario 2.1.2.2)
- 前後に空白があり、除くと 50 文字 → 検索する

**GREEN**

1. 開いたら `GET /api/prefectures` と `GET /api/teams` で選択肢を作る。先頭に「すべての都道府県」「すべてのチーム」を置く
2. 「検索」を押すか、キーワード欄で Enter を押したら、キーワードの前後の空白 (半角・全角) を除いて文字数を数える
3. 51 文字以上なら「キーワードは50文字以内で入力してください」を出し、API を呼ばない。件数・ピン・リストはそのまま。文字数の数え方は spec.md §9 U-08 で、決まるまでサロゲートペアを RED に入れない
4. 50 文字以内ならエラーを消し、`GET /api/shops?q=&pref=&team=` を呼ぶ
5. 結果が 0 件で検索条件があれば「条件に合う店舗が見つかりません」を出し、ピンを消し、地図の範囲を変えない。検索条件が無く 0 件なら「登録されている店舗はありません」(T014)。条件ありで店舗が 1 件も無いときは spec.md §9 U-10
6. 1 件以上なら件数・ピン・リストを結果に替える。地図の範囲を合わせ直すかは spec.md §9 U-03 で、決まるまで RED に入れない
7. 取得の失敗は T014 と同じ表示にする

**REFACTOR**: `npm test` が PASS、`npm run typecheck` のエラーが 0 件

### T019 E2E のステップと打鍵

- [ ] 対象: `e2e/steps/fn1-shop-map/search.steps.ts`、`e2e/features/fn1-shop-map.feature` (`@wip` を外すだけ)

**RED**

- Scenario 2.1.1.1・2.1.1.3 (都道府県・0 件) が失敗する状態から始める
- Scenario 2.1.2.1〜2.1.2.3 (50 文字・51 文字・前後の空白)
- Scenario 2.1.1.2 (チームとキーワード) は U-01 が決まるまで `@wip` のまま残す

**GREEN**

1. 「「{項目}」で「{値}」を選んで「検索」を押す」は、選択肢を表示名で選び、「検索」を押す
2. 「「キーワード」に {n} 文字を入れる」は、店舗名・住所・チーム名に一致しない {n} 文字の文字列を入れる
3. 「リストは「3件の店舗」のまま変わらない」は、件数とリストの店舗名が操作の前と同じかで確かめる
4. 5 本の Scenario の `@wip` を外す。Scenario の文言は変えない
5. [test-manual.md](../test-manual.md) の TM-11〜TM-13 を打鍵する

**REFACTOR**: `npm run e2e` で `@wip` を外した Scenario が全て PASS、`npm test` が PASS

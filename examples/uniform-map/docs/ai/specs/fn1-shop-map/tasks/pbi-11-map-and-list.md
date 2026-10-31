---
meta:
  depends_on:
    - docs/person/prd/FN_1_店舗マップ_MVP_PRD.md
    - docs/ai/architecture.md
  sync_hash:
    docs/person/prd/FN_1_店舗マップ_MVP_PRD.md: sha256:278869fcf14ac4b7329d922ef7d1cde3e139746695581931772e8573770f65dd
    docs/ai/architecture.md: sha256:0e5e10083494287e8c880cf15efcc6e8d0a1bff0c35959480601e5050cd18f8d
---

# PBI-11: Feature 1.1 全国の店舗を地図とリストで見る

**PRD**: EPIC 1 > Feature 1.1
**対応 FR**: FR-01, FR-02, FR-03, FR-04, FR-05, FR-06, FR-07, FR-08, FR-09, FR-10, FR-29 (SCR-FN1-01), FR-W-01, FR-W-02, FR-W-07
**対応 E2E シナリオ**: 1.1.1.1〜1.1.2.3
**依存**: PBI-00、PBI-31 (Scenario 1.1.2.2 で店舗詳細の見出しを使う)
**DoD**: 配下タスクが全て PASS ＋ Scenario 1.1.1.1〜1.1.2.3 の @wip を解除 (済み) ＋ 打鍵 TM-01〜TM-10・TM-15・TM-21 が期待結果どおり ＋ この PBI 単独で PR を出せる

参考にする既存の実装: PBI-31 の `server/routes/shops.ts`・`src/features/shop-detail/ShopDetailPage.tsx` (取得・失敗の扱い)。

## タスク

### T011 店舗一覧の並び順と要約

- [ ] 対象: `server/domain/shops.ts` (`compareShops`)、`server/store.ts` (`shopSummary`)、`tests/unit/domain/shops.test.ts`

実装は済み。並びは E2E (Scenario 1.1.1.1) で確かめている。`tests/unit/shops.test.ts` は検索と店舗登録だけを見ていて、並び順の単体テストは無い

**RED**

- 「那覇フットボールベース」(47)・「渋谷キックオフ」(13)・「札幌ゴールショップ」(1) → 札幌、渋谷、那覇の順 (Scenario 1.1.1.1)
- 同じ都道府県の 2 店舗 → 店舗名の昇順
- 店舗 0 件 → 空の並び、件数 0 (Scenario 1.1.1.3)
- 評価 4・5 のレビューがある店舗 → 要約に平均 4.5・件数 2 (Scenario 1.1.2.1)
- レビューの無い店舗 → 要約に平均なし・件数 0 (Scenario 1.1.2.3)
- 要約の各件 → 店舗 ID・店舗名・都道府県名・住所・緯度・経度を持つ

**GREEN**

1. ストアの全店舗を取る
2. 都道府県コードの昇順、同じコードは店舗名の昇順 (`localeCompare(…, 'ja')`) に並べる (spec.md §9 U-07)
3. 各店舗に都道府県名と、`server/domain/rating.ts` の平均評価・件数を付ける
4. 件数は並べた店舗の数とする
5. 読み取りだけ。副作用なし

**REFACTOR**: `npm test` が PASS、`npm run typecheck` のエラーが 0 件

### T012 店舗一覧の API (条件なし)

- [ ] 対象: `server/routes/shops.ts`、`tests/unit/routes/shops.test.ts`

実装は済み。E2E (Scenario 1.1.1.1・1.1.1.3) で確かめている。単体テスト `tests/unit/routes/shops.test.ts` は無い

**RED**

- 店舗 3 件で `GET /api/shops` → 200 `{ items, total }`、`total` が 3、`items` が T011 の順
- 店舗 0 件 → 200、`items` が空、`total` が 0
- ログインなし → 200 (FR-30)

**GREEN**

1. T011 の一覧を呼び、`{ items, total }` で返す
2. 0 件も 200 で返す。0 件の文言は画面が出す
3. 読み取りだけ。トランザクション・排他は不要
4. ストアの例外は Hono の既定の 500 にする。ログのキーは architecture.md に定めが無いため足さない

**REFACTOR**: `npm test` が PASS、`npm run typecheck` のエラーが 0 件

### T013 地図・ピン・ポップアップ

- [x] 対象: `src/features/shop-map/ShopMap.tsx`、`src/features/shop-map/MapPage.tsx`

**RED** (E2E と打鍵で確かめる)

- 店舗 3 件 → ピンが 3 個 (Scenario 1.1.1.1)
- 店舗 0 件 → ピンが 0 個 (Scenario 1.1.1.3)
- 「渋谷キックオフ」のピンを押す → ポップアップに「渋谷キックオフ」「★4.5 (2件)」「詳細を見る」(Scenario 1.1.2.1)
- レビューの無い店舗のピン → ポップアップに「レビューなし」(Scenario 1.1.2.3)
- 「詳細を見る」を押す → `/shops/{店舗ID}` の店舗詳細 (Scenario 1.1.2.2)
- 開いたとき → 全ピンが入る範囲、ズームは 12 まで。帰属表示は右下 (TM-02・TM-03)
- タイルの取得が失敗 → ピンは出たまま (TM-08)

**GREEN**

1. 地図「店舗の地図」に OpenStreetMap のタイルを敷き、帰属表示を右下に出す
2. 店舗ごとに緯度経度へピンを 1 つ置く
3. ピンが 1 個以上なら全ピンが入る範囲に合わせ、ズームは 12 を上限とする (店舗の並びが変わるたびに合わせ直す。spec.md §9 U-03)。ピンが 0 個のときは範囲を変えない。初めの範囲は日本の中心・ズーム 5 (U-04)
4. ピンを押すと、ポップアップに店舗名・評価の要約 (`src/format.ts`)・「詳細を見る」を出す。「詳細を見る」は `/shops/{店舗ID}` へ移る
5. タイルの取得の失敗は、ピンとリストの表示に影響させない

**REFACTOR**: `npm test` が PASS、`npm run typecheck` のエラーが 0 件

### T014 リスト・件数・読み込み中・0 件・エラー

- [x] 対象: `src/features/shop-map/ShopList.tsx`、`src/features/shop-map/MapPage.tsx`、`src/api.ts`

**RED** (E2E と打鍵で確かめる)

- 店舗 3 件 → 「3件の店舗」、リストは札幌、渋谷、那覇の順 (Scenario 1.1.1.1)
- リストの 1 行 → 店舗名 (リンク)、「{都道府県}{住所}」、評価の要約 (TM-06)
- リストの店舗名を押す → その店舗の店舗詳細 (TM-07)
- 取得中 → 「読み込み中…」(TM-09)
- 取得の失敗 → 「店舗情報を取得できませんでした。時間をおいて再度お試しください」と「再読み込み」、ピンとリストは無し (Scenario 1.1.1.2)
- 店舗 0 件 → 「登録されている店舗はありません」、ピンは無し (Scenario 1.1.1.3)

**GREEN**

1. 開いたら `GET /api/shops` を呼び、応答まで「読み込み中…」を出す
2. 通信の失敗・5xx なら、取得失敗の文言と「再読み込み」を出し、地図にピンを置かず、リストを出さない。「再読み込み」は `GET /api/shops` だけを取り直す (spec.md §9 U-02)
3. `total` が 0 なら「登録されている店舗はありません」を出す (この PBI では検索条件が無いため)
4. 「{n}件の店舗」を出す (0 件でも「0件の店舗」と出す。spec.md §9 U-04)。1 件以上ならリストを出す。リストの 1 行は店舗名 (`/shops/{店舗ID}` へのリンク)・住所・評価の要約
5. 幅 375px で横スクロールが出ない並びにする (FR-29)

**REFACTOR**: `npm test` が PASS、`npm run typecheck` のエラーが 0 件

### T015 E2E のステップと打鍵

- [x] 対象: `e2e/steps/shop.steps.ts`、`e2e/steps/ui.steps.ts`、`e2e/features/fn1-shop-map.feature` (`@wip` は外し済み)

**RED**

- Scenario 1.1.1.1〜1.1.1.3 (3 件・取得の失敗・0 件) が失敗する状態から始める
- Scenario 1.1.2.1〜1.1.2.3 (ポップアップ・「詳細を見る」・「レビューなし」)

**GREEN**

1. 「店舗マップを開く」は `/` を開き、「読み込み中…」が消えるまで待つ
2. 「地図にピンが {n} 個表示される」は、地図の中のマーカーの要素の数で数える
3. 「「{店舗名}」のピンを押す」は、マーカーの `title` (店舗名) で特定して押す
4. 「{店舗名}の店舗詳細が表示される」は見出しで確かめる (PBI-31 の画面)
5. 6 本の Scenario の `@wip` を外した。Scenario の文言は変えない
6. [test-manual.md](../test-manual.md) の TM-01〜TM-10・TM-15・TM-21 を打鍵する

**REFACTOR**: `npm run e2e` で Scenario 1.1.1.1〜1.1.2.3 と PBI-31 の Scenario が PASS、`npm test` が PASS

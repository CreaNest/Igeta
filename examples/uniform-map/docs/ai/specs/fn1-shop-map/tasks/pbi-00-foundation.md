---
meta:
  depends_on:
    - docs/person/prd/FN_1_店舗マップ_MVP_PRD.md
    - docs/ai/architecture.md
  sync_hash:
    docs/person/prd/FN_1_店舗マップ_MVP_PRD.md: sha256:278869fcf14ac4b7329d922ef7d1cde3e139746695581931772e8573770f65dd
    docs/ai/architecture.md: sha256:0e5e10083494287e8c880cf15efcc6e8d0a1bff0c35959480601e5050cd18f8d
---

# PBI-00: 基盤

**PRD**: — (Feature 1.1・3.1 と FN_2〜FN_4 が共有する前提)
**対応 FR**: FR-27, FR-28, FR-30
**対応 E2E シナリオ**: — (共通のステップ定義だけを作る)
**依存**: なし
**DoD**: 配下タスクが全て PASS ＋ `npm run dev` で店舗マップの見出しとヘッダーが出る ＋ この PBI 単独で PR を出せる
**状況**: 実装は全て済み。単体テスト `seed.test.ts`・`store.test.ts`・`routes/testing.test.ts`・`format.test.ts` は作っていないので、T001・T002・T004・T005 は `[ ]` のまま

1 つの Feature でしか使わないもの (検索・取扱ユニフォームの並び・各 API) はここに置かず、その Feature の PBI に置く。

参考にする既存の実装: なし (起案のときはコードが無かった)。構成は [architecture.md](../../../architecture.md) §1 に従う。

## タスク

### T001 マスタのデータと共有の型

- [ ] 対象: `shared/types.ts`、`server/seed/prefectures.ts`、`server/seed/teams.ts` (ユニフォームも持つ。`uniforms.ts` は作らなかった)、`tests/unit/seed.test.ts`

実装は済み。種別は内部の値 `home`・`away`・`third`・`gk` と表示名 `KIND_LABEL` に分けた。チームは 16 件、ユニフォームは全チームの 2026 シーズンの 4 種別。単体テスト `tests/unit/seed.test.ts` は無い

**RED**

- 都道府県の数 → 47 件
- 都道府県コード → 1〜47 が重複なく連番。1 が「北海道」、13 が「東京都」、47 が「沖縄県」
- 都道府県の各件 → 名称・地方・代表地点の緯度経度を持つ
- チームの各件 → チーム ID が重複しない。チーム名とリーグを持つ
- ユニフォームの各件 → チーム ID が既存のチームを指す。種別は「ホーム」「アウェイ」「サード」「GK」のどれか
- 架空のデータであること → 実在の店舗・チーム名を使わない (PRD 概要 §6、Q-14)

**GREEN**

1. 共有の型に、都道府県 (コード・名称・地方・緯度経度)、チーム (ID・名称・リーグ)、ユニフォーム (ID・チーム ID・シーズン・種別)、店舗 (PRD §7 の項目)、店舗の要約と店舗詳細の応答を置く
2. 種別の値は「ホーム」「アウェイ」「サード」「GK」の 4 つに限る。並び順もこの順とする (PRD §10)
3. 都道府県は JIS X 0401 のコード順に 47 件を固定で持つ
4. チームとユニフォームは、PRD の Scenario に出る「東京ベイユナイテッド」「横浜マリンフォース」を含む架空のデータを持つ
5. トランザクション・排他は不要 (固定のデータ)

**REFACTOR**: `npm test` が PASS、`npm run typecheck` のエラーが 0 件

### T002 メモリ上のストアとサンプルの店舗

- [ ] 対象: `server/store.ts`、`server/seed/sample.ts` (`shops.ts` は作らず、店舗・レビュー・通販リンクのサンプルをまとめた)、`tests/unit/store.test.ts`

実装は済み。ストアは `Map` で持ち、`clear()` が店舗・レビュー・通販リンクを空にする。レビューの状態は `public`・`hidden_report`・`hidden_admin` (FN_2 PBI-00)。起動時のサンプルは 47 都道府県に 1 件ずつと人口の多い 9 地域にもう 1 件。単体テスト `tests/unit/store.test.ts` は無い

**RED**

- 起動直後のストア → 47 都道府県の全てに店舗が 1 件以上ある (architecture.md §1)
- 店舗の各件 → 都道府県コードが 1〜47、取扱チーム ID と取扱ユニフォーム ID が既存のものを指す
- 営業時間・電話番号・取扱チームが無い店舗 → 持てる (PRD §6-2 の「未登録」の元)
- 初期化 → 店舗とレビューが 0 件になり、都道府県・チーム・ユニフォームは残る
- レビュー → 店舗 ID・評価 (1〜5)・状態 (`public` / `hidden_report` / `hidden_admin`) を持てる

**GREEN**

1. ストアは都道府県・チーム・ユニフォームを配列で、店舗・レビュー・通販リンクを `Map` で持つ。FN_1 はレビューのうち店舗 ID・評価・状態だけを読む (`publicReviews`)。レビューの他の項目は FN_2 が足す
2. ストアは `server/app.ts` が受け取る (architecture.md §1)。テストごとに新しいストアを作れるようにする
3. 初期化は店舗とレビューを空にする。何度呼んでも同じ結果になる (冪等)
4. サンプルの店舗は全 47 都道府県に置く
5. 排他は不要 (1 プロセス・メモリ上)

**REFACTOR**: `npm test` が PASS、`npm run typecheck` のエラーが 0 件

### T003 平均評価

- [x] 対象: `server/domain/rating.ts`、`server/store.ts` (`publicReviews`・`shopSummary`)、`tests/unit/rating.test.ts`

単体テストは 0 件・4・4・5・4・4・4・5・1・2。非表示を数えないことは E2E (FN_2 Scenario 3.1.2.2 など) で確かめる

**RED**

- 公開中の評価 4・5 → 平均 4.5、件数 2 (Scenario 1.1.2.1)
- 公開中の評価 4・4・5 → 平均 4.3、件数 3 (Scenario 3.1.2.1)
- 公開中の評価 4・4・4・5 → 平均 4.3、件数 4 (Scenario 3.1.2.2。4.25 を切り上げる)
- 公開中の評価 5 が 1 件 → 平均 5.0、件数 1
- 公開中 4・5 と非表示 1 → 平均 4.5、件数 2 (PRD §8)
- レビュー 0 件、または全て非表示 → 平均なし、件数 0

**GREEN**

1. 店舗 ID で公開中のレビューだけを集める
2. 0 件なら平均なし・件数 0 を返す
3. 1 件以上なら、評価の合計 × 10 ÷ 件数 を四捨五入し、10 で割る (PRD 4) EPIC 補足資料)
4. 表示の小数第 1 位までの形 (「4.0」など) は画面の `src/format.ts` (T005) が作る
5. 副作用なし。ストアを書き換えない

**REFACTOR**: `npm test` が PASS、`npm run typecheck` のエラーが 0 件

### T004 API の土台と E2E 用のデータ投入

- [ ] 対象: `server/app.ts`、`server/main.ts`、`server/deps.ts`、`server/routes/testing.ts`、`tests/unit/routes/testing.test.ts`

実装は済み。テスト専用 API は `POST /api/__test__/reset` (`{ sample }`。データ・時計・ログイン状態を戻す)・`shops`・`reviews`・`listings` (名前で投入)・`clock` (`{ advanceMinutes }`)・`GET /api/__test__/stats` (件数)。単体テスト `tests/unit/routes/testing.test.ts` は無い。本文が JSON でないときは 400 にしておらず、Hono の既定の 500 になる (E2E だけが呼ぶので実害は無い)

**RED**

- `E2E` が未設定 → `/api/__test__/*` は 404
- `E2E=1` で初期化を呼ぶ → 200。店舗とレビューが 0 件になる
- `E2E=1` で店舗とレビューを投入する → 200。続く `GET` で投入した店舗が見える
- 投入の本文が JSON でない → 400
- ログインなしで `/api/*` の FN_1 の API を呼べる → 認証の仕組みを通さない (FR-30)

**GREEN**

1. アプリはストアを受け取って組み立てる。`main.ts` は API と build した画面 (`dist/`) を 1 つのポートで出す (architecture.md §1)
2. `E2E=1` のときだけ `/api/__test__/*` (初期化・投入) を足す。パスと投入の JSON の形は FN_2〜FN_4 の担当と揃える
3. 投入は初期化の後に呼ぶ前提。同じ内容を 2 回投入したときの重複は防がない (E2E は毎回初期化する)
4. FN_4 の管理用の認証 (Cookie `um_admin`) は `/api/admin/*` だけに掛け、FN_1 の API には掛けない
5. 投入の本文が壊れていれば 400 を返す。ログのキーは architecture.md に定めが無いため足さない

**REFACTOR**: `npm test` が PASS、`npm run typecheck` のエラーが 0 件

### T005 画面の土台と表示の形

- [ ] 対象: `src/App.tsx`、`src/api.ts`、`src/format.ts`、`src/features/shop-map/MapPage.tsx` (`ShopMapPage.tsx` ではない)、`tests/unit/format.test.ts`

実装は済み。評価の形は E2E (Scenario 1.1.2.1・1.1.2.3・3.1.2.1) で確かめている。単体テスト `tests/unit/format.test.ts` は無い。ヘッダーの「店舗マップ」(FR-28) の E2E も無い

**RED**

- 評価の要約: 平均 4.5・件数 2 → 「★4.5 (2件)」、件数 0 → 「レビューなし」
- 平均 5 → 「★5.0」(小数第 1 位まで出す。PRD 概要 §10)
- 住所: 都道府県「東京都」・住所「渋谷区神南9-9-9」 → 「東京都渋谷区神南9-9-9」
- `/` を開く → 見出し「ユニフォーム販売店マップ」とヘッダーの「店舗マップ」が出る
- 別の画面でヘッダーの「店舗マップ」を押す → `/` へ移る (FR-28)

**GREEN**

1. 経路に `/` (SCR-FN1-01) と `/shops/:id` (SCR-FN1-02、中身は T009) を置く
2. 全画面のヘッダーに「店舗マップ」(→ `/`) と「ネット販売一覧」、フッターに「運営管理」を置く (PRD 概要 §2)。後の 2 つの行き先は FN_3・FN_4 が作る
3. `src/format.ts` に評価の要約 (`formatRatingShort`)・店舗詳細の評価 (`formatAverage`)・日付・価格の表示の形を置く。住所の連結は画面で行う。文言は PRD のまま
4. `src/api.ts` は `/api` を呼び、2xx 以外は `ApiError` (`status`・`errors`) を投げる。通信の失敗は `status` 0。404 は `status` で区別する (FR-W-08 で使う)
5. 店舗マップの画面は見出しだけを出す。地図・リストは PBI-11 で足す

**REFACTOR**: `npm test` が PASS、`npm run typecheck` のエラーが 0 件、`npm run dev` で `/` に見出しが出る

### T006 E2E の共通ステップ

- [x] 対象: `e2e/steps/fixtures.ts`、`e2e/steps/data.steps.ts`、`e2e/steps/ui.steps.ts` (`e2e/steps/` 直下に置き、FN_1〜FN_4 で共有する)

**RED**

- 各 Scenario の前 → `POST /api/__test__/reset` で店舗・レビュー・通販リンクが 0 件になる (`fixtures.ts` の自動の fixture)。地図タイルの通信は止める
- 「次の店舗が登録されている:」(表) → `POST /api/__test__/shops` でその店舗が投入される
- 「「{店舗名}」に次のレビューがある:」(表) → `POST /api/__test__/reviews` で公開中のレビューが投入される
- 「店舗が1件も登録されていない」→ 何も投入しない
- 「「店舗情報」の取得が失敗する」→ ブラウザから `/api/shops` への通信を中断する (`route.abort`)

**GREEN**

1. Scenario の文言は `e2e/features/fn1-shop-map.feature` (別担当) のものに合わせる。文言を変えるときは別担当と合わせる
2. 店舗の投入は、Scenario に書かれていない項目 (緯度経度など) を固定の架空の値で埋める
3. 取得の失敗は、ブラウザ側で `/api/shops` の通信を中断して作る。サーバーは変えない
4. 各 Scenario の前に初期化を呼ぶ。Scenario 同士でデータを共有しない

**REFACTOR**: `npm run e2e` が通る (feature に `@wip` は残っていない)

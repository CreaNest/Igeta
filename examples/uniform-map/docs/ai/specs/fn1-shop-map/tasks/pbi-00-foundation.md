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

1 つの Feature でしか使わないもの (検索・取扱ユニフォームの並び・各 API) はここに置かず、その Feature の PBI に置く。

参考にする既存の実装: なし (`examples/uniform-map` にまだコードが無い)。構成は [architecture.md](../../../architecture.md) §1 に従う。

## タスク

### T001 マスタのデータと共有の型

- [ ] 対象: `shared/types.ts`、`server/seed/prefectures.ts`、`server/seed/teams.ts`、`server/seed/uniforms.ts`、`tests/unit/seed.test.ts`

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

- [ ] 対象: `server/store.ts`、`server/seed/shops.ts`、`tests/unit/store.test.ts`

**RED**

- 起動直後のストア → 47 都道府県の全てに店舗が 1 件以上ある (architecture.md §1)
- 店舗の各件 → 都道府県コードが 1〜47、取扱チーム ID と取扱ユニフォーム ID が既存のものを指す
- 営業時間・電話番号・取扱チームが無い店舗 → 持てる (PRD §6-2 の「未登録」の元)
- 初期化 → 店舗とレビューが 0 件になり、都道府県・チーム・ユニフォームは残る
- レビュー → 店舗 ID・評価 (1〜5)・公開状態 (公開中 / 非表示) を持てる

**GREEN**

1. ストアは都道府県・チーム・ユニフォーム・店舗・レビューを配列で持つ。FN_1 はレビューのうち店舗 ID・評価・公開状態だけを読む。レビューの他の項目は FN_2 が足す
2. ストアは `server/app.ts` が受け取る (architecture.md §1)。テストごとに新しいストアを作れるようにする
3. 初期化は店舗とレビューを空にする。何度呼んでも同じ結果になる (冪等)
4. サンプルの店舗は全 47 都道府県に置く
5. 排他は不要 (1 プロセス・メモリ上)

**REFACTOR**: `npm test` が PASS、`npm run typecheck` のエラーが 0 件

### T003 平均評価

- [ ] 対象: `server/domain/rating.ts`、`tests/unit/domain/rating.test.ts`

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

- [ ] 対象: `server/app.ts`、`server/main.ts`、`server/routes/testing.ts`、`tests/unit/routes/testing.test.ts`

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

- [ ] 対象: `src/App.tsx`、`src/api.ts`、`src/format.ts`、`src/features/shop-map/ShopMapPage.tsx`、`tests/unit/format.test.ts`

**RED**

- 評価の要約: 平均 4.5・件数 2 → 「★4.5 (2件)」、件数 0 → 「レビューなし」
- 平均 5 → 「★5.0」(小数第 1 位まで出す。PRD 概要 §10)
- 住所: 都道府県「東京都」・住所「渋谷区神南9-9-9」 → 「東京都渋谷区神南9-9-9」
- `/` を開く → 見出し「ユニフォーム販売店マップ」とヘッダーの「店舗マップ」が出る
- 別の画面でヘッダーの「店舗マップ」を押す → `/` へ移る (FR-28)

**GREEN**

1. 経路に `/` (SCR-FN1-01) と `/shops/:id` (SCR-FN1-02、中身は T009) を置く
2. 全画面のヘッダーに「店舗マップ」(→ `/`) と「ネット販売一覧」、フッターに「運営管理」を置く (PRD 概要 §2)。後の 2 つの行き先は FN_3・FN_4 が作る
3. `src/format.ts` に評価の要約・店舗詳細の評価・住所の表示の形を置く。文言は PRD のまま
4. `src/api.ts` は `/api` を呼び、2xx 以外と通信の失敗を区別できる結果を返す。404 は「見つからない」として区別する (FR-W-08 で使う)
5. 店舗マップの画面は見出しだけを出す。地図・リストは PBI-11 で足す

**REFACTOR**: `npm test` が PASS、`npm run typecheck` のエラーが 0 件、`npm run dev` で `/` に見出しが出る

### T006 E2E の共通ステップ

- [ ] 対象: `e2e/steps/fn1-shop-map/common.steps.ts`、`e2e/steps/fn1-shop-map/fixtures.ts`

**RED**

- 各 Scenario の前 → `/api/__test__/*` で店舗とレビューが 0 件になる
- 「{店舗名}(都道府県) が登録されている」→ その店舗が投入される
- 「{店舗名}に評価 4 と 5 のレビューがある」→ 公開中のレビューが投入される
- 「{店舗名}にレビューが無い」→ その店舗のレビューは 0 件
- 「店舗情報の取得が失敗する」→ ブラウザから `/api/shops` への通信が 500 を返す

**GREEN**

1. Scenario の文言は `e2e/features/fn1-shop-map.feature` (別担当) のものに合わせる。文言を変えるときは別担当と合わせる
2. 店舗の投入は、Scenario に書かれていない項目 (緯度経度など) を固定の架空の値で埋める
3. 取得の失敗は、ブラウザ側で `/api/shops` の通信を差し替えて作る。サーバーは変えない
4. 各 Scenario の前に初期化を呼ぶ。Scenario 同士でデータを共有しない

**REFACTOR**: `npm run e2e` が、`@wip` の付いた Scenario を流さずに終わる

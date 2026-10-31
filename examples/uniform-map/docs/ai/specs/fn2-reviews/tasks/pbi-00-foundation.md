---
meta:
  depends_on:
    - docs/person/prd/FN_2_レビュー_MVP_PRD.md
    - docs/ai/architecture.md
  sync_hash:
    docs/person/prd/FN_2_レビュー_MVP_PRD.md: sha256:86faaa5628725cfb90282ddc3bf1a82412c5cc22d9ec2314bc6a5de18dfecf29
    docs/ai/architecture.md: sha256:0e5e10083494287e8c880cf15efcc6e8d0a1bff0c35959480601e5050cd18f8d
---

# PBI-00: 基盤

**PRD**: FN_2 (EPIC 1〜3 が共有する前提)
**対応 FR**: FR-09, FR-10, FR-15
**対応 E2E シナリオ**: なし (2.1.1.1 は PBI-21、1.1.1.1 は PBI-11 で有効化する)
**依存**: FN_1 の基盤 (`server/app.ts`・`server/clock.ts`・`server/store.ts`・`server/routes/testing.ts`)、FN_1 Feature 3.1 (店舗詳細)
**DoD**: 配下タスクが全て PASS ＋ 店舗詳細にレビュー欄 (新しい順の 10 件) が出る ＋ この PBI 単独で PR を出せる

入れる理由: レビューの型と store、平均評価、レビュー欄の土台は、Feature 1.1 (投稿後に先頭に出る・★4.0)、2.1 (並び替え)、3.1 (通報ボタン・★5.0) の全てが使う。

---

- [ ] T001 レビューの型と store — `shared/types.ts`, `server/store.ts`
  - RED
    - 空の store → 店舗 ID を渡すとレビュー 0 件
    - レビューを 2 件足す → 同じ店舗 ID で 2 件、別の店舗 ID で 0 件
    - 足したレビュー → 状態 `public`・通報数 0・非表示の理由なし
    - レビュー ID → 1 件引ける。無い ID → 見つからない
  - GREEN
    1. レビューの型を足す。項目は spec 8 節 (レビュー ID・店舗 ID・ニックネーム・評価・本文・投稿日時・通報数・状態・非表示の理由)
    2. 状態は `public` / `hidden`、非表示の理由は `report` / `admin`。来訪者向けの応答の型には通報数・状態・理由を含めない
    3. 投稿日時は UTC の ISO 8601 文字列で持つ
    4. store にレビューの配列と、店舗 ID で絞る・ID で引く・足す操作を持たせる。ID は store の採番に合わせる
    5. 物理削除の操作は作らない (`TBD-FN2-03`)
    6. 参考: `server/store.ts` の店舗の持ち方
  - REFACTOR: `npm test`・`npm run typecheck` が PASS・エラー 0

- [ ] T002 テスト用のレビュー投入 — `server/routes/testing.ts`
  - RED
    - `E2E=1` で、店舗名・ニックネーム・評価・本文・投稿日時・通報数を指定して投入 → 店舗詳細に出る
    - 投稿日時に「今から 23 時間 59 分前」を指定 → clock 基準でその日時になる
    - `E2E` 未設定 → `/api/__test__/*` は 404
    - 初期化 → レビューが 0 件に戻る
  - GREEN
    1. 既存の `/api/__test__/*` の投入に、レビューの配列を足す
    2. 店舗は店舗名で引く。無い店舗名は 400
    3. 投稿日時は「clock の今からの差 (分)」でも指定できるようにする
    4. 初期化でレビューも空にする
    5. 参考: `server/routes/testing.ts` の店舗の投入
  - REFACTOR: `npm test`・`npm run typecheck` が PASS・エラー 0

- [ ] T003 平均評価 — `server/domain/rating.ts`, `tests/unit/rating.test.ts`
  - RED
    - 評価 4 の 1 件 → 4.0、件数 1
    - 評価 4・4・5 → 4.3 (4.333…)
    - 評価 4・4・4・5 → 4.3 (4.25 を四捨五入)
    - 評価 1・5 で 1 が非表示 → 5.0、件数 1
    - 公開中が 0 件 → 平均なし、件数 0
  - GREEN
    1. 公開中のレビューだけを数える
    2. 0 件なら平均なし・件数 0 を返す
    3. 平均は `round(Σ評価 / 件数 × 10) / 10` (FN_1 PRD 4) 補足)
    4. FN_1 がすでに作っていれば、非表示を除く観点のテストだけを足す
  - REFACTOR: `npm test`・`npm run typecheck` が PASS・エラー 0

- [ ] T004 [P] 日付と評価の表示形式 — `src/format.ts`, `tests/unit/format.test.ts`
  - RED
    - `2026-10-31T14:59:59Z` → 「2026/10/31」
    - `2026-10-31T15:00:00Z` → 「2026/11/01」(日本時間の 0 時)
    - 平均 4 → 「★4.0」、4.3 → 「★4.3」
    - レビュー 1 件の評価 4 → 「★4」
  - GREEN
    1. 日付は UTC+9 に直してから「YYYY/MM/DD」にする。月日は 2 桁
    2. 平均評価は小数第 1 位まで固定で出す。各レビューの評価は整数のまま出す
    3. FN_1 がすでに作っていれば、足りない観点だけを足す
  - REFACTOR: `npm test`・`npm run typecheck` が PASS・エラー 0

- [ ] T005 一覧 API (新しい順) — `server/domain/reviews.ts`, `server/routes/reviews.ts`, `server/app.ts`, `tests/unit/reviews.test.ts`
  - RED
    - 3 日前・2 日前・1 日前のレビュー → 1 日前・2 日前・3 日前の順
    - 非表示のレビュー → 結果と `total` に含めない
    - 公開中 11 件 → 10 件、`total` 11
    - 公開中 0 件 → 空の配列、`total` 0
    - 存在しない店舗 ID → 404
  - GREEN
    1. 店舗 ID を store で確かめる。無ければ 404
    2. 公開中だけに絞り、投稿日時の降順に並べる
    3. 先頭から 10 件を返し、`total` に公開中の件数を入れる
    4. 応答は `{ reviews, total }`。各レビューはレビュー ID・ニックネーム・評価・本文・投稿日時だけ
    5. 並び順の切り替えと `offset` は PBI-21 で足す
    6. ルートを `server/app.ts` に登録する。参考: `server/routes/shops.ts`
  - REFACTOR: `npm test`・`npm run typecheck` が PASS・エラー 0

- [ ] T006 レビュー欄の土台 — `src/features/reviews/` (レビュー欄), `src/api.ts`, `src/features/shop-detail/` (埋め込み)
  - RED (T002 で投入して画面で確かめる。自動の確認は PBI-11 の 1.1.1.1、PBI-21 の 2.1.1.1 で行う)
    - 店舗詳細 → 見出し「レビュー」と「レビューを書く」が出る
    - レビュー 3 件 → 新しい順に 3 件。各行にニックネーム・「★{評価}」・「YYYY/MM/DD」・本文・「通報する」
    - 非表示のレビュー → 出ない
    - 「レビューを書く」→ `/shops/{店舗ID}/reviews/new` へ移る
  - GREEN
    1. `src/api.ts` に一覧の取得を足す
    2. レビュー欄を部品にし、店舗詳細の中に置く
    3. 日付・評価は T004 の形式で出す
    4. 「通報する」はこの時点では押しても何もしない (PBI-31 で動かす)
    5. 「並び順」「もっと見る」「まだレビューはありません」は PBI-21 で足す
    6. 店舗詳細の評価欄を取り直す手段 (再取得) を、レビュー欄から呼べるようにする (PBI-11・31 で使う)
  - REFACTOR: `npm test`・`npm run typecheck` が PASS・エラー 0。`npm run dev` でレビュー欄が出る

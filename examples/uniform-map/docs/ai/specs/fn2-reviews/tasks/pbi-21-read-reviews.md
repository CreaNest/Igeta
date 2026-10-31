---
meta:
  depends_on:
    - docs/person/prd/FN_2_レビュー_MVP_PRD.md
    - docs/ai/architecture.md
  sync_hash:
    docs/person/prd/FN_2_レビュー_MVP_PRD.md: sha256:86faaa5628725cfb90282ddc3bf1a82412c5cc22d9ec2314bc6a5de18dfecf29
    docs/ai/architecture.md: sha256:0e5e10083494287e8c880cf15efcc6e8d0a1bff0c35959480601e5050cd18f8d
---

# PBI-21: Feature 2.1 店舗のレビューを並び替えて読む [P]

**PRD**: EPIC 2 > Feature 2.1
**対応 FR**: FR-11〜FR-14, FR-W-10 (FR-09・FR-10 は PBI-00 で作り、ここの E2E で確かめる)
**対応 E2E シナリオ**: 2.1.1.1〜2.1.1.3, 2.1.2.1〜2.1.2.3
**依存**: PBI-00
**DoD**: 配下タスクが全て PASS ＋ 対応 E2E シナリオ 6 件の @wip を解除 ＋ test-manual No.14〜16 を確かめた ＋ この PBI 単独で PR を出せる

---

- [ ] T013 [P] 並び順と 10 件ずつの取得 — `server/domain/reviews.ts`, `tests/unit/reviews.test.ts`
  - RED (Aさん 評価 3・3 日前、Bさん 評価 5・2 日前、Cさん 評価 3・1 日前)
    - `new` → C・B・A
    - `high` → B・C・A (同じ評価 3 は新しい C が先)
    - `low` → C・A・B (同じ評価 3 は新しい C が先)
    - 未指定・`xyz` → `new` と同じ
    - 公開中 10 件・`offset` 0 → 10 件、`total` 10
    - 公開中 11 件・`offset` 10 → 1 件、`total` 11
    - 公開中 0 件 → 空、`total` 0
  - GREEN
    1. 公開中だけに絞る
    2. `high` は評価の降順、`low` は評価の昇順。どちらも同じ評価なら投稿日時の降順。それ以外は投稿日時の降順
    3. `offset` (既定 0、負や数でない値は 0) から 10 件を切り出す。`limit` は 10 に固定する (Q-03)
    4. `total` は絞った後・切り出す前の件数
    5. 参考: T005 の一覧の絞り込み
  - REFACTOR: `npm test`・`npm run typecheck` が PASS・エラー 0

- [ ] T014 一覧 API に並び順と開始位置を足す — `server/routes/reviews.ts`, `tests/unit/reviews-api.test.ts`
  - RED
    - `?sort=high&offset=0` → 200、評価の高い順の 10 件以内と `total`
    - `?offset=10` (11 件) → 1 件
    - 存在しない店舗 ID → 404
  - GREEN
    1. クエリの `sort`・`offset` を T013 に渡す
    2. 応答の形は T005 と同じ `{ reviews, total }`
  - REFACTOR: `npm test`・`npm run typecheck` が PASS・エラー 0

- [ ] T015 [P] レビュー欄の並び順・もっと見る・0 件 — `src/features/reviews/` (レビュー欄), `src/api.ts`
  - RED (E2E 2.1.1.1〜2.1.2.3 と test-manual No.14〜16)
    - 開く → 「並び順」が「新しい順」。選択肢は「新しい順」「評価の高い順」「評価の低い順」
    - 「評価の高い順」を選ぶ → 先頭から 10 件を取り直し、その順に並ぶ
    - 10 件 → 「もっと見る」なし。11 件 → 「もっと見る」あり、押すと 11 件になり消える
    - 0 件 → 「まだレビューはありません」、「もっと見る」なし
  - GREEN
    1. 「並び順」を変えたら `offset` 0 で取り直し、一覧を置き換える
    2. 「もっと見る」は今の件数を `offset` にして取り、末尾に足す
    3. 表示中の件数が `total` 未満のときだけ「もっと見る」を出す
    4. `total` が 0 なら「まだレビューはありません」を出す
    5. 取得の失敗時の表示は PRD に無い (最終報告の疑問)。この PBI では一覧を変えない
  - REFACTOR: `npm test`・`npm run typecheck` が PASS・エラー 0

- [ ] T016 E2E ステップと @wip の解除 — `e2e/steps/fn2-reviews.steps.ts`, `e2e/features/fn2-reviews.feature` (@wip の解除だけ)
  - RED
    - 2.1.1.1〜2.1.2.3 の @wip を外す → ステップ未定義で失敗する
  - GREEN
    1. 「Aさん (評価 3、3 日前)」などは T002 の投入で作る
    2. 「レビューが N 件ある」は N 件を投稿日時をずらして投入する
    3. 並び順は、レビュー欄のニックネームを上から読んで確かめる
    4. PBI-11 と同じファイルに足す。ステップの文が重なるものは共有する
  - REFACTOR: `npm test`・`npm run typecheck`・`npm run e2e` が PASS

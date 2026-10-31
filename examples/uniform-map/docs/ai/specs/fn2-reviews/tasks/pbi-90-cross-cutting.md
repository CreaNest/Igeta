---
meta:
  depends_on:
    - docs/person/prd/FN_2_レビュー_MVP_PRD.md
    - docs/ai/architecture.md
  sync_hash:
    docs/person/prd/FN_2_レビュー_MVP_PRD.md: sha256:86faaa5628725cfb90282ddc3bf1a82412c5cc22d9ec2314bc6a5de18dfecf29
    docs/ai/architecture.md: sha256:0e5e10083494287e8c880cf15efcc6e8d0a1bff0c35959480601e5050cd18f8d
---

# PBI-90: 横断の仕上げ

**PRD**: PRD 概要 3.2 (幅 375px)
**対応 FR**: FR-24
**対応 E2E シナリオ**: FN_2 の全 Scenario (回帰)
**依存**: PBI-11, PBI-21, PBI-31
**DoD**: 配下タスクが全て PASS ＋ FN_2 の全 Scenario に @wip が無い ＋ test-manual No.24 を確かめた ＋ この PBI 単独で PR を出せる

Feature に割り当てない理由: レビュー欄の要素は PBI-00 (一覧)・PBI-21 (並び順・もっと見る)・PBI-31 (通報済み) が少しずつ足す。375px で横スクロールが出ないことは、全部が揃ってからでないと確かめられない。

---

- [ ] T021 レビュー欄の 375px 幅 — `src/features/reviews/` (レビュー欄のスタイル)
  - RED (test-manual No.24)
    - 幅 375px・20 文字のニックネーム・改行のない 1000 文字の本文 → 横スクロールなし、本文は折り返す
    - 幅 375px で「並び順」「レビューを書く」「通報する」「通報済み」「もっと見る」→ 画面内に収まり押せる
  - GREEN
    1. 本文とニックネームを、改行のない長い文字列でも折り返すようにする
    2. 「並び順」と「レビューを書く」は幅が足りないとき縦に並べる
    3. 参考: PBI-11 T010 の投稿画面の 375px 対応
  - REFACTOR: `npm test`・`npm run typecheck`・`npm run e2e` が PASS

- [ ] T022 FN_2 の回帰 — `e2e/features/fn2-reviews.feature` (確認だけ)
  - RED
    - `@wip` の残り → 0 件
    - 23 Scenario (1.1.1.1〜3.1.2.3) → 全件 PASS
  - GREEN
    1. `npm run e2e` を流し、FN_1 の平均評価の Scenario (3.1.2.x) も通ることを確かめる
    2. 落ちた Scenario は、その Feature の PBI に戻って直す
  - REFACTOR: `npm test`・`npm run typecheck`・`npm run e2e` が PASS

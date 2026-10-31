---
meta:
  depends_on:
    - docs/person/prd/FN_2_レビュー_MVP_PRD.md
    - docs/ai/architecture.md
  sync_hash:
    docs/person/prd/FN_2_レビュー_MVP_PRD.md: sha256:86faaa5628725cfb90282ddc3bf1a82412c5cc22d9ec2314bc6a5de18dfecf29
    docs/ai/architecture.md: sha256:0e5e10083494287e8c880cf15efcc6e8d0a1bff0c35959480601e5050cd18f8d
---

# PBI-31: Feature 3.1 レビューを通報する [P]

**PRD**: EPIC 3 > Feature 3.1
**対応 FR**: FR-17〜FR-22, FR-W-11
**対応 E2E シナリオ**: 3.1.1.1〜3.1.1.3, 3.1.2.1〜3.1.2.3
**依存**: PBI-00
**DoD**: 配下タスクが全て PASS ＋ 対応 E2E シナリオ 6 件の @wip を解除 ＋ test-manual No.17〜22 を確かめた ＋ この PBI 単独で PR を出せる

---

- [ ] T017 [P] 通報と自動非表示 — `server/domain/reviews.ts`, `tests/unit/reviews.test.ts`
  - RED
    - 通報数 0 の公開中 → 通報数 1、公開中、非表示にならない
    - 通報数 1 → 2、公開中のまま (境界の手前)
    - 通報数 2 → 3、状態 `hidden`・理由 `report`、非表示になった
    - 非表示のレビュー → 受け付けない (見つからない扱い)。通報数は変えない
    - 存在しないレビュー ID → 見つからない
    - 3 件目で非表示 → 平均評価 (T003) と一覧 (T013) から外れる
  - GREEN
    1. レビュー ID で引く。無い・非表示なら「見つからない」を返す
    2. 通報数に 1 を足す
    3. 通報数が 3 以上なら状態を `hidden`、理由を `report` にする (Q-07)
    4. 今回の通報で非表示になったかを返す
    5. 2〜3 の間に非同期の待ちを挟まない。同じ通報の再送は冪等にしない (plan.md 5 節)
    6. 再表示で通報数を 0 に戻すのは FN_4 の担当
  - REFACTOR: `npm test`・`npm run typecheck` が PASS・エラー 0

- [ ] T018 通報 API — `server/routes/reviews.ts`, `tests/unit/reviews-api.test.ts`
  - RED
    - 通報数 1 のレビュー → 200 `{ "hidden": false }`
    - 通報数 2 のレビュー → 200 `{ "hidden": true }`。その後の一覧 API に出ない
    - 非表示・存在しないレビュー → 404
  - GREEN
    1. T017 を呼ぶ。見つからなければ 404
    2. 200 で `{ "hidden": <真偽> }` を返す
    3. 想定外の例外は `console.error` にキー `reviews.report` で出し、500 を返す
  - REFACTOR: `npm test`・`npm run typecheck` が PASS・エラー 0

- [ ] T019 [P] 通報ボタン・確認ダイアログ・通報済みの記録 — `src/features/reviews/` (レビュー欄・通報済みの記録), `src/api.ts`
  - RED (E2E 3.1.1.1〜3.1.2.3 と test-manual No.17〜22)
    - 「通報する」→ 確認ダイアログ「このレビューを通報しますか？」
    - OK → 「通報を受け付けました」、ボタンは押せない「通報済み」
    - キャンセル → 送らない。ボタンは「通報する」のまま
    - 通報後に再読み込み → 「通報済み」のまま
    - 応答 `hidden: true` → そのレビューが一覧から消え、評価欄が取り直される (「★5.0」「レビュー1件」)
    - 通信の失敗・200 以外 → 「通報できませんでした。時間をおいて再度お試しください」、ボタンは「通報する」、記録は残さない
    - localStorage が読めない・壊れた値 → 全て「通報する」で出す (画面は落ちない)
  - GREEN
    1. 確認はブラウザの確認ダイアログで出し、OK のときだけ POST を送る
    2. 200 のときだけ、localStorage のキー `um_reported_reviews` (レビュー ID の配列、JSON) に ID を足す
    3. レビュー欄の表示時に記録を読み、含まれる ID のボタンを「通報済み」にして押せなくする
    4. `hidden: true` なら一覧から外し、`total` を 1 減らし、店舗詳細の評価欄を取り直す (PBI-00 T006 の再取得)
    5. 失敗時は文言を出し、ボタンと記録を変えない
    6. localStorage の読み書きは例外を握りつぶし、空の記録として扱う
  - REFACTOR: `npm test`・`npm run typecheck` が PASS・エラー 0

- [ ] T020 E2E ステップと @wip の解除 — `e2e/steps/fn2-reviews.steps.ts`, `e2e/features/fn2-reviews.feature` (@wip の解除だけ)
  - RED
    - 3.1.1.1〜3.1.2.3 の @wip を外す → ステップ未定義で失敗する
  - GREEN
    1. 「通報 N 件の Aさん」は T002 の投入で通報数を指定して作る
    2. 確認ダイアログは Playwright のダイアログの扱いで OK・キャンセルを選ぶ
    3. 「通報の送信が失敗する」は Playwright のリクエストの横取りで通報の POST を 500 にする
    4. 「再読み込みする」はページの再読み込み。同じブラウザのコンテキストを使う
    5. PBI-11・21 と同じファイルに足す
  - REFACTOR: `npm test`・`npm run typecheck`・`npm run e2e` が PASS

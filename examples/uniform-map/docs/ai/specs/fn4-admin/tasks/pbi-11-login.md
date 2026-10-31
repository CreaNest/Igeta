---
meta:
  depends_on:
    - docs/person/prd/FN_4_運営管理_MVP_PRD.md
    - docs/ai/architecture.md
  sync_hash:
    docs/person/prd/FN_4_運営管理_MVP_PRD.md: 58ab5bf03941c60cf023a924d9e573283397781b143daf9f26127937671fa80c
    docs/ai/architecture.md: 0e5e10083494287e8c880cf15efcc6e8d0a1bff0c35959480601e5050cd18f8d
---

# PBI-11: Feature 1.1 パスコードでログインする

**PRD**: EPIC 1 > Feature 1.1
**対応 FR**: FR-01, FR-02, FR-03, FR-04, FR-05, FR-06, FR-W-01, FR-W-02, FR-W-03, FR-W-04
**対応 E2E シナリオ**: 1.1.1.1, 1.1.1.2, 1.1.1.3, 1.1.2.1, 1.1.2.2, 1.1.2.3
**依存**: PBI-00
**DoD**: 配下タスクが全て PASS ＋ 対応 E2E シナリオの `@wip` を解除 ＋ この PBI 単独で PR を出せる

仮の値 (共有パスコード・5 回・15 分・HttpOnly の Cookie) は確認事項 Q-08。

## T004: ログインの検証と 5 回で 15 分のロック

- **FR**: FR-02, FR-03, FR-W-01, FR-W-02, FR-W-03, FR-W-04
- **ファイル**: `server/domain/admin-auth.ts`、`server/store.ts`、`tests/unit/admin-auth.test.ts`

- [ ] RED
  - 空のパスコード → 「パスコードを入力してください」。連続失敗の回数は変わらない
  - 誤ったパスコードで 1〜4 回目 → 各回「パスコードが正しくありません」。回数は 1〜4
  - 4 回失敗の後に正しいパスコード → 成功。回数は 0
  - 4 回失敗 → 成功 → 誤り 4 回 → 4 回とも「パスコードが正しくありません」(ロックしない)
  - 誤ったパスコードで 5 回目 → 5 回目の応答が「ログインを一時的に制限しています。15分後に再度お試しください」
  - ロック中 (5 回目から 14 分 59 秒後) に正しいパスコード → ロックの文言で失敗
  - ロック中に空のパスコード → ロックの文言 (PRD §4) の状態図「どの入力も」)
  - 5 回目からちょうど 15 分後に正しいパスコード → 成功
  - 5 回目から 15 分後に誤ったパスコード → 「パスコードが正しくありません」で、回数は 1 (ロックしない)
- [ ] GREEN
  1. store に「ログイン失敗の記録」(連続失敗の回数・ロックの終了日時) を 1 つ持つ。接続元で分けない (PRD §7、Q-08)
  2. 現在時刻を `server/clock.ts` から取る。ロックの終了日時があり、現在時刻がそれより前なら、入力に関わらず「ロック中」を返す
  3. ロックの終了日時があり、現在時刻がそれ以降なら、終了日時を消して回数を 0 にする
  4. パスコードが空なら「空」を返す。回数は変えない (spec §8)
  5. 環境変数 `ADMIN_PASSCODE` と一致すれば回数を 0 にして「成功」を返す
  6. 一致しなければ回数を 1 足す。5 になったら終了日時を「現在時刻 + 15 分」にして「ロック中」を返す。5 未満なら「不一致」を返す
  7. 排他は不要 (1 プロセス、メモリの操作だけ)
- [ ] REFACTOR: `npm test`・`npm run typecheck` が通る

## T005: `POST /api/admin/login`

- **FR**: FR-01, FR-05, FR-W-01, FR-W-02, FR-W-03, FR-W-04
- **ファイル**: `server/routes/admin.ts`、`server/main.ts`、`server/app.ts`、`tests/unit/admin-api.test.ts`

- [ ] RED
  - 正しいパスコード → 200。`Set-Cookie` に `um_admin` と `HttpOnly` が含まれ、その Cookie で `GET /api/admin/session` が 200
  - 空 → 400 `{ "errors": { "passcode": "パスコードを入力してください" } }`。Cookie を出さない
  - 誤り → 401 `{ "errors": { "passcode": "パスコードが正しくありません" } }`
  - ロック中 → 429 `{ "errors": { "passcode": "ログインを一時的に制限しています。15分後に再度お試しください" } }`
  - `ADMIN_PASSCODE` が未設定 → どのパスコードでも成功しない
- [ ] GREEN
  1. 起動時に `ADMIN_PASSCODE` を読み、`server/app.ts` のアプリに渡す (E2E と単体テストで値を差し替えられるように)
  2. 本文の `passcode` を T004 の検証に渡す
  3. 「成功」なら T001 でセッションを作り、Cookie `um_admin` を HttpOnly・パス `/` で付けて 200 を返す
  4. 「空」は 400、「不一致」は 401、「ロック中」は 429 を、上の JSON の形で返す
  5. ログにはパスコードを出さない
- [ ] REFACTOR: `npm test`・`npm run typecheck` が通る

## T006: SCR-FN4-01 管理ログインと SCR-FN4-02 管理メニュー

- **FR**: FR-01, FR-04, FR-06
- **ファイル**: `src/features/admin/LoginPage.tsx`、`src/features/admin/MenuPage.tsx`、`src/App.tsx`、`src/api.ts`

- [ ] RED (T007 の E2E で検証する)
  - `/admin/login` に見出し「運営管理ログイン」、パスワード入力の「パスコード」、「ログイン」がある
  - 正しいパスコードで「ログイン」→ `/admin` に移り「運営管理メニュー」が出る
  - 400・401・429 → 返った文言をメッセージ欄に出し、`/admin/login` のまま
  - `/admin` に「レビュー管理」「通販リンク管理」「店舗登録」があり、それぞれ `/admin/reviews`・`/admin/listings`・`/admin/shops/new` へ移る
- [ ] GREEN
  1. `LoginPage` を作る。パスコード欄は `type` をパスワードにする (FR-04)
  2. 「ログイン」で `POST /api/admin/login` を呼ぶ。200 なら `/admin` へ移る。それ以外は `errors.passcode` をメッセージ欄に出す
  3. `MenuPage` を作り、`AdminLayout` の下の `/admin` に置く。見出しと 3 つのリンクを出す (「ログアウト」は PBI-12)
- [ ] REFACTOR: `npm run typecheck`・`npm test` が通る

## T007: Feature 1.1 の E2E のステップ

- **FR**: FR-01〜FR-03, FR-W-01〜FR-W-04
- **ファイル**: `e2e/steps/fn4-admin.steps.ts`、`server/routes/testing.ts`、`e2e/features/fn4-admin.feature` (`@wip` を外すだけ)

- [ ] RED
  - Scenario 1.1.1.1〜1.1.2.3 の 6 本が、`@wip` を外した状態で通る
  - 1.1.2.3 は `/api/__test__/clock` で 15 分進めてから正しいパスコードを入れる
  - 各 Scenario の前にログイン失敗の記録が 0 に戻っている (前の Scenario のロックが残らない)
- [ ] GREEN
  1. `/api/__test__` のデータの初期化で、ログイン失敗の記録とセッションも消す
  2. 「管理ログインを開いている」「正しいパスコード / 誤ったパスコードを入れて「ログイン」を押す」「誤ったパスコードで N 回続けて失敗している」「ロックされてから 15 分たった」のステップを書く。正しいパスコードは E2E の起動時の `ADMIN_PASSCODE` を使う
  3. 他の PBI が使う「ログインしている」のステップを、`POST /api/admin/login` を呼んで Cookie を付ける形で書く
  4. 6 本の `@wip` を外す
- [ ] REFACTOR: `npm run e2e` で 6 本が通り、他の Scenario も落ちない

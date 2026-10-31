---
meta:
  depends_on:
    - docs/person/prd/FN_4_運営管理_MVP_PRD.md
    - docs/ai/architecture.md
  sync_hash:
    docs/person/prd/FN_4_運営管理_MVP_PRD.md: 58ab5bf03941c60cf023a924d9e573283397781b143daf9f26127937671fa80c
    docs/ai/architecture.md: 0e5e10083494287e8c880cf15efcc6e8d0a1bff0c35959480601e5050cd18f8d
---

# PBI-12: Feature 1.2 ログインしていない人を管理画面に入れない [P]

**PRD**: EPIC 1 > Feature 1.2
**対応 FR**: FR-07, FR-W-05
**対応 E2E シナリオ**: 1.2.1.1, 1.2.1.2, 1.2.1.3
**依存**: PBI-11 (PBI-21・31・41 と並列可)
**DoD**: 配下タスクが全て PASS ＋ 対応 E2E シナリオの `@wip` を解除 ＋ この PBI 単独で PR を出せる

未ログインで移す仕組みは PBI-00 (T003)。この PBI はログアウトと「ログインしてください」の表示を足す。

## T008: ログアウト

- **FR**: FR-07
- **ファイル**: `server/routes/admin.ts`、`src/features/admin/MenuPage.tsx`、`src/api.ts`、`tests/unit/admin-api.test.ts`

- [ ] RED
  - ログイン中に `POST /api/admin/logout` → 204。その後、同じ Cookie で `GET /api/admin/session` は 401
  - 応答の `Set-Cookie` が `um_admin` を消す (有効期限を過去にする)
  - Cookie が無い・無効な Cookie で `POST /api/admin/logout` → 204 (冪等)
  - 片方のブラウザでログアウトしても、別のブラウザのセッションは 200 のまま
  - 画面: 「運営管理メニュー」の「ログアウト」を押す → `/admin/login` に移る
- [ ] GREEN
  1. `POST /api/admin/logout` を足す。認証のミドルウェアの対象外 (PBI-00 T002)
  2. Cookie の ID があれば T001 の削除に渡す。無くても何もしない
  3. Cookie を消す指定を付けて 204 を返す
  4. `MenuPage` に「ログアウト」を足す。押したら API を呼び、応答に関わらず `/admin/login` へ移る
- [ ] REFACTOR: `npm test`・`npm run typecheck` が通る

## T009: 「ログインしてください」と Feature 1.2 の E2E

- **FR**: FR-W-05
- **ファイル**: `src/features/admin/LoginPage.tsx`、`e2e/steps/fn4-admin.steps.ts`、`e2e/features/fn4-admin.feature` (`@wip` を外すだけ)

- [ ] RED
  - 未ログインで `/admin/reviews` を開く → `/admin/login` に「ログインしてください」(1.2.1.1)
  - ログアウトの後に `/admin` を開く → 「ログインしてください」(1.2.1.3)
  - フッターの「運営管理」から `/admin/login` を開いたとき → 「ログインしてください」を出さない (移った理由が無いため)
  - 「ログインしてください」が出ている状態で誤ったパスコードを入れる → メッセージは「パスコードが正しくありません」に替わる
- [ ] GREEN
  1. `LoginPage` は、PBI-00 T003 が渡す理由「未ログイン」があるときだけ、メッセージ欄に「ログインしてください」を出す
  2. ログインの応答で文言が返ったら、メッセージ欄をその文言に置き換える
  3. 「レビュー管理の URL を開く」「管理メニューの URL を開く」「「ログアウト」を押す」「ログアウトした」のステップを書く
  4. 1.2.1.1〜1.2.1.3 の `@wip` を外す
- [ ] REFACTOR: `npm run e2e` で 3 本が通り、他の Scenario も落ちない

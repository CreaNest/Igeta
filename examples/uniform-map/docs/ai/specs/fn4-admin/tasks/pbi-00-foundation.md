---
meta:
  depends_on:
    - docs/person/prd/FN_4_運営管理_MVP_PRD.md
    - docs/ai/architecture.md
  sync_hash:
    docs/person/prd/FN_4_運営管理_MVP_PRD.md: 58ab5bf03941c60cf023a924d9e573283397781b143daf9f26127937671fa80c
    docs/ai/architecture.md: 0e5e10083494287e8c880cf15efcc6e8d0a1bff0c35959480601e5050cd18f8d
---

# PBI-00: 基盤 (管理のセッションと認証)

**PRD**: §6-2 SCR-FN4-01 (ログインの判定・有効期間)、§8 (認証・認可、データアクセス制約)
**対応 FR**: FR-08, FR-W-06。FR-W-05 の「移す仕組み」(文言は PBI-12)
**対応 E2E シナリオ**: なし (使う側の PBI で検証する)
**依存**: FN_1〜FN_3 の基盤 (`server/store.ts`・`server/app.ts`・`src/App.tsx`・`src/api.ts`)
**DoD**: 配下タスクが全て PASS ＋ PBI-11 以降が使うセッションと認証が揃う ＋ この PBI 単独で PR を出せる

ここには PBI-11・12・21・31・32・41 の 2 つ以上が使うものだけを置く。ログインの検証とロックは PBI-11 だけが使うので PBI-11 に置く。

## T001: セッションの作成・確認・削除

- **FR**: FR-08
- **ファイル**: `server/domain/admin-auth.ts`、`server/store.ts`、`shared/types.ts`、`tests/unit/admin-auth.test.ts`

- [ ] RED
  - セッションを作る → 推測できない ID が返り、その ID は「有効」と判定される
  - 作っていない ID・空の ID → 「無効」
  - 削除した ID → 「無効」。同じ ID をもう一度削除してもエラーにならない
  - 2 つ作る → 互いに別の ID で、片方を消してももう片方は「有効」
  - store を作り直す (サーバーの再起動に当たる) → それまでの ID は全て「無効」
- [ ] GREEN
  1. store に「セッション (ID・作成日時)」の集まりを足す。メモリだけに持ち、再起動で消える (TBD-FN4-03 の MVP の扱い)
  2. 作成: 暗号用の乱数で ID を作り、作成日時を `server/clock.ts` から取って保存する
  3. 確認: ID が集まりにあれば有効。有効期間で切る処理は入れない (TBD-FN4-03)
  4. 削除: 集まりから外す。無い ID は何もしない (冪等)
  5. 排他は不要 (Node.js の 1 プロセス、メモリの操作だけ)
  6. 参考: `server/domain/reviews.ts` の store の扱い
- [ ] REFACTOR: `npm test`・`npm run typecheck` が通る

## T002: 管理 API の認証ミドルウェアと `GET /api/admin/session`

- **FR**: FR-W-06
- **ファイル**: `server/routes/admin.ts`、`server/app.ts`、`tests/unit/admin-api.test.ts`

- [ ] RED (Hono のアプリに要求を送って確かめる)
  - Cookie `um_admin` が無い → `GET /api/admin/session` は 401
  - 無効な ID の Cookie → 401
  - 有効な ID の Cookie → 200
  - Cookie が無くても `POST /api/admin/login`・`POST /api/admin/logout` はミドルウェアで止めない
  - 未ログインで `/api/admin/` 以下のその他のパス → 401 で、store は変わらない
- [ ] GREEN
  1. `server/routes/admin.ts` を作り、`server/app.ts` で `/api/admin` に組み込む
  2. ミドルウェア: login・logout 以外の全てのパスで、Cookie `um_admin` の ID を T001 の確認に渡す
  3. 無効なら 401 を返し、後ろの処理を呼ばない。応答の本文は `{ "errors": {} }` などの JSON にし、ログには要求のパスだけを出す (ID は出さない)
  4. 有効なら次へ進める
  5. `GET /api/admin/session` は、ミドルウェアを通ったら 200 `{}` を返す
- [ ] REFACTOR: `npm test`・`npm run typecheck` が通る

## T003: 管理画面のレイアウトとログインの判定

- **FR**: FR-W-05 (移す仕組み)
- **ファイル**: `src/features/admin/AdminLayout.tsx`、`src/App.tsx`、`src/api.ts`

- [ ] RED (PBI-12 の Scenario 1.2.1.1 で E2E にする。この PBI では `npm run dev` で手で確かめる)
  - 未ログインで `/admin`・`/admin/reviews`・`/admin/listings`・`/admin/shops/new` を開く → `/admin/login` に移り、移った理由 (未ログイン) をログイン画面に渡す
  - 移るまで管理画面の中身を描かない
  - `/admin/login` はこの判定の外にあり、未ログインでも開ける
  - ログイン中に `/admin/reviews` などを開く → 中身と「管理メニューへ」(`/admin` へのリンク) が出る。`/admin` では「管理メニューへ」を出さない
- [ ] GREEN
  1. `src/App.tsx` に `/admin/login` と、`AdminLayout` の下に `/admin`・`/admin/reviews`・`/admin/listings`・`/admin/shops/new` のルートを置く (中身の画面は各 PBI で差し込む)
  2. `AdminLayout` は表示の前に `GET /api/admin/session` を呼ぶ
  3. 401 なら `/admin/login` へ置き換えで移し、理由「未ログイン」を渡す。200 なら子の画面を出す
  4. `src/api.ts` に、管理 API が 401 を返したことを呼び出し元が見分けられる形を足す
- [ ] REFACTOR: `npm run typecheck`・`npm test` が通る

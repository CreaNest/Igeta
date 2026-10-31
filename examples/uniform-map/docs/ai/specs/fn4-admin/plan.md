---
meta:
  depends_on:
    - docs/person/prd/FN_4_運営管理_MVP_PRD.md
    - docs/ai/architecture.md
  sync_hash:
    docs/person/prd/FN_4_運営管理_MVP_PRD.md: 58ab5bf03941c60cf023a924d9e573283397781b143daf9f26127937671fa80c
    docs/ai/architecture.md: 0e5e10083494287e8c880cf15efcc6e8d0a1bff0c35959480601e5050cd18f8d
---

# FN_4 運営管理 実装計画

[spec.md](./spec.md) を、PRD の Feature 単位の PBI に分けて作る。タスクは [tasks.md](./tasks.md)。

## 1. 方針

- PRD の Feature 1 つを PBI 1 つにする。各 PBI は API・業務ルール・画面・E2E のステップ定義までを持ち、単独で PR を出す
- 異常系 (FR-W) は、その Feature の PBI で作る。最後にまとめない
- PBI-00 は、2 つ以上の PBI が使うものだけを持つ: セッションの保管、管理 API の認証 (401)、`GET /api/admin/session`、管理画面のレイアウトとログインの判定
- 業務ルールは `server/domain/` に置き、Vitest で検証する。ルートと画面は E2E (`e2e/features/fn4-admin.feature`) で検証する。Scenario は別担当が `@wip` 付きで書き、各 PBI がステップを足して `@wip` を外す
- フォームの検証はサーバーが正本。画面は返った文言を項目の下に出す (architecture.md §3)
- 時刻は `server/clock.ts` から取り、日付は日本時間で判定する。E2E は `/api/__test__/clock` で 15 分・31 日を進める
- FN_1〜FN_3 の store・seed・公開 API・`server/domain/listings.ts` の要確認の判定がある前提で作る

## 2. ファイル構成

| パス | 中身 | PBI |
|---|---|---|
| `server/domain/admin-auth.ts` | セッションの作成・確認・削除、ログインの検証と 5 回で 15 分のロック | 00, 11 |
| `server/domain/reviews.ts` | 管理用の並び順 (通報数の降順 → 投稿日時の降順)、非表示 (運営)・再表示 | 21 |
| `server/domain/listings.ts` | 登録の検証、管理用の一覧と状態の表示名、確認済み・販売終了 | 31, 32 |
| `server/domain/shops.ts` | 店舗登録の検証 (文字数・緯度経度の範囲・重複) | 41 |
| `server/routes/admin.ts` | `/api/admin/*` と認証のミドルウェア | 00, 11, 12, 21, 31, 32, 41 |
| `server/routes/listings.ts` | `GET /api/uniforms` (無ければ足す) | 31 |
| `server/routes/testing.ts` | ログイン失敗の記録の初期化 | 11 |
| `server/store.ts` | セッション・ログイン失敗の記録 | 00 |
| `server/app.ts`・`server/main.ts` | 管理のルートの組み込み、`ADMIN_PASSCODE` の読み込み | 00, 11 |
| `shared/types.ts` | 管理 API の型 | 00〜41 |
| `src/api.ts` | 管理 API の呼び出し、401 の扱い | 00〜41 |
| `src/App.tsx` | `/admin` 以下のルート | 00 |
| `src/features/admin/AdminLayout.tsx` | ログインの判定と「管理メニューへ」 | 00 |
| `src/features/admin/LoginPage.tsx` | SCR-FN4-01 | 11, 12 |
| `src/features/admin/MenuPage.tsx` | SCR-FN4-02 | 11, 12 |
| `src/features/admin/ReviewsAdminPage.tsx` | SCR-FN4-03 | 21 |
| `src/features/admin/ListingsAdminPage.tsx` | SCR-FN4-04 | 31, 32 |
| `src/features/admin/ShopNewPage.tsx` | SCR-FN4-05 | 41 |
| `src/features/shop-detail/` | 「店舗を登録しました」の表示 | 41 |
| `tests/unit/admin-auth.test.ts`・`admin-api.test.ts`・`reviews-admin.test.ts`・`listings-admin.test.ts`・`shops-register.test.ts` | 単体テスト | 各 PBI |
| `e2e/steps/fn4-admin.steps.ts` | FN_4 のステップ定義 | 11〜41 |

## 3. API

architecture.md §2 のとおり。この機能で使うもの:

| メソッド・パス | 応答 | 認証 | PBI |
|---|---|---|---|
| POST `/api/admin/login` | 200 (Cookie `um_admin`、HttpOnly) / 400 / 401 / 429 | 不要 | 11 |
| POST `/api/admin/logout` | 204 | 不要 | 12 |
| GET `/api/admin/session` | 200 / 401 | 要 | 00 |
| GET `/api/admin/reviews?hiddenOnly=1` | 200 / 401 | 要 | 21 |
| POST `/api/admin/reviews/:id/hide`・`/restore` | 200 / 401 / 404 | 要 | 21 |
| GET・POST `/api/admin/listings` | 200・201 / 400 / 401 / 409 | 要 | 31 |
| POST `/api/admin/listings/:id/check`・`/end` | 200 / 401 / 404 | 要 | 32 |
| POST `/api/admin/shops` | 201 / 400 / 401 / 409 | 要 | 41 |
| GET `/api/prefectures`・`/api/teams`・`/api/uniforms` | 200 | 不要 | 31, 41 |

## 4. 異常系の検証の設計

| 区分 | どこで | 応答 | 画面 |
|---|---|---|---|
| 入力の検証 (必須・文字数・範囲・形式) | `server/domain/` の検証。全項目を検証してから返す | 400 `{ "errors": { "<項目>": "<文言>" } }` | 項目の下に文言 |
| 重複 (通販リンクの URL・店舗) | 入力の検証を通った後に store を引く | 409 `{ "errors": { "<項目>": "<文言>" } }` | 項目の下に文言 |
| ログインの失敗・ロック | `server/domain/admin-auth.ts` | 401 / 429 `{ "errors": { "passcode": "<文言>" } }` | メッセージ欄 |
| 未ログイン | `server/routes/admin.ts` のミドルウェア | 401 | `/admin/login` へ移し「ログインしてください」 |
| 無い ID | ルート | 404 | 定めない (spec §8) |

文言は spec.md §3 の表をそのまま使う。409 の項目名は、通販リンクは `url`、店舗は `name` に置く。

## 5. 実装フェーズ (PBI)

| PBI | Feature | 中身 | 依存 |
|---|---|---|---|
| PBI-00 | — 基盤 | セッション、認証のミドルウェア、`GET /api/admin/session`、管理画面のレイアウトとログインの判定 | FN_1〜FN_3 の基盤 |
| PBI-11 | 1.1 パスコードでログインする | ログインの検証とロック、ログイン API、SCR-FN4-01・02 | PBI-00 |
| PBI-12 | 1.2 ログインしていない人を管理画面に入れない | ログアウト、「ログインしてください」 | PBI-11 |
| PBI-21 | 2.1 レビューを非表示・再表示する | SCR-FN4-03 と API | PBI-11 |
| PBI-31 | 3.1 通販リンクを登録する | SCR-FN4-04 の登録フォームと表、API | PBI-11 |
| PBI-32 | 3.2 通販リンクの販売状況を更新する | 確認済み・販売終了 | PBI-31 |
| PBI-41 | 4.1 新しい店舗を登録する | SCR-FN4-05 と API、店舗詳細の文言 | PBI-11 |

PBI-21 以降が PBI-11 に依存するのは、E2E の「ログインしている」をログイン API で作るため。
PBI-12・21・31・41 は互いに並列にできる。PBI-90 は置かない (全 Feature が揃わないと検証できないものが無い)。

## 6. リスクと未決

- 仮の値 (パスコードの方式・5 回・15 分・Cookie) は Q-08。変わったら `server/domain/admin-auth.ts` と Scenario 1.1.2.x を直す
- ログインの有効期間は TBD-FN4-03 (MVP はサーバーの再起動まで)
- スマートフォンでの操作は TBD-FN4-04。MVP は PC で確かめる
- PRD に記載の無い点の扱いは spec.md §8

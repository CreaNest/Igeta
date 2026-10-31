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
- PBI-00 は、2 つ以上の PBI が使うものだけを持つ: セッションの保管、管理 API の認証 (401)、`GET /api/admin/session`、管理画面のログインの判定
- 業務ルールは `server/domain/` に置き、Vitest で検証する。ルートと画面は E2E (`e2e/features/fn4-admin.feature`) で検証する。全 31 Scenario を実装済みで、`@wip` は全て外してある
- フォームの検証はサーバーが正本。画面は返った文言を項目の下に出す (architecture.md §3)
- 時刻は `server/clock.ts` の `Clock` から取り、日付は日本時間で判定する。E2E は `/api/__test__/clock` で 15 分を進め、最終確認日は `/api/__test__/listings` の `checkedDaysAgo` で過去にする
- FN_1〜FN_3 の store・seed・公開 API・`server/domain/listings.ts` の要確認の判定を使う

## 2. ファイル構成

実装済みの置き場所。`examples/uniform-map/` からの相対。

| パス | 中身 | PBI |
|---|---|---|
| `server/domain/admin-auth.ts` | `LoginGuard` (ログインの検証と 5 回で 15 分のロック)、`LOGIN_MESSAGE` | 11 |
| `server/deps.ts` | ルートが共有する状態 (`store`・`clock`・`guard`・`sessions`・`passcode`)。セッションは `sessions` (Set) に持つ | 00 |
| `server/domain/reviews.ts` (FN_2 と共有) | `sortForAdmin` (通報数の降順 → 投稿日時の降順) | 21 |
| `server/domain/listings.ts` (FN_3 と共有) | `validateListingInput` (登録の検証)、`sortListings`、`needsCheck` | 31, 32 |
| `server/domain/shops.ts` (FN_1 と共有) | `validateShopInput` (文字数・緯度経度の範囲)、`isDuplicateShop` | 41 |
| `server/domain/text.ts` (共有) | `trimmed`・`length`・`parseNonNegativeInt` | 31, 41 |
| `server/routes/admin.ts` | `/api/admin/*` と認証のミドルウェア `requireAdmin`。非表示・再表示・確認済み・販売終了の状態の変更もここで行う | 00, 11, 12, 21, 31, 32, 41 |
| `server/routes/shops.ts` (FN_1) | `GET /api/prefectures`・`/api/teams`・`/api/uniforms` | 31, 41 |
| `server/routes/testing.ts` (共有) | `POST /api/__test__/reset` でログイン失敗の記録 (`LoginGuard` を作り直す) とセッションも消す | 11 |
| `server/app.ts`・`server/main.ts` | 管理のルートの組み込み、`ADMIN_PASSCODE` の読み込み (未設定なら `uniform-admin`) | 00, 11 |
| `shared/types.ts` | `ReviewStatus` (`public` / `hidden_report` / `hidden_admin`)・`AdminReviewView`・`ListingView` | 21, 31 |
| `src/api.ts` | `api` と `ApiError` (status と errors で分岐する) | 00〜41 |
| `src/App.tsx` | `/admin/login` と、`RequireAdmin` の下の `/admin` 以下のルート | 00 |
| `src/features/admin/RequireAdmin.tsx` | ログインの判定。未ログインなら `/admin/login` へ移し「ログインしてください」を渡す | 00 |
| `src/features/admin/LoginPage.tsx` | SCR-FN4-01 | 11, 12 |
| `src/features/admin/MenuPage.tsx` | SCR-FN4-02 と「管理メニューへ」(`BackToMenu`) | 11, 12 |
| `src/features/admin/ReviewsAdminPage.tsx` | SCR-FN4-03 | 21 |
| `src/features/admin/ListingsAdminPage.tsx` | SCR-FN4-04 | 31, 32 |
| `src/features/admin/ShopNewPage.tsx` | SCR-FN4-05 | 41 |
| `src/features/shop-detail/ShopDetailPage.tsx`・`src/useFlash.ts` | 「店舗を登録しました」の表示 (画面の遷移の状態で渡す) | 41 |
| `tests/unit/admin-auth.test.ts` | ログインとロック | 11 |
| `tests/unit/reviews.test.ts`・`listings.test.ts`・`shops.test.ts` (共有) | 管理の並び順・通販リンクの登録の検証・店舗登録の検証 | 21, 31, 41 |
| `e2e/steps/admin.steps.ts` | FN_4 のステップ定義 (ログイン・表の行・確認ダイアログ・フォームの正しい内容) | 11〜41 |
| `e2e/steps/ui.steps.ts`・`data.steps.ts`・`fixtures.ts` (共有) | 汎用の操作と確認、データの投入、各 Scenario の前の初期化 | 11〜41 |
| `e2e/env.ts` | E2E のポートと `ADMIN_PASSCODE` | 11 |

ルートを API のテストで直に叩く単体テスト (`tests/unit/admin-api.test.ts` など) は無い。ルートは E2E で確かめている。

## 3. API

architecture.md §2 のとおり。この機能で使うもの:

| メソッド・パス | 応答 | 認証 | PBI |
|---|---|---|---|
| POST `/api/admin/login` | 200 `{ ok: true }` (Cookie `um_admin`、HttpOnly・SameSite=Lax) / 400 / 401 / 429 | 不要 | 11 |
| POST `/api/admin/logout` | 204 | 不要 | 12 |
| GET `/api/admin/session` | 200 / 401 | 要 | 00 |
| GET `/api/admin/reviews?hiddenOnly=1` | 200 `AdminReviewView` の配列 / 401 | 要 | 21 |
| POST `/api/admin/reviews/:id/hide`・`/restore` | 200 `{ ok: true }` / 401 / 404 | 要 | 21 |
| GET `/api/admin/listings` | 200 `ListingView` の配列 (登録日時の降順) / 401 | 要 | 31 |
| POST `/api/admin/listings` | 201 登録した `ListingView` / 400 / 401 / 409 | 要 | 31 |
| POST `/api/admin/listings/:id/check`・`/end` | 200 `{ ok: true }` / 401 / 404 / 409 (販売終了) | 要 | 32 |
| POST `/api/admin/shops` | 201 `{ id }` / 400 / 401 / 409 | 要 | 41 |
| GET `/api/prefectures`・`/api/teams`・`/api/uniforms`・`/api/shops` | 200 | 不要 | 31, 41 |

## 4. 異常系の検証の設計

| 区分 | どこで | 応答 | 画面 |
|---|---|---|---|
| 入力の検証 (必須・文字数・範囲・形式) | `server/domain/` の検証。全項目を検証してから返す | 400 `{ "errors": { "<項目>": "<文言>" } }` | 項目の下に文言 |
| 重複 (通販リンクの URL・店舗) | 入力の検証を通った後に store を引く | 409。通販リンクは `{ "errors": { "url": ... } }`、店舗は `{ "errors": { "form": ... } }` | 通販リンクは URL の下、店舗はフォームの上 |
| ログインの失敗・ロック | `server/domain/admin-auth.ts` | 400 / 401 / 429 `{ "errors": { "passcode": "<文言>" } }` | パスコードの下 |
| 未ログイン | `server/routes/admin.ts` の `requireAdmin` | 401 `{ "errors": { "form": "ログインしてください" } }` | 画面を開いたときだけ `/admin/login` へ移し「ログインしてください」 |
| 無い ID | ルート | 404 `{ "errors": { "form": "<…が見つかりません>" } }` | 定めない (spec §8) |
| 販売終了の通販リンクへの操作 | ルート | 409 `{ "errors": { "form": "販売終了の通販リンクは変更できません" } }` | ボタンを出さない |

文言は spec.md §3 の表をそのまま使う。

## 5. 実装フェーズ (PBI)

全 PBI を実装済み。チェックの状況は各 PBI のファイル。

| PBI | Feature | 中身 | 依存 |
|---|---|---|---|
| PBI-00 | — 基盤 | セッション、認証のミドルウェア、`GET /api/admin/session`、管理画面のログインの判定 | FN_1〜FN_3 の基盤 |
| PBI-11 | 1.1 パスコードでログインする | ログインの検証とロック、ログイン API、SCR-FN4-01・02 | PBI-00 |
| PBI-12 | 1.2 ログインしていない人を管理画面に入れない | ログアウト、「ログインしてください」 | PBI-11 |
| PBI-21 | 2.1 レビューを非表示・再表示する | SCR-FN4-03 と API | PBI-11 |
| PBI-31 | 3.1 通販リンクを登録する | SCR-FN4-04 の登録フォームと表、API | PBI-11 |
| PBI-32 | 3.2 通販リンクの販売状況を更新する | 確認済み・販売終了 | PBI-31 |
| PBI-41 | 4.1 新しい店舗を登録する | SCR-FN4-05 と API、店舗詳細の文言 | PBI-11 |

PBI-21 以降が PBI-11 に依存するのは、E2E の「運営管理にログインしている」をログイン API で作るため。
PBI-12・21・31・41 は互いに並列にできる。PBI-90 は置かない (全 Feature が揃わないと検証できないものが無い)。

## 6. リスクと未決

- 仮の値 (パスコードの方式・5 回・15 分・Cookie) は Q-08。変わったら `server/domain/admin-auth.ts` と Scenario 1.1.2.x を直す
- ログインの有効期間は TBD-FN4-03 (MVP はサーバーの再起動まで。実装もそのとおり)
- スマートフォンでの操作は TBD-FN4-04。MVP は PC で確かめる
- データはメモリに持つので、再起動で登録内容も消える (Q-16)
- 店舗の取扱ユニフォームを登録する画面が無い (Q-17)
- PRD に記載の無い点の実装での扱いは spec.md §6・§8

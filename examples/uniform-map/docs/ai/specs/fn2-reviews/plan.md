---
meta:
  depends_on:
    - docs/person/prd/FN_2_レビュー_MVP_PRD.md
    - docs/ai/architecture.md
  sync_hash:
    docs/person/prd/FN_2_レビュー_MVP_PRD.md: sha256:86faaa5628725cfb90282ddc3bf1a82412c5cc22d9ec2314bc6a5de18dfecf29
    docs/ai/architecture.md: sha256:0e5e10083494287e8c880cf15efcc6e8d0a1bff0c35959480601e5050cd18f8d
---

# FN_2 レビュー 実装計画

要件は [spec.md](./spec.md)、タスクは [tasks.md](./tasks.md)。技術の前提は [architecture.md](../../architecture.md)。

## 1. 方針

- PRD の Feature 単位に縦に切る。Feature 1.1 → PBI-11、2.1 → PBI-21、3.1 → PBI-31
- 複数の Feature が使うもの (レビューの型と store、平均評価、レビュー欄の土台) だけを PBI-00 に置く
- 業務ルールは `server/domain/reviews.ts` と `server/domain/rating.ts` に置き、Vitest で境界値を確かめる
- フォームの検証はサーバーが正本。画面は 400 で返った `errors` の文言を各項目の下に出す。画面側で文字数の検証はしない
- 時刻は `server/clock.ts` から取る。24 時間の境界は E2E で `/api/__test__/clock` を使って確かめる
- 異常系 (FR-W) は、その Feature の PBI の中で作る

## 2. 前提とする他機能の成果物

| 成果物 | 持ち主 | FN_2 での使い道 |
|---|---|---|
| `server/app.ts`・`server/main.ts`・`server/clock.ts`・`server/store.ts` の店舗部分・`server/seed/` | FN_1 の基盤 | ルートの登録、時刻、店舗の有無の判定 |
| `server/routes/testing.ts` (`/api/__test__/*`、`E2E=1` のときだけ) | FN_1 の基盤 | レビューの投入を足す |
| SCR-FN1-02 店舗詳細 (`src/features/shop-detail/`) と評価欄「★{平均評価}」「レビュー{件数}件」 | FN_1 Feature 3.1 | レビュー欄を埋め込む。投稿・通報の後に評価欄を取り直す |

`server/domain/rating.ts` は FN_1 と共有する。FN_1 が先に作っていればそれを使い、無ければ PBI-00 で作る。

## 3. ファイル構成

```text
shared/types.ts                     # レビューの型を足す
server/
├── store.ts                        # レビューの置き場を足す
├── domain/
│   ├── rating.ts                   # 平均評価 (FN_1 と共有)
│   └── reviews.ts                  # 検証・連投・並び順・通報
└── routes/
    ├── reviews.ts                  # GET・POST /api/shops/:id/reviews、POST /api/reviews/:id/reports
    └── testing.ts                  # レビューの投入を足す
src/
├── App.tsx                         # /shops/:id/reviews/new を足す
├── api.ts                          # レビューの取得・投稿・通報を足す
├── format.ts                       # 日付「YYYY/MM/DD」(日本時間)・評価「★x.x」
└── features/reviews/               # レビュー欄・投稿画面・通報済みの記録
tests/unit/
├── rating.test.ts
└── reviews.test.ts
e2e/steps/fn2-reviews.steps.ts      # e2e/features/fn2-reviews.feature のステップ
```

## 4. API

architecture.md 2 節のとおり。FN_2 で決める中身だけを書く。

| API | 応答 | 中身 |
|---|---|---|
| GET `/api/shops/:id/reviews` | 200 `{ reviews, total }` / 404 | 公開中だけ。`sort` は `new` / `high` / `low`、それ以外と未指定は `new`。`limit` は 10。`total` は公開中の件数 |
| POST `/api/shops/:id/reviews` | 201 / 400 / 404 / 409 | 400 は `{ "errors": { "nickname": "...", "rating": "...", "body": "..." } }` (該当する項目だけ)。409 は `{ "errors": { "form": "同じ店舗へのレビューは24時間に1件までです" } }` |
| POST `/api/reviews/:id/reports` | 200 `{ hidden }` / 404 | 公開中のレビューの通報数に 1 を足す。`hidden` は今回の通報で非表示になったか。存在しない・非表示のレビューは 404 |

レビューの状態の値は `public` (公開中) / `hidden` (非表示)、非表示の理由は `report` (通報) / `admin` (運営)。FN_4 も同じ値を使う。

通報済みの記録は localStorage のキー `um_reported_reviews` に、レビュー ID の配列 (JSON) で持つ。

## 5. 異常系のバリデーション設計

| 判定 | 置き場所 | 条件 (前後の空白を除いた文字数) | HTTP | 文言 |
|---|---|---|---|---|
| ニックネーム | `server/domain/reviews.ts` | 0 / 21 以上 | 400 | 「ニックネームを入力してください」/「ニックネームは20文字以内で入力してください」 |
| 評価 | 同上 | 1〜5 の整数でない (未指定を含む) | 400 | 「評価を選択してください」 |
| 本文 | 同上 | 9 以下 / 1001 以上 | 400 | 「本文は10文字以上で入力してください」/「本文は1000文字以内で入力してください」 |
| 連投 | 同上 | 同じ店舗・同じニックネームで `既存の投稿日時 > 今 − 24時間` | 409 | 「同じ店舗へのレビューは24時間に1件までです」 |
| 店舗なし | `server/routes/reviews.ts` | 店舗 ID が store に無い | 404 | 画面は「店舗が見つかりません」と「マップに戻る」 |
| 保存失敗 | 画面 | 通信の失敗、または 201・400・404・409 以外 | — | 「投稿できませんでした。時間をおいて再度お試しください」 |
| 通報失敗 | 画面 | 通信の失敗、または 200 以外 | — | 「通報できませんでした。時間をおいて再度お試しください」 |

- 検証は全項目をまとめて行い、文言を全て返す。連投の判定は検証が通ってから行う
- 文字数は前後の空白を除いてから数える。保存する値も前後の空白を除いた値にし、連投の判定も除いた値で比べる
- 文字数はサロゲートペアを 1 文字と数える (コードポイント単位)
- 連投の判定と保存は、間に非同期の待ちを挟まずに続けて行う。Node.js は 1 スレッドでメモリの store を使うので、排他のロックは要らない
- 通報数の加算と非表示も同じく続けて行う。同じ通報を 2 回送ると 2 件と数える (冪等にしない。同じブラウザの 2 回目は画面で防ぐ)
- サーバーのエラーは `console.error` にキー `reviews.post` / `reviews.report` で出す

## 6. 実装フェーズ (PBI)

| PBI | 中身 | 依存 | 並列 |
|---|---|---|---|
| [PBI-00](./tasks/pbi-00-foundation.md) | レビューの型と store・テスト用の投入、平均評価、日付と評価の表示形式、一覧 API (新しい順)、レビュー欄の土台 | FN_1 の基盤・Feature 3.1 | — |
| [PBI-11](./tasks/pbi-11-write-review.md) | Feature 1.1 投稿。検証・連投・投稿 API・投稿画面・成功表示 | PBI-00 | [P] |
| [PBI-21](./tasks/pbi-21-read-reviews.md) | Feature 2.1 閲覧。並び順・10 件ずつ・0 件 | PBI-00 | [P] |
| [PBI-31](./tasks/pbi-31-report-review.md) | Feature 3.1 通報。通報 API・自動非表示・確認ダイアログ・通報済みの記録 | PBI-00 | [P] |
| [PBI-90](./tasks/pbi-90-cross-cutting.md) | レビュー欄の 375px 幅の確認と全体回帰 | PBI-11・21・31 | — |

PBI-11・21・31 は互いに依存しない。PBI-00 の後に並行で進められる。

## 7. 検証

| コマンド | 期待 |
|---|---|
| `npm test` | 全件 PASS |
| `npm run typecheck` | エラー 0 |
| `npm run e2e` | `@wip` を外した Scenario が全件 PASS |

Lint のスクリプトは package.json に無い。

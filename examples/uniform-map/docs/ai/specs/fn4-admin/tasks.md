---
meta:
  depends_on:
    - docs/person/prd/FN_4_運営管理_MVP_PRD.md
    - docs/ai/architecture.md
  sync_hash:
    docs/person/prd/FN_4_運営管理_MVP_PRD.md: 58ab5bf03941c60cf023a924d9e573283397781b143daf9f26127937671fa80c
    docs/ai/architecture.md: 0e5e10083494287e8c880cf15efcc6e8d0a1bff0c35959480601e5050cd18f8d
---

# FN_4 運営管理 タスク (目次)

計画は [plan.md](./plan.md)、要件は [spec.md](./spec.md)。個別のタスクは `tasks/` の PBI ごとのファイルに書く。

## 共通の規約

- タスク ID は FN_4 の全ファイル通しで T001 から振る
- 各タスクは RED (検証観点) → GREEN (処理の手順) → REFACTOR (確認のコマンド) の順に進める
- REFACTOR では `npm test`・`npm run typecheck` を流し、全て通ることを確かめる。E2E のタスクは `npm run e2e` で Scenario が通ることを確かめる
- コードのスニペットは書かない。文言・ステータス・JSON の形・ファイル名だけを契約として書く
- `[P]` は依存の無い PBI 同士で並列にできる印
- 状況: 全 PBI を実装済み。feature の `@wip` は全て外してあり、FN_4 の 31 Scenario が PASS する。単体テストに無い観点は各 PBI のファイルに `[ ]` で残す

## FR ↔ Feature 対応表

| Feature | 名称 | 対応 FR | 対応 E2E シナリオ | PBI |
|---|---|---|---|---|
| — | 基盤 | FR-08, FR-W-06 (FR-W-05 の移す仕組み) | — | PBI-00 |
| 1.1 | パスコードでログインする | FR-01〜FR-06, FR-W-01〜FR-W-04 | 1.1.1.1〜1.1.2.3 | PBI-11 |
| 1.2 | ログインしていない人を管理画面に入れない | FR-07, FR-W-05 | 1.2.1.1〜1.2.1.3 | PBI-12 |
| 2.1 | レビューを非表示・再表示する | FR-09〜FR-14, FR-W-07, FR-W-08 | 2.1.1.1〜2.1.2.3 | PBI-21 |
| 3.1 | 通販リンクを登録する | FR-15〜FR-19, FR-W-09〜FR-W-13 | 3.1.1.1〜3.1.2.3 | PBI-31 |
| 3.2 | 通販リンクの販売状況を更新する | FR-20〜FR-23, FR-W-14, FR-W-15 | 3.2.1.1〜3.2.1.3 | PBI-32 |
| 4.1 | 新しい店舗を登録する | FR-24〜FR-26, FR-W-16〜FR-W-21 | 4.1.1.1〜4.1.2.3 | PBI-41 |

spec の FR-01〜FR-26 と FR-W-01〜FR-W-21 は、全てどれかの PBI に入っている。

## PBI 一覧

| PBI | ファイル | タスク | 依存 |
|---|---|---|---|
| PBI-00 | [pbi-00-foundation.md](./tasks/pbi-00-foundation.md) | T001〜T003 | FN_1〜FN_3 の基盤 |
| PBI-11 | [pbi-11-login.md](./tasks/pbi-11-login.md) | T004〜T007 | PBI-00 |
| PBI-12 | [pbi-12-access-guard.md](./tasks/pbi-12-access-guard.md) | T008〜T009 | PBI-11 |
| PBI-21 | [pbi-21-review-moderation.md](./tasks/pbi-21-review-moderation.md) | T010〜T013 | PBI-11 |
| PBI-31 | [pbi-31-listing-register.md](./tasks/pbi-31-listing-register.md) | T014〜T018 | PBI-11 |
| PBI-32 | [pbi-32-listing-status.md](./tasks/pbi-32-listing-status.md) | T019〜T021 | PBI-31 |
| PBI-41 | [pbi-41-shop-register.md](./tasks/pbi-41-shop-register.md) | T022〜T025 | PBI-11 |

## 依存関係

```mermaid
flowchart LR
  P00[PBI-00 基盤] --> P11[PBI-11 ログイン]
  P11 --> P12[PBI-12 締め出し]
  P11 --> P21[PBI-21 レビュー管理]
  P11 --> P31[PBI-31 通販リンク登録]
  P31 --> P32[PBI-32 販売状況]
  P11 --> P41[PBI-41 店舗登録]
```

PBI-12・PBI-21・PBI-31・PBI-41 は並列にできる。

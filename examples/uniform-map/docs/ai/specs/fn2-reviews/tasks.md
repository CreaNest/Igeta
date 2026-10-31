---
meta:
  depends_on:
    - docs/person/prd/FN_2_レビュー_MVP_PRD.md
    - docs/ai/architecture.md
  sync_hash:
    docs/person/prd/FN_2_レビュー_MVP_PRD.md: sha256:86faaa5628725cfb90282ddc3bf1a82412c5cc22d9ec2314bc6a5de18dfecf29
    docs/ai/architecture.md: sha256:0e5e10083494287e8c880cf15efcc6e8d0a1bff0c35959480601e5050cd18f8d
---

# FN_2 レビュー タスク (目次)

計画は [plan.md](./plan.md)、要件は [spec.md](./spec.md)。個別のタスクは PBI ごとのファイルに書く。

## 共通規約

- タスク ID は FN_2 の全ファイル通しの連番 (T001〜)。ファイルごとに振り直さない
- 1 行の形: `- [ ] T001 [P] 内容 — 対象ファイル`。`[P]` は同じ PBI の中で他のタスクと並行できるもの
- 各タスクは RED (検証観点) → GREEN (処理ロジック) → REFACTOR (検証コマンド) の順に進める
- コードは書かない。書いてよいのは API の JSON の形・enum の値・画面の文言・ファイル名だけ
- 1 タスクは 5 ファイル以下
- E2E の Scenario は別担当が `e2e/features/fn2-reviews.feature` に `@wip` 付きで書く。PBI の中でステップを作り、該当 Scenario の `@wip` を外す
- REFACTOR は `npm test`・`npm run typecheck` を流し、全件 PASS・エラー 0 を確かめる。E2E を有効にしたタスクは `npm run e2e` も流す

## FR ↔ Feature 対応表

| Feature | 名称 | 対応 FR | 対応 E2E シナリオ | PBI |
|---|---|---|---|---|
| — | 基盤 | FR-09, FR-10, FR-15 | — (2.1.1.1 は PBI-21 で有効化) | PBI-00 |
| 1.1 | 店舗のレビューを書く | FR-01〜FR-08, FR-16, FR-23, FR-W-01〜FR-W-09 | 1.1.1.1〜1.1.3.3 | PBI-11 |
| 2.1 | 店舗のレビューを並び替えて読む | FR-11〜FR-14, FR-W-10 | 2.1.1.1〜2.1.2.3 | PBI-21 |
| 3.1 | レビューを通報する | FR-17〜FR-22, FR-W-11 | 3.1.1.1〜3.1.2.3 | PBI-31 |
| — | 横断の仕上げ | FR-24 | 全 Scenario の回帰 | PBI-90 |

FR-01〜FR-24・FR-W-01〜FR-W-11 の全件が、上のどれか 1 つの PBI に入っている。

## PBI 一覧

| PBI | ファイル | タスク | 依存 |
|---|---|---|---|
| PBI-00 基盤 | [tasks/pbi-00-foundation.md](./tasks/pbi-00-foundation.md) | T001〜T006 | FN_1 の基盤・Feature 3.1 |
| PBI-11 Feature 1.1 [P] | [tasks/pbi-11-write-review.md](./tasks/pbi-11-write-review.md) | T007〜T012 | PBI-00 |
| PBI-21 Feature 2.1 [P] | [tasks/pbi-21-read-reviews.md](./tasks/pbi-21-read-reviews.md) | T013〜T016 | PBI-00 |
| PBI-31 Feature 3.1 [P] | [tasks/pbi-31-report-review.md](./tasks/pbi-31-report-review.md) | T017〜T020 | PBI-00 |
| PBI-90 横断の仕上げ | [tasks/pbi-90-cross-cutting.md](./tasks/pbi-90-cross-cutting.md) | T021〜T022 | PBI-11・PBI-21・PBI-31 |

## 依存関係

```mermaid
flowchart LR
  FN1[FN_1 基盤・店舗詳細] --> P00[PBI-00 基盤]
  P00 --> P11[PBI-11 投稿]
  P00 --> P21[PBI-21 閲覧]
  P00 --> P31[PBI-31 通報]
  P11 --> P90[PBI-90 仕上げ]
  P21 --> P90
  P31 --> P90
```

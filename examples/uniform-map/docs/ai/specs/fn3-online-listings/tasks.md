---
meta:
  depends_on:
    - docs/person/prd/FN_3_ネット販売一覧_MVP_PRD.md
    - docs/ai/architecture.md
  sync_hash:
    docs/person/prd/FN_3_ネット販売一覧_MVP_PRD.md: d957fa6ee4d993c6f6c269721d0b5e984f3a59705de30898102199861aec4d0f
    docs/ai/architecture.md: 0e5e10083494287e8c880cf15efcc6e8d0a1bff0c35959480601e5050cd18f8d
---

# FN_3 ネット販売一覧 タスク (目次)

入力: [spec.md](./spec.md)・[plan.md](./plan.md)。個別のタスクは PBI ごとのファイルに書く。

## 共通規約

- タスク ID は FN_3 の全ファイル通しで `T001`〜。ファイルごとに振り直さない
- 各タスクは RED (検証観点) → GREEN (処理ロジック) → REFACTOR (検証コマンド) の順に進める
- RED は「入力・状態 → 期待結果」で書き、境界値と異常系を含める。GREEN は番号付きの手順で書く。コードは書かない
- 1 タスクで触るファイルは 5 つまで
- PBI の DoD: 配下タスクが全て PASS、対応 E2E シナリオ (`e2e/features/fn3-online-listings.feature`) の `@wip` を外して PASS、その PBI 単独で PR を出せる
- 状況: 全 PBI を実装済み。feature の `@wip` は全て外してあり、22 Scenario が PASS する。単体テストは `tests/unit/listings.test.ts`。未着手の観点は各 PBI のファイルに `[ ]` で残す

## FR ↔ Feature 対応表

| Feature | 名称 | 対応 FR | 対応 E2E シナリオ | PBI |
|---|---|---|---|---|
| — | 基盤 | (FR-02・FR-10・FR-13 の前提: 型・store・日本時間・表示書式) | (Given の投入) | PBI-00 |
| 1.1 | ネットで買えるユニフォームを見る | FR-01, FR-02, FR-03, FR-04, FR-W-01, FR-W-02 | 1.1.1.1〜1.1.2.3 | PBI-11 |
| 1.2 | 条件で絞り込み、並び替える | FR-05, FR-06, FR-07, FR-08, FR-09, FR-09a, FR-W-03, FR-W-04, FR-W-05 | 1.2.1.1〜1.2.3.3 | PBI-12 |
| 2.1 | 販売状況を確かめて販売ページへ移る | FR-10, FR-11, FR-12, FR-13, FR-W-06 | 2.1.1.1〜2.1.2.4 | PBI-21 |

spec の FR 14 件 (FR-09a を含む)・FR-W 6 件は全て PBI-11・12・21 のいずれかに入る。PBI-90 は置かない。

## PBI 一覧

| PBI | ファイル | タスク | 依存 | 並列 |
|---|---|---|---|---|
| PBI-00 基盤 | [tasks/pbi-00-foundation.md](./tasks/pbi-00-foundation.md) | T001〜T004 | FN_1 の基盤 | — |
| PBI-11 Feature 1.1 | [tasks/pbi-11-view-listings.md](./tasks/pbi-11-view-listings.md) | T005〜T008 | PBI-00 | — |
| PBI-12 Feature 1.2 | [tasks/pbi-12-filter-and-sort.md](./tasks/pbi-12-filter-and-sort.md) | T009〜T014 | PBI-11 | [P] |
| PBI-21 Feature 2.1 | [tasks/pbi-21-open-sales-page.md](./tasks/pbi-21-open-sales-page.md) | T015〜T019 | PBI-11、FN_1 の SCR-FN1-02 | [P] |

## 依存関係

```text
FN_1 の基盤 ─→ PBI-00 ─→ PBI-11 ─┬─→ PBI-12
                                  └─→ PBI-21 ←─ FN_1 の SCR-FN1-02
```

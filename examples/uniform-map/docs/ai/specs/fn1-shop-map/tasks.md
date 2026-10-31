---
meta:
  depends_on:
    - docs/person/prd/FN_1_店舗マップ_MVP_PRD.md
    - docs/ai/architecture.md
  sync_hash:
    docs/person/prd/FN_1_店舗マップ_MVP_PRD.md: sha256:278869fcf14ac4b7329d922ef7d1cde3e139746695581931772e8573770f65dd
    docs/ai/architecture.md: sha256:0e5e10083494287e8c880cf15efcc6e8d0a1bff0c35959480601e5050cd18f8d
---

# FN_1 店舗マップ タスク (目次)

個別のタスクは PBI ごとのファイルに書く。方針・API・異常系の設計は [plan.md](./plan.md)、要件は [spec.md](./spec.md)。

## 共通規約

- タスク ID は FN_1 の全ファイル通しの連番 (T001〜T022)。ファイルごとに振り直さない
- 1 タスクの書き方: 見出し `### T0nn <名称>`、対象ファイル、RED (検証観点)、GREEN (処理の手順)、REFACTOR (実行するコマンドと期待結果)。コードは書かない
- RED はテストを先に書いて失敗を確かめる。GREEN は RED を通す最小の実装。REFACTOR は `npm test` と `npm run typecheck` が通ることを確かめる
- 1 タスクの対象ファイルは 5 つまで
- E2E の Scenario は `e2e/features/fn1-shop-map.feature` のもの。ステップ定義は `e2e/steps/` 直下 (`fixtures.ts`・`data.steps.ts`・`ui.steps.ts`・`shop.steps.ts` など、FN_1〜FN_4 で共有) に書く。全 24 件の `@wip` は外し済み
- 進んだらチェックボックス `- [x]` を付ける。実装と、RED が求めるテスト (単体テストまたは E2E) があるのを確かめたものだけを `[x]` にした。実装は済んだが計画した単体テストが無いもの (T001・T002・T004・T005・T007・T008・T011・T012・T017) は `[ ]` のまま

## FR ↔ Feature 対応表

| Feature | 名称 | 対応 FR | 対応 E2E シナリオ | PBI |
| :-- | :-- | :-- | :-- | :-- |
| — | 基盤 | FR-27, FR-28, FR-30 | — | PBI-00 |
| 1.1 | 全国の店舗を地図とリストで見る | FR-01〜FR-10, FR-29, FR-W-01, FR-W-02, FR-W-07 | 1.1.1.1〜1.1.2.3 | PBI-11 |
| 2.1 | 都道府県・チーム・キーワードで絞り込む | FR-11〜FR-16, FR-W-03, FR-W-04 | 2.1.1.1〜2.1.2.3 | PBI-21 |
| 2.2 | 検索条件を URL で共有する | FR-17〜FR-19, FR-W-05, FR-W-06 | 2.2.1.1〜2.2.1.3 | PBI-22 |
| 3.1 | 店舗の基本情報と取扱ユニフォームを見る | FR-20〜FR-26, FR-29, FR-W-08, FR-W-09 | 3.1.1.1〜3.1.3.3 | PBI-31 |

spec の FR-01〜FR-30 と FR-W-01〜FR-W-09 は、全てどこかの PBI に入る。FR-29 (幅 375px) は画面ごとに PBI-11 (SCR-FN1-01) と PBI-31 (SCR-FN1-02) の両方で確かめる。FR-27 (平均評価) は Feature 1.1 と 3.1 が共有するため PBI-00 に置く。

## PBI 一覧

| PBI | ファイル | タスク | 依存 | 並列 |
| :-- | :-- | :-- | :-- | :-- |
| PBI-00 基盤 | [pbi-00-foundation.md](./tasks/pbi-00-foundation.md) | T001〜T006 | なし | — |
| PBI-31 Feature 3.1 | [pbi-31-shop-detail.md](./tasks/pbi-31-shop-detail.md) | T007〜T010 | PBI-00 | — |
| PBI-11 Feature 1.1 | [pbi-11-map-and-list.md](./tasks/pbi-11-map-and-list.md) | T011〜T015 | PBI-00、PBI-31 | — |
| PBI-21 Feature 2.1 | [pbi-21-search.md](./tasks/pbi-21-search.md) | T016〜T019 | PBI-11 | — |
| PBI-22 Feature 2.2 | [pbi-22-url-share.md](./tasks/pbi-22-url-share.md) | T020〜T022 | PBI-21 | — |

PBI-90 (横断の仕上げ) は置かない。理由は plan.md §5。

## 依存関係

```text
PBI-00 → PBI-31 → PBI-11 → PBI-21 → PBI-22
```

- PBI-31 → PBI-11: Scenario 1.1.2.2 は店舗詳細の見出しで確かめるため
- PBI-11 → PBI-21: 検索条件は PBI-11 の地図・リスト・件数を絞り込む
- PBI-21 → PBI-22: URL は PBI-21 の検索条件と選択肢を使う
- 依存の無い PBI の組が無いため、`[P]` の PBI は無い

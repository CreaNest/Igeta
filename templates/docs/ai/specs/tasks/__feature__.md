---
id: <kebab-slug>            # 例: tasks-reservation
title: 実装タスク — <機能名>
type: design
kind: tasks
id_prefix: T
id_pattern: bare-numeric    # T001 形式 (ハイフン無し)。タスク行の行頭 (`- T001`) に 1 つずつ振る
status: draft
canonical: true
owners: [eng]
created: YYYY-MM-DD
depends_on: [function-list]
relates_to: [sequence-spec, test-spec]
---

# 実装タスク — <機能名>

> **TL;DR**: <この機能を動く状態にするまでの分解を 1 文で>
> - 1 タスク = 1 commit 相当。**進み具合は GitHub Issue (1 PBI = 1 件) と Projects が持ち、本書には書かない**
> - タスク行は `- T001 …` で書き、行頭に印を置かない。確認の事実も本書に書かず Issue に書く
> - `[P]` は**別ファイルを触る**タスクにだけ付く。同じファイルを触るタスクは並列にしない

**Issue**: 未起票

<!-- 承認前は「未起票」。計画の PR が merge されたら、Issue を作った担当がすぐ Issue の URL に置き換える PR を出す。形は <https://github.com/<owner>/<repo>/issues/<番号>> か Markdown のリンクで、後ろに空白で区切ったラベル (Issue の題の鍵と同じ `PRD01-E01-F01/PBI-01` など。ADR-0027) を付けてよい。PBI が複数なら PBI ごとに 1 行。引用 (>) や箇条書きの中でも外でもよい。値は docs-check が見る -->

## 関連

| 区分 | 文書 | 対応 ID |
|---|---|---|
| 上流 (depends_on) | [機能一覧](../../../person/design/shared/01-function-list.md) / シーケンス (`ai/specs/<まとまり>/sequences/`) / テーブル定義 (`ai/specs/<まとまり>/tables/`) | FN-* / SEQ-* / TBL-* |
| 下流 | テスト仕様 (`ai/specs/<まとまり>/tests/`) / 実装 | TST-* |

<!--
  行形式: - T001 [P] [FN-001] 説明 (触るファイルのパス)
    - T001    連番。文書内で一意。振り直さない (完了後も番号を再利用しない)
    - [P]     並列実行可。**触るファイルが他タスクと重ならない場合のみ**付ける
    - [FN-001] 追跡する上流 ID。無いタスクは作らない (誰も頼んでいない作業になる)
    - (path)  触るファイル。書けないタスクは分解が足りない
  この文書の中で T 番号で始まる箇条書きはタスク行だけにする (読めない行は analyze が解析の失敗として出す)
  出典: GitHub spec-kit tasks-template / Kiro tasks.md
-->

## Phase 1 Setup

<!-- 依存の追加・設定・scaffold。ここが終わるまで他 Phase は始められない -->

- T001 [FN-000] <scaffold / 依存追加> (`<path/to/file.ts>`)

## Phase 2 Foundational

<!-- 複数ユーザーストーリーが共有する土台 (schema / port / 共通エラー)。ここを飛ばすと後で全部書き直す -->

- T010 [FN-000] <共通基盤> (`<path/to/file.ts>`)

## Phase 3+ User Story

<!-- ユーザーストーリーごとに H3 を切る。1 ストーリー完了ごとに動作確認できる粒度にする -->

### US-1 <ストーリー名> (FN-001)

- T100 [P] [FN-001] <ドメイン> (`<path/to/file.ts>`)
- T101 [FN-001] <ユースケース> (`<path/to/file.ts>`)

## Polish

<!-- 仕上げ。ここに「あとで直す」を積まない (原則: サイレント縮退禁止)。積むなら person の「決めてほしいこと」へ返す -->

- T900 [FN-001] <ログ・監査・文言の整合> (`<path/to/file.ts>`)

## 依存と並列

| 前提 | 後続 | 理由 |
|---|---|---|
| T001 | T010 | scaffold が無いと配置先が無い |

**並列にしてよい組**: <同じファイルを触らない T番号の組>

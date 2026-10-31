---
id: adr-0019-task-progress-in-github-issues
title: ADR-0019 task の進み具合の正本は GitHub Issue と Projects に置く — tasks の文書は作業の中身だけを書いて Issue を指す
type: adr
kind: adr
arc42: 9
status: proposed
canonical: true
owners: [eng]
created: 2026-11-01
proposed: 2026-11-01
awaiting: CEO
depends_on: [adr-0009-kind-placement, adr-0008-human-approval-scope]
relates_to: [adr-0013-decision-status-folders]
---

# ADR-0019: task の進み具合の正本は GitHub Issue と Projects に置く — tasks の文書は作業の中身だけを書いて Issue を指す

> **TL;DR**: 1 PBI (Feature 1 つ分の作業単位) を GitHub Issue 1 件にし、状態 (未着手・作業中・完了など) は GitHub Projects が持つ。
> tasks の文書 (`kind: tasks`) は作業の中身 (RED / GREEN の手順・触るファイル) だけを書き、先頭に Issue の URL を書く。
> - 文書に進み具合 (チェックの付け外し・「状況:」の文) を書かない。行頭の `- [ ]` は行形式の印として残し、付け外ししない
> - Issue は kind ではなく docs/ の外に置く物。kind の数 (47) と置き場所の表の kind は変えない

## 関連

- **上流 (depends_on)**: ADR-0009 (kind の置き場所の表は要件 02 §7 に置く) / ADR-0008 (`person/` は人の承認が要る)
- **下流**: 要件定義書 02 §7 の tasks の行と「決まり」の表 / 文書体系の手引き §2 / tasks の雛形 / 計画を作るスキル

## Status

2026-11-01 提案。CEO が「進み具合の正本を GitHub Issue と Projects に置く」案を選んだのを受けて起案。CEO の判断待ち。

## Context

tasks の文書は、行頭のチェックボックスと「状況:」の文で進み具合を持っていた。進み具合は人が承認する決まりではなく、作業のたびに変わる状態で、
文書に書くと実物 (merge した PR・閉じた Issue) とずれる。PBI ごとにファイルを分けても、チェックの更新は作業の PR とは別の変更になり、
付け忘れと付けすぎを検査で見分けられない。PBI は 1 件ずつ PR で閉じるので、状態の真実は GitHub 側に既にある。

## Decision Drivers

- 状態の真実を 1 か所に置く。書き手が 2 つあると食い違う
- 状態は作業の結果 (PR の merge・Issue の close) から動き、人が手で写さない
- 文書は承認の対象 (何を作るか・どう作るか) に絞り、量を増やさない
- 新しい kind を足さない (要件定義書 02 の制約)

## Decision

**採用: 1 PBI = 1 GitHub Issue。状態は GitHub Projects の項目が持つ。tasks の文書は作業の中身だけを書き、先頭に Issue の URL を書く**。

| 判断軸 | 採用案 | 理由 |
|---|---|---|
| 1 単位 | PBI 1 つに Issue 1 件。Issue の題は PBI の ID と名前、本文は tasks の文書へのリンクと完了の定義 (DoD) | PBI は単独で PR を出せる単位で、Issue と PR が 1 対 1 で結べる |
| 2 状態 | 状態は Projects の項目 (Status のフィールド) だけが持つ。PR の本文に `Closes #<番号>` を書き、merge で Issue を閉じる | 状態が作業の結果から動く。手で写す工程が無い |
| 3 文書 | tasks の文書の先頭に Issue の URL を 1 行書く。本文は RED / GREEN / REFACTOR の手順と触るファイルだけ。チェックの付け外しと「状況:」の文は書かない | 文書は中身、Issue は状態。両方に同じことを書かない |
| 4 行形式 | 行頭の `- [ ]` は、`analyze`・`review-sheet --diff` が読む行形式の印として残す。付け外ししない (付いていても状態とは読まない) | 既存の検査の行形式を変えずに、進み具合の意味だけを外す |
| 5 置き場所 | Issue は docs/ の外 (GitHub 側) に置く物で、kind ではない。要件 02 §7 の表の kind・47 の数・置ける場所は変えない | 新しい kind を足さない。置き場所の検査の対象は docs/ の中だけ |
| 6 書き手 | Issue の起票・Projects への追加・状態の更新は AI が行ってよい。人の承認は PR の merge と `person/` の文書で取る | 状態は承認の対象ではない。AI だけで確定してよいものは `ai/` 側と同じ扱い |

## 確定させる人の分け方との関係

置き場所の分け方 (人の承認が要る決まりは `person/`、AI だけで確定してよいものは `ai/`) は変えない。Issue は「AI が起票と更新をしてよい状態」で、
`ai/` の文書と同じく人の承認を要しない。人が承認するのは、何を作るか (`person/` の要件・設計) と、変更そのもの (PR の merge) で、Issue の状態はその結果を写すだけ。

## ADR-0013 との関係

ADR-0013 は、決定 (ADR・決定台帳) の入口に GitHub Issue を使う案を後にした。本 ADR は決定ではなく task の進み具合だけを Issue に置くので、
ADR-0013 の決定 (決定の状態は承認の記録だけが変え、正本は docs/ の中) とは衝突しない。決定台帳の入口を Issue にするかは、ADR-0013 の再検討トリガのまま残す。

## 却下した選択肢

- **文書を正本にして、CI で Issue と照合する**: 書き手が 2 つのまま残り、食い違いを落とすだけになる。チェックを付ける変更が作業の PR と別に要る
- **文書を Issue の下書きにして、Issue を生成する**: 生成の後に Issue を直すと文書とずれる。生成の道具を作って保つ費用に見合わない
- **文書だけで進み具合を持つ (いまのまま)**: 実物とずれ、ずれを機械で見分けられない

## Consequences

- 良い方向: 進み具合が PR の merge から動き、文書の更新が中身の変更だけになる。並行作業でチェックの更新が衝突しない
- 代償: GitHub (Issue と Projects) が無い環境では進み具合を持てない。`gh` の認証と Projects の権限 (`project` の scope) が要る
- 既存の tasks の文書のチェック (`[x]`) は、移行するまで状態とは読まない。Issue への移行は利用 repo が PBI 単位で行う

## Confirmation

| 手段 | 対象 | 落ちる条件 |
|---|---|---|
| `TaxonomyGuideSync.test.ts` | 要件 02 §7・文書体系の手引き・`Role.ts` | §7 の表と手引きの転記が 1 行でも食い違う |
| PR レビュー (人) | tasks の文書 | 先頭に Issue の URL が無い・進み具合を書いている |

## 再検討トリガ

- GitHub を使えない利用 repo が出たら、その repo の進み具合の置き場所を決め直す
- Projects の状態と Issue の open / closed が食い違う例が続いたら、状態の書き手を Actions に寄せる設計をする

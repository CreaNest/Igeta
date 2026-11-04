---
id: adr-0019-task-progress-in-github-issues
title: ADR-0019 task の進み具合の正本は GitHub Issue と Projects に置く — tasks の文書は作業の中身だけを書いて Issue を指す
type: adr
kind: adr
arc42: 9
status: accepted
canonical: true
owners: [eng]
created: 2026-11-01
proposed: 2026-11-01
depends_on: [adr-0009-kind-placement, adr-0008-human-approval-scope]
relates_to: [adr-0013-decision-status-folders, adr-0005-enforcement-rollout-and-canonical-sync]
---

# ADR-0019: task の進み具合の正本は GitHub Issue と Projects に置く — tasks の文書は作業の中身だけを書いて Issue を指す

> **TL;DR**: 1 PBI (Feature 1 つ分の作業単位) を GitHub Issue 1 件にし、状態 (未着手・作業中・完了など) は GitHub Projects が持つ。
> tasks の文書 (`kind: tasks`) は作業の中身 (RED / GREEN の手順・触るファイル) だけを書き、先頭に Issue の URL を書く。
> - タスク行にチェックボックスを置かない (`- T001 …`)。「状況:」の文も書かない。どちらも docs-check が指摘する (この版は警告、Igeta 1.0.0 から違反)
> - Issue は計画の承認 (PR の merge) の後に作る。承認前は `**Issue**: 未起票`
> - Issue は kind ではなく docs/ の外に置く物。kind の数 (47) と置き場所の表の kind は変えない

## 関連

- **上流 (depends_on)**: ADR-0009 (kind の置き場所の表は要件 02 §7 に置く) / ADR-0008 (`person/` は人の承認が要る)
- **下流**: 要件定義書 02 §7 の tasks の行と「決まり」の表 / 文書体系の手引き §2 / tasks の雛形 / 計画を作るスキル / docs-check

## Status

2026-11-01 提案。CEO が「進み具合の正本を GitHub Issue と Projects に置き、文書からチェックボックスと『状況:』の文を消す」案を選んだのを受けて起案。CEO の判断待ち。

決定 1 (題は PBI の ID と名前、本文はリンク・依存・DoD) は ADR-0027 で改めた。決定 5 (47 を変えない・kind を足さない) は ADR-0021 で改めた。

## Context

tasks の文書は、行頭のチェックボックスと「状況:」の文で進み具合を持っていた。進み具合は人が承認する決まりではなく、作業のたびに変わる状態で、
文書に書くと実物 (merge した PR・閉じた Issue) とずれる。チェックの更新は作業の PR とは別の変更になり、付け忘れと付けすぎを検査で見分けられない。
PBI は 1 件ずつ PR で閉じるので、状態の真実は GitHub 側に既にある。

## Decision Drivers

- 状態の真実を 1 か所に置く。書き手が 2 つあると食い違う
- 状態は作業の結果 (PR の merge・Issue の close) から動き、人が手で写さない
- 文書は承認の対象 (何を作るか・どう作るか) に絞る。進み具合が文書に戻る穴を、人の規律ではなく検査で塞ぐ
- 新しい kind を足さない (要件定義書 02 の制約)

## Decision

**採用: 1 PBI = 1 GitHub Issue。状態は GitHub Projects の項目が持つ。tasks の文書は作業の中身だけを書き、先頭に Issue の URL を書く**。

| 判断軸 | 採用案 | 理由 |
|---|---|---|
| 1 単位 | PBI 1 つに Issue 1 件。Issue の題は PBI の ID と名前、本文は tasks の文書へのリンク・依存・完了の定義 (DoD)。タスクは写さない | PBI は単独で PR を出せる単位で、Issue と PR が 1 対 1 で結べる |
| 2 状態 | 状態は Projects の項目 (Status のフィールド) が持つ。PR の本文に `Closes #<番号>` を書き、merge で Issue を閉じる。Projects を持たない repo は、Issue の open / closed だけを状態にしてよい (作業中を区別しない)。Projects を作るかは人が決める | 状態が作業の結果から動く。Projects が無いことを理由に文書へ状態を戻さない |
| 3 文書 | 先頭に `**Issue**:` の行を書く。値は Issue の URL (`<url>`・裸の url・`[ラベル](url)`。後ろに空白で区切ったラベルを付けてよい) か `未起票`。PBI が複数なら PBI ごとに 1 行。本文は RED / GREEN / REFACTOR の手順と触るファイルだけ | 文書は中身、Issue は状態。両方に同じことを書かない |
| 4 行形式 | タスク行は `- T001 [P] [FN-001] 説明 (path)` で、チェックボックスを置かない。PBI の中の確認項目 (`- [x] 対象: …` など) にもチェックを置かず、確認した事実は Issue に書く。`analyze`・`review-sheet --diff` はこの形を読む | 印を残すと付け外しが人の規律に頼り、進み具合が文書に戻る |
| 5 置き場所 | Issue は docs/ の外 (GitHub 側) に置く物で、kind ではない。要件 02 §7 の表の kind・47 の数・置ける場所は変えない | 新しい kind を足さない |
| 6 書き手 | Issue の起票・Projects への追加・状態の更新は AI が行ってよい。人の承認は PR の merge と `person/` の文書で取る | 状態は承認の対象ではない |
| 7 起票の時 | Issue は計画が承認されて (計画の PR が merge されて) から作る。承認前と merge 直後は `未起票` が正しい。Issue を作った担当が、`未起票` を URL に置き換えた変更を 1 本の PR として、計画の PR の merge の直後に出す。各 PBI の実装の PR には任せない | 却下された計画の Issue が残らない。実装の PR に任せると、並行と後回しで `未起票` が残り続ける |
| 8 検査 | docs-check が、新しい構成の `ai/specs/tasks/` の下の tasks の文書で次を指摘する: チェックボックスの行 (空も含む)・「状況」の行 (表のセル・見出しも)・`**Issue**:` の行が無い・値が URL でも `未起票` でもない。指摘は Igeta 1.0.0 より前は警告、以降は違反。`未起票` が承認の後まで残ることは機械で見ない | docs-check は branch を区別せず同じ入力に同じ出力を返すので、承認の前後を見分けられない。残りは PR レビューで見る |

## 確定させる人の分け方との関係

置き場所の分け方 (人が合意する設計は `person/`、それを開発のために分解したものは `ai/`。承認の既定は置き場所が決める) は変えない。Issue は「AI が起票と更新をしてよい状態」で、
`ai/` の文書と同じく人の承認を要しない。人が承認するのは、何を作るか (`person/` の要件・設計) と、変更そのもの (PR の merge) で、Issue の状態はその結果を写すだけ。

## ADR-0013 との関係

ADR-0013 は、決定 (ADR・決定台帳) の入口に GitHub Issue を使う案を後にした。本 ADR は決定ではなく task の進み具合だけを Issue に置くので、
ADR-0013 の決定 (決定の状態は承認の記録だけが変え、正本は docs/ の中) とは衝突しない。決定台帳の入口を Issue にするかは、ADR-0013 の再検討トリガのまま残す。

## 移行

| 項目 | 内容 |
|---|---|
| 読み方 | `analyze`・`review-sheet --diff` は、新しい `- T001` と旧い `- [ ] T001`・`- [x] T001` の両方をタスク行として読む |
| この決定を含む版 | 決定 8 の指摘は全部警告。版を上げても CI は赤くならない |
| Igeta 1.0.0 | 決定 8 の指摘を全部違反にし、解析器は旧い形を読まない (ADR-0005 の版の切替と同じ扱い) |
| 利用 repo の手順 | (1) 完了した PBI は Issue を作って閉じるか `未起票` にする (2) 行頭のチェックボックス (`[x]`・`[ ]`) を消して `- T001` の形にする (3) 「状況:」の行を消し、事実を Issue に移す (4) `**Issue**:` の行を足す (5) docs-check の警告を 0 件にする。(2) の置き換えの書き方は README の注記に載せる |
| docs-migrate | 段を足さない。完了した PBI の Issue を作るか `未起票` にするかは repo ごとの判断で、機械で決められない。置き換えは (2) の 1 回で済む |
| Igeta 自身 | tasks の文書 2 本は、この決定と同じ変更でチェックボックスを外し `**Issue**: 未起票` にした。最後の進み具合を読める commit は main の 974cf10 の 2 本 (未済は T015・T301・T900・T901・T902 と T008・T009)。Issue を起こすかは別に決める |

## 却下した選択肢

- **文書を正本にして、CI で Issue と照合する**: 書き手が 2 つのまま残り、食い違いを落とすだけになる。チェックを付ける変更が作業の PR と別に要る
- **文書を Issue の下書きにして、Issue を生成する**: 生成の後に Issue を直すと文書とずれる。生成の道具を作って保つ費用に見合わない
- **`- [ ]` を行形式の印として残す**: 解析器を変えずに済むが、付け外しを人の規律に頼ることになり、文書に進み具合が戻る穴が残る
- **文書だけで進み具合を持つ (いまのまま)**: 実物とずれ、ずれを機械で見分けられない

## Consequences

- 良い方向: 進み具合が PR の merge から動き、文書の更新が中身の変更だけになる。並行作業でチェックの更新が衝突しない
- 代償: `gh` の認証と Projects の権限 (`project` の scope) が要る。Projects が無い repo は「作業中」を持てない。破壊的変更として、新しい構成の repo は、版を上げると tasks の文書ごとに警告が出る (`**Issue**:` の欠けなど)。直さないまま 1.0.0 に上げると違反で CI が赤くなる。README に注記と書き換え方を置く

## Confirmation

| 手段 | 対象 | 落ちる条件 |
|---|---|---|
| `docs-check` (`TaskProgressCheck`)。テスト仕様 15 (TP1〜TP7・TL1〜TL2) | `ai/specs/tasks/` の下の tasks の文書 | 1.0.0 から: 決定 8 の指摘が 1 件でもある (それまでは警告) |
| `TaxonomyGuideSync.test.ts` | 要件 02 §7・文書体系の手引き・`Role.ts` | §7 の表と手引きの転記が 1 行でも食い違う |
| PR レビュー (人) | 承認の後の tasks の文書 | `未起票` が URL に置き換わっていない。「状況」の語を使わない進み具合の表 (`\| T001 \| 済 \|`) は機械で見分けられない (限界) |

## 再検討トリガ

- GitHub を使えない利用 repo が出たら、その repo の進み具合の置き場所を決め直す
- Projects の状態と Issue の open / closed が食い違う例が続いたら、状態の書き手を Actions に寄せる設計をする

## 承認の履歴

| 日付 | 事象 | 前→後 | 決めた人 | 根拠 | 根拠 commit | 本文指紋 | メモ |
|---|---|---|---|---|---|---|---|
| 2026-11-01 | 承認 | proposed→accepted | CEO | <https://github.com/CreaNest/Igeta/pull/41> | 53ca4a138db7e350984563b487db9bb2e24f5e82 | sha256:fa5e7548f09a252109600f0567224afec5e9e9687310dc152f7a00961898519b | — |

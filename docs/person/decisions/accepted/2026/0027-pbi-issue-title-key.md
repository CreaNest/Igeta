---
id: adr-0027-pbi-issue-title-key
title: ADR-0027 PBI の Issue は題の鍵が `PRD01-E01-F01/PBI-01`、本文はリンクだけ — ADR-0019 決定 1 を改める
type: adr
kind: adr
arc42: 9
status: accepted
canonical: true
owners: [eng, product]
created: 2026-11-01
proposed: 2026-11-01
depends_on: [adr-0019-task-progress-in-github-issues, adr-0023-numbering-and-value-owners]
relates_to: []
---

# ADR-0027: PBI の Issue は題の鍵が `PRD01-E01-F01/PBI-01`、本文はリンクだけ — ADR-0019 決定 1 を改める

> **TL;DR**: PBI の Issue の題は PRD01-E01-F01/PBI-01 で始め、二重起票の判定は題の最初の空白までの鍵だけで比べる。本文は tasks 文書へのリンクだけ。
> - ADR-0019 決定 1 を改める (decision-amend で記録する)

## 関連

- **上流 (depends_on)**: ADR-0019 (task の進み具合は GitHub Issue) / ADR-0023 (番号)
- **下流**: tasks の雛形の注 / plan-by-feature の起票の手順 / 未起票と突き合わせの検査

## Status

2026-11-01 提案。CEO の発言 (文書を人が決める 3 層と AI が書く 5 層に分け、人は図で決め、機械が残りを作る) を受け、細目は開発部門が決めた。CEO の判断待ち。

## Decision

| 決めた | 1 PBI = 1 Issue。計画 (plan と tasks) の PR の merge 後に起票する。題は `PRD01-E01-F01/PBI-01` で始め、後ろに空白で名前を付けてよい。二重起票の判定と突き合わせは、題の最初の空白までの鍵だけを比べる。本文は tasks 文書へのリンクだけ。tasks 文書の先頭に PBI ごと `**Issue**:` 1 行、状態は Projects だけ (ADR-0019 決定 2〜4・6・7 はそのまま。決定 5 は ADR-0021、決定 8 の置き場 `ai/specs/tasks/` は後の ADR で改める)。ADR-0019 決定 1 の「題は PBI の ID と名前、本文はリンク・依存・DoD」を改める。改めた事実は ADR-0019 の Status に 1 行足し、`decision-amend` で改訂の行を残す |
|---|---|
| なぜ | 依存と DoD を Issue と文書の 2 か所に持つとずれる (ADR-0010)。Feature の番号が Epic と PRD を含むので鍵は 1 つで足りる。0019 から改めた先へ辿れる必要がある |
| 捨てた | 題を `<Epic ID>/<Feature ID>/PBI-nn` にする (同じ番号を 2 度書く) / 題の全体で比べる (名前の直しで重複を見逃す) / ADR-0019 を書き換えずに新 ADR の節だけで覆す (0019 から辿れない) / supersede (残す決定まで失効する) |
| 効く所 | ADR-0019 (amend)、tasks の雛形の注、plan-by-feature の起票の手順、後の版の `未起票` と突き合わせの検査 |
| 見直し | GitHub を使えない利用 repo が出たとき / 鍵の部分を人が書き換えて突き合わせが外れる例が出たとき |

## 承認の履歴

| 日付 | 事象 | 前→後 | 決めた人 | 根拠 | 根拠 commit | 本文指紋 | メモ |
|---|---|---|---|---|---|---|---|
| 2026-11-01 | 承認 | proposed→accepted | CEO | <https://github.com/CreaNest/Igeta/pull/47> | 1e47ae5e122955aa5e2a0de9fb914146fbbca857 | sha256:c472bde45541362946eba3574129d8221309761419c74abb22eb1c7621e73e60 | — |

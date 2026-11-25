---
id: adr-0023-numbering-and-value-owners
title: ADR-0023 番号は `PRD01-E02-F03/PBI-04`、番号と名前はファイル名、所属はパス、順は図が持つ
type: adr
kind: adr
arc42: 9
status: accepted
canonical: true
owners: [eng, product]
created: 2026-11-01
proposed: 2026-11-01
depends_on: [adr-0021-document-layers-person-ai, adr-0010-value-ownership]
relates_to: []
---

# ADR-0023: 番号は `PRD01-E02-F03/PBI-04`、番号と名前はファイル名、所属はパス、順は図が持つ

> **TL;DR**: 番号は PRD01-E02-F03/PBI-04 の形。番号と名前はファイル名、所属はパス、作る順は Epic の図が持つ。
> - 各段 2 桁で、付け直さず再利用しない。採番は親
> - PRD の Epic 一覧と Epic の Feature 一覧は手で書かず、生成索引が出す

## 関連

- **上流 (depends_on)**: ADR-0021 (文書の層と木) / ADR-0010 (値の持ち主は 1 つ)
- **下流**: 雛形の名前と節 / 生成索引 / 番号と図の照合の検査

## Status

2026-11-01 提案。CEO の発言 (文書を人が決める 3 層と AI が書く 5 層に分け、人は図で決め、機械が残りを作る) を受け、細目は開発部門が決めた。CEO の判断待ち。

## Decision

| 決めた | 各段 2 桁で、付け直さず再利用しない。採番は親 (PRD は PRD00-overview、Epic は PRD、Feature は Epic、PBI は plan)。値の持ち主は 1 つ: 番号と名前はファイル名・フォルダ名、所属 (どの PRD・Epic か) はパス、作る順は Epic の図。PRD の Epic 一覧と Epic の Feature 一覧は手で書かず、各フォルダの生成索引 (README の dir-index) が出す。frontmatter の id は機械がファイル名から作る。図のノードのラベルはファイル名の名前の写しで、食い違いは検査が落とす。`cross/` は作らない |
|---|---|
| なぜ | 番号だけで親を辿れ、フォルダ・tasks 文書・Issue の題の鍵が 1 つになる。一覧を本文に手で書くと、ファイル名と食い違う 2 つ目の持ち主になる (ADR-0010) |
| 捨てた | 3 桁の連番 (人の型の検査が読む決まりの行の ID と同じ形) / 段ごとの独立番号 (親が名前に出ない) / Epic 文書に Feature の一覧の表を手で持つ / `cross/` フォルダ (Epic の置き場が 2 つ) |
| 効く所 | 雛形の名前と節・生成索引・後の版の検査 (ファイル名と id・親の番号の接頭辞・図のノードとフォルダの Feature の一致・図のラベルとファイル名の名前の一致) |
| 見直し | 1 つの親の子が 99 を超えたとき |

## 承認の履歴

| 日付 | 事象 | 前→後 | 決めた人 | 根拠 | 根拠 commit | 本文指紋 | メモ |
|---|---|---|---|---|---|---|---|
| 2026-11-01 | 承認 | proposed→accepted | CEO | <https://github.com/CreaNest/Igeta/pull/47> | 1e47ae5e122955aa5e2a0de9fb914146fbbca857 | sha256:f1aa526ab61ea5625c50a8c9c09a9adb50ef66d6b6ebc00007619f71db852032 | — |

---
id: <kebab-slug>
title: ADR-NNNN <決定の要約>
type: adr
kind: adr
arc42: 9
status: proposed
canonical: true
owners: [eng]
created: YYYY-MM-DD
awaiting: <承認する人の名前 (.igeta.json の decisions.approvers の name)>
depends_on: []
relates_to: []
---

# ADR-NNNN: <決定の要約>

> **TL;DR**: <決定を 1 文で>
> - <最重要の制約または帰結>
> - <これが置き換える・却下するもの>

## 関連

- **上流 (depends_on)**: <この決定の前提になる ADR・設計書>
- **下流**: (生成索引が出す)

## Status

<日付> 提案。状態 (承認・却下・置換) は、この文書に手で書かない。`igeta decision-accept` などが、下の承認の履歴に書く。

## Decision

| 決めた | <決めたことを 1 行で。収まらなければ決定を割る> |
|---|---|
| なぜ | <決めた理由> |
| 捨てた | <捨てた案と、捨てた理由 (採用案より長くしない)> |
| 効く所 | <この決定が効く文書・コード・検査> |
| 見直し | <見直す条件を、観測できる形で> |

## 承認の履歴

> `igeta decision-accept|reject|supersede|amend` だけが行を足す。手で書かない (docs-check が落とす)。

| 日付 | 事象 | 前→後 | 決めた人 | 根拠 | 根拠 commit | 本文指紋 | メモ |
|---|---|---|---|---|---|---|---|

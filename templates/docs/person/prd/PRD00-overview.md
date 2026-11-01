---
id: <kebab-slug>
title: PRD00 — 製品全体
type: product
kind: prd-overview
arc42: 1
status: draft
canonical: true
owners: [product, eng]
created: YYYY-MM-DD
line_limit: 100
depends_on: []
relates_to: [glossary, context-relations]
---

# PRD00 — 製品全体

> **TL;DR**: <この製品が誰のどの困りごとを解くかを 1 文で>
> - PRD の一覧は書かない (各フォルダの生成索引が出す)。横断の Epic はこの PRD に提げる

## 1. 全体の依存図

矢印は先に作る → 後に作る。この図は各 Epic の「作る順」の図から機械が作るので、手で直さない。

```mermaid
flowchart TB
  PRD02["PRD02 利用者"] --> PRD01["PRD01 本棚"]
  PRD01 --> PRD03["PRD03 通知"]
```

## 2. 用語集とまとまりの地図への入口

| 知りたいこと | 文書 |
|---|---|
| 名前になる語と英語識別子 | [用語集](../design/shared/10-glossary.md) |
| まとまりの間の矢印と、既定から外れる所 | [まとまりの地図](../design/shared/11-context-relations.md) |

## 決めてほしいこと (任意)

| 問い | 対象 ID | 選択肢 | 決まらないと止まること |
|---|---|---|---|
| <決めてほしいことを 1 文で> | | <A / B> | <止まる設計・作業> |

## 関連

| 区分 | 文書 | 対応 ID |
|---|---|---|
| 上流 (depends_on) | なし (製品の最上流) | — |
| 下流 | (生成索引が出す) | — |

---
id: <kebab-slug>
title: まとまりの地図
type: map
kind: context-relations
status: draft
canonical: true
owners: [product, eng]
created: YYYY-MM-DD
line_limit: 100
depends_on: [prd-overview]
relates_to: []
---

# まとまりの地図

> **TL;DR**: <この製品のまとまりが、どの向きに頼り合うかを 1 文で>
> - 矢印は下流 → 上流。跨ぎの既定から外れる矢印だけを点線にし、下の表に書く

## 1. まとまりの地図

ノード ID はまとまりの名前 (PRD の slug)。点線は既定から外れる矢印で、下の表に 1 行ずつ持つ。

```mermaid
flowchart TB
  bookshelf["本棚"] --> account["利用者"]
  notice["通知"] --> bookshelf
  notice -.->|"既定から外れる: 表の 1 行目"| account
```

## 2. 既定から外れる矢印

| 矢印 (下流 → 上流) | 外す既定 | 代わりの決め | 理由 |
|---|---|---|---|
| | | | |

## 関連

| 区分 | 文書 | 対応 ID |
|---|---|---|
| 上流 (depends_on) | [PRD00 製品全体](../../prd/PRD00-overview.md) | — |
| 下流 | (生成索引が出す) | — |

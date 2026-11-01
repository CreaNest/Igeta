---
id: <kebab-slug>
title: <PRD の名前> — PRD
type: product
kind: prd
arc42: 1
status: draft
canonical: true
owners: [product, eng]
created: YYYY-MM-DD
context: <context>
line_limit: 100
depends_on: [prd-overview]
relates_to: []
---

# <PRD の名前> — PRD

> **TL;DR**: <誰のどの困りごとを解くかを 1 文で>
> - Epic の一覧は書かない (生成索引が出す)。用語の定義は用語集が持つ

## 1. 範囲の図

```mermaid
flowchart TB
  user["利用者"] --> inScope
  subgraph inScope["範囲内の困りごと"]
    need1["困りごと 1"]
    need2["困りごと 2"]
  end
  subgraph outScope["範囲外"]
    out1["範囲外にしたこと"]
  end
```

## 2. 誰のどの困りごと

| 誰が | 困っていること | 解けたと分かること |
|---|---|---|
| | | |

## 3. 新しい語の候補

用語集に無い、名前になる語 (コードの型・表・列になる語、画面に出る語、相手と意味がぶれる語) だけを書く。用語集にある語はここに書かずに使い、合意したら用語集へ移してこの行を消す。

| 新しい語 | 英語識別子の案 | 何を指すか (1 文) | 用語集の近い語 |
|---|---|---|---|
| | | | |

## 決めてほしいこと (任意)

| 問い | 対象 ID | 選択肢 | 決まらないと止まること |
|---|---|---|---|
| <決めてほしいことを 1 文で> | | <A / B> | <止まる設計・作業> |

## 関連

| 区分 | 文書 | 対応 ID |
|---|---|---|
| 上流 (depends_on) | [PRD00 製品全体](./PRD00-overview.md) | — |
| 下流 | (生成索引が出す) | — |

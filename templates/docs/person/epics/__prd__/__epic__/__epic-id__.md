---
id: <prdnn-enn>
title: <Epic の名前> — Epic
type: product
kind: epic
arc42: 1
status: draft
canonical: true
owners: [product, eng]
created: YYYY-MM-DD
context: <context>
line_limit: 100
depends_on: [prd]
relates_to: []
---

# <Epic の名前> — Epic

> **TL;DR**: <この Epic を受け入れると何ができるようになるかを 1 文で>
> - Feature の順は下の図だけが決める。Feature の一覧は書かない (生成索引が出す)

## 1. 作る順

矢印は先に作る → 後に作る。ノード ID は Feature の番号の `-` を `_` にしたもの、ラベルはファイル名の名前の写し。他の PRD の Feature は二重枠で描く。

```mermaid
flowchart TB
  PRD01_E01_F01["本を登録する"] --> PRD01_E01_F02["本を一覧で見る"]
  PRD01_E01_F01 --> PRD01_E01_F03["本にメモを書く"]
  PRD02_E01_F01[["利用者を登録する"]] --> PRD01_E01_F01
```

## 2. 受け入れ

全 PBI の Issue が閉じたら、担当が行を足す PR を出す。人が動くものを触って merge したら受け入れ済み。

| Feature の番号 | 触る版 (commit か tag) | 日付 |
|---|---|---|
| | | |

## 3. 補足資料 (任意)

Epic の本文に収まらない図表・計算式・判定表だけを置く。無ければ節ごと省く。

## 決めてほしいこと (任意)

| 問い | 対象 ID | 選択肢 | 決まらないと止まること |
|---|---|---|---|
| <決めてほしいことを 1 文で> | | <A / B> | <止まる設計・作業> |

## 関連

| 区分 | 文書 | 対応 ID |
|---|---|---|
| 上流 (depends_on) | [PRD](../../../prd/) | — |
| 下流 | (生成索引が出す) | — |

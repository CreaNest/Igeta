---
id: <kebab-slug>
title: 用語集
type: architecture
kind: glossary
arc42: 12
status: draft
canonical: true
owners: [eng, product]
created: YYYY-MM-DD
depends_on: []
relates_to: []
---

# 用語集

> **TL;DR**: <この用語集が守る範囲を 1 文で>
> - 名前になる語だけを載せる (コードの型・表・列になる語、画面に出る語、相手と意味がぶれる語)。普通の語は載せない
> - PRD・設計書・コードは本書の語と英語識別子だけを使う。まとまりの列は ai/specs と apps の modules の folder と同じ slug で書く

## 1. 語の関係の図

```mermaid
flowchart LR
  room["会議室"] -->|"1 つの会議室は複数の枠を持つ"| slot["枠"]
  slot -->|"1 つの枠は 1 つの予約になる"| reservation["予約"]
  user["利用者"] -->|"1 人の利用者は複数の予約をする"| reservation
  reservation -->|"1 つの予約は 1 つの通知を出す"| notice["通知"]
  room -->|"会議室は施設の中にある"| site["施設"]
```

## 2. 用語

| 用語 | 英語識別子 | まとまり | 定義 | 混同しやすい語 |
|---|---|---|---|---|

## 3. 会話で混同しやすい語の使い分け (任意)

| 場面 | 使う語 | 使わない語 |
|---|---|---|

## 決めてほしいこと (任意)

| 問い | 対象 ID | 選択肢 | 決まらないと止まること |
|---|---|---|---|
| <決めてほしいことを 1 文で> | | <A / B> | <止まる設計・作業> |

## 関連

| 区分 | 文書 | 対応 ID |
|---|---|---|
| 上流 (depends_on) | なし (語彙は全文書の前提) | — |
| 下流 | (生成索引が出す) | — |

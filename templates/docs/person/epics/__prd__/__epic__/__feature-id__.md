---
id: <prdnn-enn-fnn>
title: <Feature の名前> — Feature
type: product
kind: feature
arc42: 1
status: draft
canonical: true
owners: [product, eng]
created: YYYY-MM-DD
context: <context>
line_limit: 100
depends_on: [epic]
relates_to: []
---

# <Feature の名前> — Feature

> **TL;DR**: <この Feature で誰の何ができるようになるかを 1 文で>
> - 進み具合 (作った・受け入れた) は本文に書かない。受け入れは Epic の表、作る順は Epic の図が持つ

## 1. 誰のどの困りごと

<誰が・何に困っているかを 1 文で>

## 2. 受入条件

R1. <決まりを 1 文で。まとまりを跨ぐ決め事もここに書く (例: 本が消えてもメモは残る)>

| ID | 決まり | 種別 | 前提 (Given) | 操作 (When) | 結果 (Then) |
|---|---|---|---|---|---|
| S1 | R1 | 正常 | <前提を 1 文で> | <操作を 1 つ> | <結果。And は「。」で区切り、起きてはいけないことは「〜しない」で書く> |

## 3. 確認事項

受入条件の読み方の問いだけを書き、値の未決は PRD の TBD に置いてその ID を指す。

| ID | 問い | 選択肢 | 決まらないと止まること |
|---|---|---|---|
| Q-01 | <AI から人への問いを 1 文で> | <A / B> | <止まる作業> |

## 関連

| 区分 | 文書 | 対応 ID |
|---|---|---|
| 上流 (depends_on) | 同じフォルダの Epic の文書 | — |
| 受ける機能 | 同じまとまりの PRD | <PRD の id>/CAP-nnn |
| 下流 | (生成索引が出す) | — |

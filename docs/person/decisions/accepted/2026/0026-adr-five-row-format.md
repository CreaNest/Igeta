---
id: adr-0026-adr-five-row-format
title: ADR-0026 ADR は 5 行様式にする
type: adr
kind: adr
arc42: 9
status: accepted
canonical: true
owners: [eng, product]
created: 2026-11-01
proposed: 2026-11-01
depends_on: []
relates_to: [adr-0013-decision-status-folders]
---

# ADR-0026: ADR は 5 行様式にする

> **TL;DR**: これから足す ADR の Decision は「決めた / なぜ / 捨てた / 効く所 / 見直し」の 5 行の表だけにする。
> - 雛形の H2 は 関連・Status・Decision・承認の履歴 の 4 つ (旧い ADR が持つ節の部分集合)
> - 既存の ADR は書き直さない

## 関連

- **上流 (depends_on)**: なし (ADR の書き方そのもの)
- **下流**: ADR の雛形 / 本 ADR 以降の ADR / 文書体系の手引き

## Status

2026-11-01 提案。CEO の発言 (文書を人が決める 3 層と AI が書く 5 層に分け、人は図で決め、機械が残りを作る) を受け、細目は開発部門が決めた。CEO の判断待ち。

## Decision

| 決めた | これから足す ADR の Decision は「決めた / なぜ / 捨てた / 効く所 / 見直し」の 5 行の表だけ。収まらなければ決定を割る。雛形の H2 は 関連・Status・Decision・承認の履歴 の 4 つ (旧い ADR が持つ節の部分集合で、必須の節の検査で既存 ADR は落ちない) |
|---|---|
| なぜ | 背景・判断軸・帰結・確認が別の節に散ると、1 つの決定を読むのに全文が要る |
| 捨てた | 9 節の雛形を残す / 既存の ADR も 5 行に直す (承認後の本文の変更になる) |
| 効く所 | `templates/docs/person/decisions/proposed/NNNN-__slug__.md`、本 ADR 以降の Igeta の ADR、手引き |
| 見直し | 割った ADR 同士の参照で読めなくなる例が 2 件出たとき |

## 承認の履歴

| 日付 | 事象 | 前→後 | 決めた人 | 根拠 | 根拠 commit | 本文指紋 | メモ |
|---|---|---|---|---|---|---|---|
| 2026-11-01 | 承認 | proposed→accepted | CEO | <https://github.com/CreaNest/Igeta/pull/47> | 1e47ae5e122955aa5e2a0de9fb914146fbbca857 | sha256:0ba08b7267c46d6b784cf769279989833b44025a0fb05d51532b7b5547feb60b | — |

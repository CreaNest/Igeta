---
id: adr-0025-cross-context-defaults
title: ADR-0025 まとまりを跨ぐときの既定値
type: adr
kind: adr
arc42: 9
status: accepted
canonical: true
owners: [eng, product]
created: 2026-11-01
proposed: 2026-11-01
depends_on: [adr-0022-context-is-prd-slug]
relates_to: []
---

# ADR-0025: まとまりを跨ぐときの既定値

> **TL;DR**: まとまりを跨ぐときの既定値を 9 点に決め、まとまりの地図には既定から外れる矢印だけを表に書く。
> - 跨ぎの決め事は Feature の受入条件に人の言葉で出す

## 関連

- **上流 (depends_on)**: ADR-0022 (まとまりは PRD と 1 対 1)
- **下流**: まとまりの地図の雛形 / まとまりの約束 / Feature の受入条件 / 逆向きの検査

## Status

2026-11-01 提案。CEO の発言 (文書を人が決める 3 層と AI が書く 5 層に分け、人は図で決め、機械が残りを作る) を受け、細目は開発部門が決めた。CEO の判断待ち。

## Decision

| 決めた | 下流→上流の一方向で循環禁止 / 上流の公開する言語を下流の変換層 (adapter) で受ける / ID は上流が採番し下流は参照だけ / 複製は表示名だけ / 問い合わせは同期、通知はイベント / 上流の削除は tombstone で下流は残す / 失敗は明示のエラー / 窓口は semver で、互換を壊すときは下流の合意 / 共有するのは ID の型・金額・日付だけ。地図の矢印は既定から外れる所だけを表に書き、跨ぎの決め事は Feature の受入条件に人の言葉で出す |
|---|---|
| なぜ | 跨ぐたびに同じ 9 点を決め直すと地図が表で埋まり、外れた所が見えなくなる |
| 捨てた | 矢印ごとに約束の表を持つ / 共有カーネルを既定にする (まとまりの結合が増える) |
| 効く所 | context-relations の雛形、ai のまとまりの約束 (contract)、Feature の受入条件、後の版の逆向きの検査 |
| 見直し | 1 枚の地図で既定から外れる矢印が半分を超えたとき |

## 承認の履歴

| 日付 | 事象 | 前→後 | 決めた人 | 根拠 | 根拠 commit | 本文指紋 | メモ |
|---|---|---|---|---|---|---|---|
| 2026-11-01 | 承認 | proposed→accepted | CEO | <https://github.com/CreaNest/Igeta/pull/47> | 1e47ae5e122955aa5e2a0de9fb914146fbbca857 | sha256:6b1112c505495419e1ab6e7084aac94fd21636dba79536d2f939c7aac06b51bf | — |

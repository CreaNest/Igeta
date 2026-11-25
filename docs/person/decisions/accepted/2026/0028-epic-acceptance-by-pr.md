---
id: adr-0028-epic-acceptance-by-pr
title: ADR-0028 人の受け入れは Epic 文書の「受け入れ」節への PR の merge で取る
type: adr
kind: adr
arc42: 9
status: accepted
canonical: true
owners: [eng, product]
created: 2026-11-01
proposed: 2026-11-01
depends_on: [adr-0019-task-progress-in-github-issues]
relates_to: [adr-0023-numbering-and-value-owners]
---

# ADR-0028: 人の受け入れは Epic 文書の「受け入れ」節への PR の merge で取る

> **TL;DR**: 人の受け入れは、Epic 文書の「受け入れ」節に行を足す PR を人が merge して取る。
> - Issue の Status や label で受け入れを表さない

## 関連

- **上流 (depends_on)**: ADR-0019 (承認は PR の merge と person/ の文書で取る)
- **下流**: Epic の雛形の「受け入れ」節 / 計画と実装の skill の最後の手順

## Status

2026-11-01 提案。CEO の発言 (文書を人が決める 3 層と AI が書く 5 層に分け、人は図で決め、機械が残りを作る) を受け、細目は開発部門が決めた。CEO の判断待ち。

## Decision

| 決めた | Epic の全 PBI の Issue が閉じたら、担当 AI が Epic 文書の「受け入れ」節に Feature の番号・触る版 (commit か tag)・日付を足す PR を出し、人が動くものを触って merge したら受け入れ済み。直す所は PR のコメントで返し、Feature 文書の変更として上流へ戻す |
|---|---|
| なぜ | 受け入れは進み具合ではなく人の承認の記録で、承認は PR の merge と `person/` の文書で取る (ADR-0019 決定 6) |
| 捨てた | Issue の Status や label で受け入れを表す (承認した版が文書と結ばれず、状態の持ち主が 2 つになる) / Feature ごとに受け入れる (人の関与が Feature の数だけ増える) |
| 効く所 | Epic の雛形の「受け入れ」節、計画と実装の skill の最後の手順 |
| 見直し | Epic 単位の受け入れで直しが毎回 3 件を超えるとき |

## 承認の履歴

| 日付 | 事象 | 前→後 | 決めた人 | 根拠 | 根拠 commit | 本文指紋 | メモ |
|---|---|---|---|---|---|---|---|
| 2026-11-01 | 承認 | proposed→accepted | CEO | <https://github.com/CreaNest/Igeta/pull/47> | 1e47ae5e122955aa5e2a0de9fb914146fbbca857 | sha256:4ec226a5e4a1fdbcf62fd9047686cf6e96363beb1a8f28c4f432231bf23cd496 | — |

---
id: adr-0024-diagrams-generate-frontmatter
title: ADR-0024 人は図で決め、機械が frontmatter を作る
type: adr
kind: adr
arc42: 9
status: accepted
canonical: true
owners: [eng, product]
created: 2026-11-01
proposed: 2026-11-01
depends_on: [adr-0011-person-diagram-first, adr-0023-numbering-and-value-owners]
relates_to: [adr-0010-value-ownership]
---

# ADR-0024: 人は図で決め、機械が frontmatter を作る

> **TL;DR**: 人は ID を frontmatter に書かず、Epic の「作る順」とまとまりの地図の 2 枚の図で決める。requires と depends_on は機械が作る。
> - 人の雛形の関係・流れ・順序・状態遷移は図にし、値は行に残す
> - ADR-0011 決定 1・2 を改める (decision-amend で記録する)

## 関連

- **上流 (depends_on)**: ADR-0011 (人の文書は図を先に) / ADR-0023 (番号と値の持ち主)
- **下流**: Epic・まとまりの地図・PRD00 の雛形 / 要件 02 §8 / 生成器と検査

## Status

2026-11-01 提案。CEO の発言 (文書を人が決める 3 層と AI が書く 5 層に分け、人は図で決め、機械が残りを作る) を受け、細目は開発部門が決めた。CEO の判断待ち。

## Decision

| 決めた | 依存は作る順 `requires` と文書の由来 `depends_on` の 2 種。人は ID を frontmatter に書かず、図を 2 枚だけ描く: Epic 文書冒頭の「作る順」と context-relations 冒頭の「まとまりの地図」(書き方は文書体系の手引き §7 と雛形の図)。`requires`・Epic と Feature の `depends_on`・PRD00-overview の全体の依存図は機械が作り、手で直さない。`depends_on` は残し、CI が Epic の図の並びと突き合わせる。人の雛形で文章・ID の列・箇条で書いていた関係・流れ・順序・状態遷移は kind の許す図種の図にし、値は行に残す。ADR-0011 決定 1 (図が要る kind 16) と決定 2 (図が要らない kind) を改める (ADR-0011 の Status に「ADR-0024 で改めた」を足して decision-amend で記録する): 図が要る kind に prd-overview・prd・epic・context-relations を足し、business-flow に stateDiagram を許し、図が要らない kind は adr と feature (feature-brief は退役まで据え置き) |
|---|---|
| なぜ | ID の列では順序と循環が読めず、図と frontmatter に同じ値を 2 度書くとずれる (ADR-0010) |
| 捨てた | 人が `requires` を書く / 図を表示だけにして frontmatter を正本にする / 全体の依存図を人が描く (Epic の図と二重) / `depends_on` を Epic・Feature から消す (由来の追跡が切れる) |
| 効く所 | Epic・context-relations・PRD00-overview の雛形、要件 02 §8、ADR-0011 決定 1・2 (amend)、後の版の生成器と検査 |
| 見直し | 書き方の約束を外れて機械が読めない図が 2 件出たとき / 作る順の図が 40 行を超える Epic が出たとき |

## 承認の履歴

| 日付 | 事象 | 前→後 | 決めた人 | 根拠 | 根拠 commit | 本文指紋 | メモ |
|---|---|---|---|---|---|---|---|
| 2026-11-01 | 承認 | proposed→accepted | CEO | <https://github.com/CreaNest/Igeta/pull/47> | 1e47ae5e122955aa5e2a0de9fb914146fbbca857 | sha256:39e0e7c17c41eb9f0f456c924f474d455818bc29fe17d6b3766d9f6457c3e410 | — |

---
id: adr-0021-document-layers-person-ai
title: ADR-0021 文書は人の 3 層と AI の 5 層に置く
type: adr
kind: adr
arc42: 9
status: accepted
canonical: true
owners: [eng, product]
created: 2026-11-01
proposed: 2026-11-01
depends_on: [adr-0009-kind-placement, adr-0019-task-progress-in-github-issues, adr-0020-glossary-identifiers]
relates_to: [adr-0005-enforcement-rollout-and-canonical-sync]
---

# ADR-0021: 文書は人の 3 層と AI の 5 層に置く

> **TL;DR**: 人が決める文書は PRD / Epic / Feature、AI が書く文書は 基本設計 / spec / plan / tasks / test-manual に分け、人の kind に prd-overview・prd・epic・feature・context-relations を足す。
> - feature-brief と旧 context-map は退役。雛形と kind の行は Igeta 1.0.0 まで残す
> - ADR-0009 決定 2 (計 47) と ADR-0019 決定 5 を改める (decision-amend で記録する)

## 関連

- **上流 (depends_on)**: ADR-0009 (kind の置き場所) / ADR-0019 (task の進み具合は GitHub Issue) / ADR-0020 (用語集。判断軸「新しい kind は足さない」を本 ADR が覆す)
- **下流**: 要件 02 §7・§8 / Role.ts / 文書体系の手引き / person の雛形 / ADR-0022〜0028

## Status

2026-11-01 提案。CEO の発言 (文書を人が決める 3 層と AI が書く 5 層に分け、人は図で決め、機械が残りを作る) を受け、細目は開発部門が決めた。CEO の判断待ち。

## Decision

| 決めた | 人が決める文書は PRD / Epic / Feature、AI が書く文書は 基本設計 / spec / plan / tasks / test-manual。木は `person/prd/{PRD00-overview.md, PRDnn-slug.md}`・`person/epics/PRDnn-slug/PRDnn-Enn_名前/{PRDnn-Enn.md, PRDnn-Enn-Fnn_名前.md}`・`person/design/shared/11-context-relations.md`・`ai/specs/PRDnn-slug/…` (ai 側の中は後の ADR で決める)。人の kind に prd-overview・prd・epic・feature・context-relations を足す。feature-brief と旧 context-map (`person/design/<c>/00-map.md`) は退役: 雛形と kind の行は Igeta 1.0.0 まで残し (新しく作らない。後の版の検査から警告)、1.0.0 で消す。map・requirements・function-list は退役させない: map は人の入口 (誰が使うか・主要フロー)、requirements は受託の合意範囲と REQ、function-list は FN の一覧で、TraceCheck と提出物が REQ・FN を引く。PRD は製品の困りごとと Epic の範囲、Epic と Feature は作る単位で、REQ・FN の行を写さず ID で指す。要件 02 の制約「新しい kind を足さない」「ディレクトリ名は ASCII 小文字」とスコープ外「新しい kind」は廃にし、番号付きの名前は `person/prd/`・`person/epics/`・`ai/specs/` に限って許す。ADR-0020 の判断軸「新しい kind は足さない」は本 ADR が覆す (用語集は kind を足さないまま) |
|---|---|
| なぜ | 人の関与を Feature の承認・確認事項への回答・Epic の受け入れの 3 回に絞り、承認した物を 1 文書 1 単位で指すため。Feature を feature-brief に寄せるとまとまりの下に置かれ、Epic との親子と番号が木から読めない。退役の kind を即日消すと、版を上げた利用 repo の旧文書が「未登録の kind」で落ちる (ADR-0005 の段階導入) |
| 捨てた | Feature を `person/design/<c>/features/` に寄せる / 新しい地図を既存の `context-map` の名前で足す (旧い 00-map と衝突) / 旧い地図と新しい地図を併存させ続ける (同じ隣接関係を 2 か所で持つ) / 退役 kind をこの版で消す / requirements・function-list も退かせる (TraceCheck と提出物の ID が切れる) |
| 効く所 | 要件 02 §7・§8 と制約・Role.ts・手引き・雛形・init・docs-check。退役の期限: 1.0.0。arc42 (`ARC42_BY_KIND`): prd-overview・prd・epic・feature = 1、context-relations = null (context-map・context-contract と同じ)。ADR-0009 決定 2 (計 47) と ADR-0019 決定 5 (47 を変えない・kind を足さない) を改め、両 ADR の Status に「ADR-0021 で改めた」を足して decision-amend で記録する |
| 見直し | 1.0.0 の時点で退役 kind の文書が残る利用 repo があるとき / PRD と requirements に同じ文が 2 か所で書かれる例が 2 件出たとき |

## 承認の履歴

| 日付 | 事象 | 前→後 | 決めた人 | 根拠 | 根拠 commit | 本文指紋 | メモ |
|---|---|---|---|---|---|---|---|
| 2026-11-01 | 承認 | proposed→accepted | CEO | <https://github.com/CreaNest/Igeta/pull/47> | 1e47ae5e122955aa5e2a0de9fb914146fbbca857 | sha256:dc9ce0f62d119fc3d576daf17cdabf20defe50803051c810a2c41a63e88bb8eb | — |

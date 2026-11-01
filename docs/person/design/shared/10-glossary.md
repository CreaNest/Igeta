---
id: igeta-glossary
title: 用語集 — Igeta の語と英語識別子
type: architecture
kind: glossary
arc42: 12
status: draft
canonical: true
owners: [eng]
created: 2026-11-01
depends_on: []
relates_to: []
---

# 用語集 — Igeta の語と英語識別子

> **TL;DR**: Igeta の文書・コード・CLI の出力で使う語と、その英語識別子の正本。
> - 名前になる語だけを載せる。文書とコードは本書の語と識別子だけを使う
> - 意味の近い語は「混同しやすい語」の列で区別する

## 1. 語の関係の図

```mermaid
flowchart LR
  role["確定させる人"] -.-|"別の区分"| audience["読み手"]
  kind["kind"] -->|"決める"| placement["置き場所"]
  kind -->|"決める"| formCheck["型の検査"]
  placement -->|"フォルダ名に入る"| context["まとまり"]
  layout["構成"] -->|"決める"| enforcement["強さ"]
  version["版"] -->|"決める"| enforcement
  decisionLedger["決定台帳"] -.-|"別の台帳"| agreementLedger["合意台帳"]
  fingerprint["本文指紋"] -.-|"別の記録"| provenance["由来"]
```

## 2. 用語

| 用語 | 英語識別子 | まとまり | 定義 | 混同しやすい語 |
|---|---|---|---|---|
| 確定させる人 | `Role` | — | 文書を確定させる主体。`person`・`ai`・`client` の 3 つで、docs/ 直下のフォルダ名と同じ | 読み手 |
| 読み手 | `Audience` | — | 索引の入口を分ける区分。顧客・開発者・AI・共通の 4 つ | 確定させる人 |
| kind | `kind` | — | 文書の種類。frontmatter の項目で、置き場所と型の検査を決める (47 種) | `type` (frontmatter の別の項目) |
| 置き場所 | `Placement` | — | kind ごとに置ける docs/ の中のパス。正本は要件定義書 02 §7 | — |
| まとまり | `context` | — | 業務の境界で分けた範囲。`person/design/<まとまり>/` と `ai/specs/<まとまり>/` のフォルダ名 | `shared` (全体共通で、まとまりではない) |
| 地図 | — | — | 全体 (`map`) か、まとまり (`context-map`) の入口の文書 | まとまりの約束 |
| まとまりの約束 | — | — | 他のまとまりに見せてよいものだけを書く 1 枚 (`context-contract`) | 地図 |
| 型の検査 | `FormCheck` | — | 人の文書に掛ける検査の区分。○ (全部)・図 (図だけ)・— (掛けない) | — |
| 図種 | `DiagramKind` | — | 人の文書の冒頭の図の種類 (`flowchart`・`mindmap` など)。kind ごとに許す図種が決まる | — |
| 決まりの行 | — | — | 行頭が自分の ID で、状態 (決定・仮・未決・廃) の列を持つ表の行 | 決定台帳の行 |
| 構成 | `Layout` | — | docs/ の作り。新しい構成 (`person`・`ai`・`client` がある)・旧い構成・v3 の構成 | 版 |
| 版 | `SemVer` | — | Igeta の版。利用 repo は `.igeta-version` で固定する | 構成 |
| 強さ | `Enforcement` | — | 指摘を違反・警告・検査不能のどれで出すか。構成と版だけで決まる | `Severity` (違反と検査不能の 2 つ。警告を含まない) |
| 人の承認が要るパス | `humanPaths` | — | 変えるときに人の承認が要るパスの glob。`.igeta.json` に書く | — |
| 承認の履歴 | `HistorySection` | — | ADR の末尾の表。`decision-*` のコマンドだけが行を足す | 決定台帳 |
| 決めた人 | `DecisionApprover` | — | ADR を承認できる人。`.igeta.json` の `decisions.approvers` に名前と GitHub のアカウントを書く | — |
| 本文指紋 | `fingerprint` | — | ADR の本文の SHA256。承認の後に本文が変わったことを見分ける | 由来 |
| 決定台帳 | `Ledger` | — | 決定 (DEC) と未決 (OPEN) を 1 行ずつ持つ `person/decisions/01-decisions.md` | 合意台帳 |
| 合意台帳 | — | — | 顧客との提出・承認・変更の記録 (`agreements.ledger.jsonl`)。コードに 1 つの型は無い | 決定台帳 |
| 由来 | `ProvenanceSidecar` | — | 提出物の章の塊ごとに、どの文書から来たかを記録する付属ファイル | 本文指紋 |
| 雛形 | — | — | `templates/` の型。文書の雛形 (`templates/docs/`) とコードの雛形の 2 種がある | — |
| 生成索引 | — | — | 生成器が `AUTOGEN` の区間に書く一覧。手で書かない | — |
| 決めてほしいこと | — | — | 人の決めを待つ問いを置く節 | 決定台帳の未決 (OPEN) |

## 関連

| 区分 | 文書 | 対応 ID |
|---|---|---|
| 上流 (depends_on) | なし (語彙は全文書の前提) | — |
| 下流 | (生成索引が出す) | — |

---
id: adr-0016-igeta-docs-no-client-dir
title: ADR-0016 Igeta 自身の docs に client/ を置かない — 顧客と合意する文書を持つ repo だけが作る
type: adr
kind: adr
arc42: 9
status: proposed
canonical: true
owners: [eng]
created: 2026-10-31
proposed: 2026-10-31
awaiting: CEO
depends_on: [adr-0001-document-role-directories, adr-0009-kind-placement]
relates_to: []
---

# ADR-0016: Igeta 自身の docs に client/ を置かない — 顧客と合意する文書を持つ repo だけが作る

> **TL;DR**: 文書モデル v4 の `client/` は、顧客と合意する文書の置き場。Igeta には顧客と合意する文書が無いので、Igeta 自身の docs は `person/` と `ai/` の 2 つにする。
> - `client/` は、顧客と合意する文書を持つ repo だけが作る。雛形 (`templates/docs/client/`) は利用側へ配る
> - docs-check は `client/` の有無を要求しない (要求していないことを実装で確かめる)
> - 代償は無い。Igeta の docs の区分が、実際に使う区分と一致する

## 関連

- **上流 (depends_on)**: ADR-0001 (docs/ の第 1 階層を「誰が確定させるか」で 3 つに分ける) / ADR-0009 (kind の置き場所の表)
- **下流**: 要件定義書 02 の区分の表 (client の行) / docs-check

## Status

2026-10-31 提案。決めた人: 設計者 (eng)。CEO の判断待ち。

## Context

ADR-0001 は docs/ の第 1 階層を `person`・`ai`・`client` の 3 つに分けた。`client/` は「確定させる人」が顧客 (非エンジニア) である文書、つまり顧客と合意する提出物の置き場。
Igeta 自身は顧客に提出する文書を持たない。Igeta の docs は設計と仕様で、読むのは開発者と CEO だけ。現に `docs/client/` は無い。雛形 (`templates/docs/client/`) は利用 repo へ配るので残す。

## Decision Drivers

- 空の区分を置かない。区分が実際の文書と一致していれば、読む人が迷わない
- 利用 repo の構成 (3 区分) を、Igeta 自身の構成と取り違えない
- 検査が要求していないことを、実装で確かめられる

## Decision

**採用: Igeta 自身の docs は `person/` と `ai/` の 2 つ。`client/` は顧客と合意する文書を持つ repo だけが作る。**

- Igeta の `docs/` に `client/` を作らない。雛形 `templates/docs/client/` は、利用 repo へ配る分として残す
- docs-check は `client/` の有無を要求しない。要求していれば直す (実装の確認を Implementation で行う)
- 利用 repo が顧客と合意する文書を持つとき、その repo が `client/` を作る

## 却下した選択肢

- **空の `client/` を置く**: 中身が無いフォルダは、顧客との合意がある文書だと読む人を誤らせる
- **Igeta の docs を 3 区分に揃える**: Igeta に無い区分の説明が残り、構成の規則を誤って写す

## Consequences

- 良い方向: Igeta の docs の区分が、実際の文書と一致する
- 代償: 無し。雛形は `client/` を含んだまま配るので、利用 repo は必要なときに作れる

## Confirmation

| 手段 | 対象 | 落ちる条件 |
|---|---|---|
| `npm run docs:check` | Igeta の `docs/` (`client/` は無い) | `client/` の無さを理由に落ちる |
| `npm run docs:template-check` | `templates/docs/client/` の雛形 | 雛形の節が必須の節を欠く |

## 再検討トリガ

- 顧客と合意する文書を Igeta 自身が持つことになったら、`client/` を置く (この ADR を覆す)

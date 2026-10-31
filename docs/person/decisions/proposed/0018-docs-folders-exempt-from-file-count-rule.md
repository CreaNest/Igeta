---
id: adr-0018-docs-folders-exempt-from-file-count-rule
title: ADR-0018 docs は 7 ファイルの規則と登録制の数え上げの対象外 — FolderSizeCheck の 15 本と文書モデルは残す
type: adr
kind: adr
arc42: 9
status: proposed
canonical: true
owners: [eng]
created: 2026-10-31
proposed: 2026-10-31
awaiting: CEO
depends_on: [adr-0004-folder-internal-structure-and-growth, adr-0014-templates-tree]
relates_to: []
---

# ADR-0018: docs は 7 ファイルの規則と登録制の数え上げの対象外 — FolderSizeCheck の 15 本と文書モデルは残す

> **TL;DR**: 「1 フォルダの本体は 7 ファイルまで・接頭辞を共有する 3 つ以上はフォルダにする」は、コードのモジュールの凝集のための規則。`docs/` と `templates/docs/` は、この規則と `check:templates-layout` の数え上げの対象外。FolderSizeCheck の 15 本の上限と文書モデル (行数上限・TL;DR・docs-check) は引き続き掛かる。
> - 検査 (`check:templates-layout`) は docs を数え上げの対象にしない (対象外であることを実装で確かめる)
> - 代償は無い。検査の範囲が明文化される

## 関連

- **上流 (depends_on)**: ADR-0004 (フォルダの中はまとまりで分け、増えたときの分け方をフォルダごとに 1 つに決める) / ADR-0014 (templates/ の木と登録制の検査)
- **下流**: `check:templates-layout` の対象 / 文書の型と行数の規則

## Status

2026-10-31 提案。決めた人: 設計者 (eng)。CEO の判断待ち。

## Context

フォルダ分けの規則 (本体 7 ファイルまで・接頭辞でフォルダ化) は、コードのモジュールの凝集を保つために置いた。
`docs/` の設計書と仕様は、番号付きの文書が並ぶ設計で、`docs/ai/specs/shared/tests/` は 11 本ある。番号の並びが読む順になるので、フォルダを割ると読みにくくなる。
文書の品質は別の規則で守られている: 型別の行数上限、TL;DR、docs-check。

## Decision Drivers

- 規則は、規則が効く対象 (コード) に限る
- 文書の読みやすさは、番号の並びで保つ
- 検査の範囲を、人が読んで分かるように明文化する

## Decision

**採用: `docs/` と `templates/docs/` は、フォルダ分けの規則 (本体 7 本まで・接頭辞を共有する 3 つ以上はフォルダにする) と `check:templates-layout` の数え上げの対象外とする。FolderSizeCheck の 15 本の上限と、文書モデル (行数上限・TL;DR・docs-check) は引き続き掛かる。**

- 対象外であることは、実装で確かめた (`check:templates-layout` は templates/ の登録だけを数え、`docs` は葉として登録されている)
- 既存の文書の並び (`shared/tests/` の 11 本など) は、この決定で動かさない

## 却下した選択肢

- **docs にも 7 ファイルの規則を掛ける**: 番号付きの設計書の並びを割るため、読む順が壊れる
- **規則を docs 用に緩める**: 規則を 2 つにすると、どちらが正か分からなくなる

## Consequences

- 良い方向: 検査の範囲が、コードの凝集と文書の型で分かれる
- 代償: 無し

## Confirmation

| 手段 | 対象 | 落ちる条件 |
|---|---|---|
| `npm run check:templates-layout` | 登録制の検査 (templates/ だけを数える) | `docs/` が数え上げの対象に入ると落ちる |
| `npm run docs:check` | `docs/` の各フォルダ (FolderSizeCheck) | 1 フォルダの文書が 15 本を超えると落ちる |
| `npm run docs:check` | 行数・TL;DR・文書の型 | 文書モデルの規則で落ちる |

## 再検討トリガ

- 番号付きの文書が、フォルダの中で読む順を保てなくなったら、フォルダ分けを見直す (この ADR を覆す)

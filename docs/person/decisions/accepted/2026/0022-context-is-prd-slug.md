---
id: adr-0022-context-is-prd-slug
title: ADR-0022 まとまりは PRD と 1 対 1 で、名前は PRD の slug
type: adr
kind: adr
arc42: 9
status: accepted
canonical: true
owners: [eng, product]
created: 2026-11-01
proposed: 2026-11-01
depends_on: [adr-0021-document-layers-person-ai]
relates_to: [adr-0020-glossary-identifiers]
---

# ADR-0022: まとまりは PRD と 1 対 1 で、名前は PRD の slug

> **TL;DR**: まとまりの名前は PRD の slug で、PRD とまとまりは 1 対 1。PRD00-overview はまとまり shared に当てる。
> - prd・epics・ai/specs・src の名前を 1 つの slug で照合する
> - PRD00 の ai 側は ai/specs/shared/ に寄せる

## 関連

- **上流 (depends_on)**: ADR-0021 (文書の層と木)
- **下流**: Role.ts の `<p>` / 用語集の「まとまり」列 / まとまりの地図のノード ID / slug 一致の検査

## Status

2026-11-01 提案。CEO の発言 (文書を人が決める 3 層と AI が書く 5 層に分け、人は図で決め、機械が残りを作る) を受け、細目は開発部門が決めた。CEO の判断待ち。

## Decision

| 決めた | まとまり (frontmatter `context`・`<c>`・用語集の「まとまり」列・`src/.../modules/<c>`) の名前は PRD の slug (`PRD01-bookshelf` なら `bookshelf`)。PRD とまとまりは 1 対 1。PRD00-overview はまとまり `shared` に当て (用語集の列では `—`。slug `overview` はまとまりの名前にしない例外で、slug 一致の検査も同じ例外を持つ)、横断の Epic はここに提げる。PRD00 の ai 側は `ai/specs/shared/` に寄せ、`ai/specs/PRD00-overview/` は作らない |
|---|---|
| なぜ | prd・epics・ai/specs・src の名前を 1 つの slug で照合でき、slug 一致の検査が成り立つ。番号はコードに出さないので付け直しが無い |
| 捨てた | PRD とまとまりを別々に持ち対応表を置く (n 対 m の表が 3 つ目の持ち主になる) / フォルダ名 `PRD01-bookshelf` をそのまままとまりの名前にする (コードに番号が出る) / PRD00 に独自のまとまりを作る (shared と二重) |
| 効く所 | Role.ts の `<p>` (当たった名前から `PRDnn-` を外した slug が context。`PRD00-overview` だけは `shared`)、用語集の「まとまり」列 (ADR-0020)、context-relations のノード ID、後の版の slug 一致の検査 |
| 見直し | 1 つの PRD が 2 つ以上のまとまりに跨る例、または 2 つの PRD が 1 つのまとまりを共有する例が出たとき |

## 承認の履歴

| 日付 | 事象 | 前→後 | 決めた人 | 根拠 | 根拠 commit | 本文指紋 | メモ |
|---|---|---|---|---|---|---|---|
| 2026-11-01 | 承認 | proposed→accepted | CEO | <https://github.com/CreaNest/Igeta/pull/47> | 1e47ae5e122955aa5e2a0de9fb914146fbbca857 | sha256:7930c9237f7316568b615829139be73e7aa1aa7feda1100d9f10c1262222f3ce | — |

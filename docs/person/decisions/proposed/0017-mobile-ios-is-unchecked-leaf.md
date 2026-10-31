---
id: adr-0017-mobile-ios-is-unchecked-leaf
title: ADR-0017 templates/mobile/ios は 4 層の鏡の木の検査対象外の葉 — 使う案件が出たときに決め直す
type: adr
kind: adr
arc42: 9
status: proposed
canonical: true
owners: [eng]
created: 2026-10-31
proposed: 2026-10-31
awaiting: CEO
depends_on: [adr-0014-templates-tree]
relates_to: []
---

# ADR-0017: templates/mobile/ios は 4 層の鏡の木の検査対象外の葉 — 使う案件が出たときに決め直す

> **TL;DR**: `templates/mobile/ios` は、4 層の鏡の木 (backend の 3 変種と frontend/admin) の検査の対象に入れない。使う案件が出たときに、4 層へ入れるかを決め直す。
> - 層の検査と置換印の 1 単位の規則は、対象外にする
> - 登録 (ADR-0014) は `mobile/[ios]` を、検査対象外の葉として登録する
> - 代償: ios の雛形は CI で検証されない

## 関連

- **上流 (depends_on)**: ADR-0014 (templates/ の第 1 階層を、写し先の側で分ける)
- **下流**: 登録制の検査 (`TEMPLATES_REGISTRY` の exempt)

## Status

2026-10-31 提案。決めた人: 設計者 (eng)。CEO の判断待ち。

## Context

4 層の鏡の木の検査 (層の向きと置換印の 1 単位の規則) は、雛形が 1 単位のフォルダであることを前提にする。`backend/` の 3 変種と `frontend/admin` はこの前提を満たす。
`mobile/ios` は app 全体の雛形で、1 単位のフォルダではない。検証には Xcode が要り、CI の Linux では動かない。
ADR-0014 の登録制の検査は、`mobile/ios` を検査対象外の葉として登録した (`exempt` の理由「自己検査が無い (xcodegen と Xcode のため macOS が要る)」)。

## Decision Drivers

- 検査の前提 (1 単位のフォルダ) に合わない雛形を、無理に検査へ入れない
- 検査できない理由を、登録の中で明示する
- 使う案件が出るまで、設計を先取りしない

## Decision

**採用: `templates/mobile/ios` は、層の検査と置換印の 1 単位の規則の対象外とする。使う案件が出たときに、4 層へ入れるかを決め直す。**

- 登録 (`TEMPLATES_REGISTRY`) は、`mobile/[ios]` を検査対象外の葉として残す
- 検査対象外の理由は登録の `exempt` に書く (既存の理由を維持する)

## 却下した選択肢

- **ios を 4 層の鏡の木へ入れる**: 1 単位の前提に合わない。Xcode の無い CI では検査できず、緑の見せかけになる
- **ios の雛形を消す**: 使う案件のための雛形を、今の判断で消す理由が無い

## Consequences

- 良い方向: 検査が前提に合う雛形だけを対象にし、対象外の理由が登録に残る
- 代償: ios の雛形は CI で検証されない。使う案件が出たときに、検証の方法を決める必要がある

## Confirmation

| 手段 | 対象 | 落ちる条件 |
|---|---|---|
| `npm run check:templates-layout` | 登録 (`TEMPLATES_REGISTRY`) の変種 | `mobile/ios` を検査対象に入れると落ちる |
| `src/checks/TemplatesRegistry.test.ts` | 登録の置き場の一覧 | 変種の一覧が 4 つ以外になると落ちる |

## 再検討トリガ

- `templates/mobile/ios` を使う案件が出たら、4 層へ入れるか、検証の方法を決め直す (この ADR を覆す)

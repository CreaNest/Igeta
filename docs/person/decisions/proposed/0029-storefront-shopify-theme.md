---
id: adr-0029-storefront-shopify-theme
title: ADR-0029 templates/ の第 1 階層に storefront を足し、Shopify テーマ専用 repo の枠を shopify-theme として置く
type: adr
kind: adr
arc42: 9
status: proposed
canonical: true
owners: [eng]
created: 2026-11-07
proposed: 2026-11-07
awaiting: CEO
depends_on: [adr-0014-templates-tree]
relates_to: [adr-0017-mobile-ios-is-unchecked-leaf]
---

# ADR-0029: templates/ の第 1 階層に storefront を足し、Shopify テーマ専用 repo の枠を shopify-theme として置く

> **TL;DR**: `templates/storefront/shopify-theme/` に、Shopify テーマ専用 repo の根に写す枠 (検査の設定・CLI に触らせない物・PR で回す検査・PR の欄) を置く。テーマ本体は持たない。
> - 写し先がアプリの monorepo ではなくテーマ専用 repo の根なので、`backend/`・`frontend/` の下に置けない
> - 退かせる物は無い。検査は Shopify の `theme check` が持つので、`check-templates` の matrix の外に理由つきで置く

## 関連

- **上流 (depends_on)**: ADR-0014 (第 1 階層は利用 repo の写し先の側で分け、新しい名前は ADR で足す)
- **関連**: ADR-0017 (自己検査の無い葉を、登録の除外に理由つきで置く)
- **下流**: 登録 (`TEMPLATES_REGISTRY`)・`templates/README.md` の表・作法スキル `shopify-store-migration` のテーマの節

## Status

2026-11-07 提案。CEO の発言 (Shopify の場合の構成を雛形に置く) を受け、置き場と中身は開発部門が決めた。CEO の判断待ち。

## Context

- Shopify の GitHub 連携は、既定のテーマのフォルダ構成に合う branch だけを繋げる。合わないフォルダは無視され、`src` と `dist` を持つ branch は繋げない (出典: shopify.dev `themes/tools/github` の Repository structure、`themes/best-practices/version-control`)
- このため、テーマはアプリの monorepo (`apps/<アプリ>/…`) の下ではなく、テーマ専用 repo の根に置く。ADR-0014 の第 1 階層 (`backend/`・`frontend/`・`mobile/`) はどれも monorepo の下を写し先にしている
- テーマ本体は `shopify theme init` で基のテーマから取る。Igeta が本体を持つと、基のテーマの版と食い違う

## Decision

| 決めた | 第 1 階層に `storefront/` を足し、第 2 階層に `shopify-theme/` を登録する。写し先はテーマ専用 repo の根。中身は `.theme-check.yml`・`.shopifyignore`・`.github/` (PR で `theme check` を回す workflow と PR の欄) と README だけで、テーマ本体は持たない。登録では `storefront/shopify-theme` を `check-templates` の matrix の外 (除外) に、理由「検査は Shopify の theme check が持つ」を添えて置く |
|---|---|
| なぜ | 写し先が monorepo の外なので、写し先の側で分ける ADR-0014 の原則では新しい名前になる。`storefront` は「店頭」を指し、Shopify 以外のテーマ (別の EC の枠) が来ても同じ階層に変種として並べられる。`theme check` は店の認証なしで動き、公式の GitHub Action がある |
| 捨てた | `frontend/shopify-theme` (写し先が `apps/<アプリ>/frontend/` でないので、鏡の約束を破る) / テーマ本体を雛形に持つ (基のテーマの版と食い違い、更新を追えない) / 作法スキルの references に枠を書くだけ (写せる実物が無く、毎回手で作る) |
| 効く所 | `src/checks/TemplatesRegistry.ts` の root と exempt、`templates/README.md` の表、スキル `shopify-store-migration` の手順 5 |
| 見直し | 第 1 階層の登録が 8 に届いたとき (ADR-0014) / `storefront/` に 2 つ目の変種が来たとき / Shopify が GitHub 連携の繋げる条件を変えたとき |

退かせる物 (ADR-0014 決定 5 (a)): 無い。`templates/` に Shopify のテーマを扱う雛形は今まで無く、置き換わる物が無い。

## Confirmation

| 手段 | 対象 | 落ちる条件 |
|---|---|---|
| `npm run check:templates-layout` | `templates/` の第 1・第 2 階層 | `storefront/shopify-theme` の実体が無い・除外の理由が無い・登録外の名前がある |
| `src/checks/TemplatesRegistry.test.ts` | 登録の root と exempt | `storefront` が `['shopify-theme']` でない・除外に理由が無い |
| 利用 repo の `.github/workflows/theme-check.yml` | 写した先のテーマ | `shopify theme check` が error を出す |

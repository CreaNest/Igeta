# storefront — 店頭 (EC のテーマ) の入口

> **TL;DR**: EC の店頭のテーマを、アプリの monorepo の外の **テーマ専用 repo の根** に写すための枠。変種は今 `shopify-theme/` の 1 つ。
> - 写し先が `apps/<アプリ>/…` でないので、`backend/`・`frontend/` の鏡の約束 (`igeta expand`・`check-templates`) の外にある
> - テーマ本体は持たない。基のテーマを取ってから、枠を重ねる

## 変種

| 変種 | フォルダ | 写し先 | 検査 |
|---|---|---|---|
| Shopify テーマ | [`shopify-theme/`](shopify-theme/README.md) | テーマ専用 repo の根 (GitHub 連携で `main` を店に繋ぐ) | 写した先の PR で `shopify theme check` (公式の GitHub Action) |

置き場をここに分けた理由は Igeta の ADR-0029 (`docs/person/decisions/` の下)。

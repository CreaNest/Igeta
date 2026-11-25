---
id: adr-0037-frontend-web-variant
title: ADR-0037 templates/ の frontend の第 2 階層に web を足し、認証を持たない公開サイトの雛形を置く
type: adr
kind: adr
arc42: 9
status: proposed
canonical: true
owners: [eng]
created: 2026-11-25
proposed: 2026-11-25
awaiting: CEO
depends_on: [adr-0014-templates-tree]
relates_to: [adr-0030-frontend-logic-out-of-ui, adr-0034-frontend-next-variant]
---

# ADR-0037: templates/ の frontend の第 2 階層に web を足し、認証を持たない公開サイトの雛形を置く

> **TL;DR**: `templates/frontend/web/` (写し先 `apps/<app>/frontend/web/`、検査の変種 `frontend-web`) を admin と並ぶ 2 つ目の変種として登録し、`check-templates` の matrix に足す。
> - admin は認証付きの運用画面 (Polaris と App Bridge) で、来訪者向けの公開サイトに使える型が無かった。web は admin と同じ 4 層の木で、認証と Polaris を外す
> - 退かせる物は無い。admin を置き換えず、用途の違う種類を並べる

## 関連

- **上流 (depends_on)**: ADR-0014 (第 2 階層は登録制で、新しい名前は ADR で足し、登録と検査の matrix を同じ PR で直す。決定 5 (c))
- **関連**: ADR-0030 (admin と web の feature の見た目から状態と分岐を抜く。web の登録を前提にする) / ADR-0034 (Next の変種。web は Vite の SPA のまま残す)
- **下流**: (生成索引が出す)

## Status

2026-11-25 提案。web の雛形と登録は先に PR に入っていたが、ADR-0014 決定 5 (c) の ADR と検査仕様の更新が抜けていたので、同じ PR で足す。CEO の判断待ち。

## Decision

| 決めた | `frontend` の第 2 階層の登録を `admin`・`web` にし、`web` を検査の変種 `frontend-web` として `check-templates` の `ALL_VARIANTS` と `templates.yml` の matrix に足す。web は admin と同じ木 (app・features・shared と 4 層・test-support) と 1 単位 (`src/features/__feature__/`) を持ち、違いは次だけにする: 見た目は素の HTML 要素 (Polaris の `s-*` を使わない)、認証なし (`createApi` は Bearer を付けない)、API のパスは `/api/…`、描画の入口は雛形自身の `index.html` (成果物に `dist/index.html` も出る)、`app-bridge`・`polaris.ts`・`bind-field` を置かない。依存は admin と同じく `package-lock.json` で固定し、検査も `npm ci` で入れる |
|---|---|
| なぜ | 写し先が `apps/<app>/frontend/` の下なので、ADR-0014 の「写し先の側で分ける」原則では第 1 階層ではなく frontend の第 2 階層の名前になる。認証と Polaris は admin の土台の深い所 (API の呼び出し・入力欄の読み方・描画の入口) に入っていて、admin を写してから外すのは毎回の手作業になる。木と 1 単位を admin と揃えると、`igeta expand` と層の検査・ADR-0030 の書き方の決まりを 2 種類で共有できる |
| 捨てた | admin に「認証なし」の切り替えを足す (1 つの雛形に 2 つの用途の分岐が入り、Polaris の依存が公開サイトにも残る) / 第 1 階層に `site/` を足す (写し先が frontend の下で、ADR-0014 の鏡の約束を破る) / Next で作る (server を持たない成果物で足りる。server 側の機能が要る app は ADR-0034 の変種が受ける) |
| 効く所 | `src/checks/TemplatesRegistry.ts` (frontend = admin・web と変種 `frontend-web`)、`src/checks/TemplatesCheck.ts` の `ALL_VARIANTS`、`src/checks/templatesSteps.ts` (build の成果物に `dist/index.html`)、`src/generators/TemplateExpandModule.ts`、`.github/workflows/templates.yml`、`templates/README.md`・`templates/frontend/README.md` の表、ai 側の templates の木の検査仕様 (第 2 階層の登録と matrix の一致の行) |
| 見直し | frontend の第 2 階層に 3 つ目 (ADR-0034 の `next`) が入ったとき (web と next の線引きを決め直す) / web から認証付きの画面が要る app が 2 件出たとき (admin へ寄せるか、web に認証を足すかを決める) / admin と web の差分が上の 5 点を超えたとき (木を揃える前提を見直す) |

退かせる物 (ADR-0014 決定 5 (a)): 無い。`templates/` に認証を持たない公開サイトの雛形は今まで無く、置き換わる物が無い。

## Confirmation

| 手段 | 対象 | 落ちる条件 |
|---|---|---|
| `npm run check:templates-layout` | `templates/` の第 1・第 2 階層と各雛形の中 | `frontend/web` の実体が無い・登録外の名前がある・`ALL_VARIANTS` に `frontend-web` が無い・雛形の中の置き場の違反 |
| `npm run check:templates -- --variant frontend-web` | web の雛形 | `npm ci`・型・テスト・層の規則・`vite build` (`dist/app.js` と `dist/index.html`) のどれかが落ちる |
| `src/checks/TemplatesRegistry.test.ts`・`src/checks/templatesSteps.test.ts` | 登録と検査の手順 | 変種の置き場が `frontend/admin`・`frontend/web` と一致しない・`frontend-web` の手順が `npm ci` で始まらない |

## 承認の履歴

> `igeta decision-accept|reject|supersede|amend` だけが行を足す。手で書かない (docs-check が落とす)。

| 日付 | 事象 | 前→後 | 決めた人 | 根拠 | 根拠 commit | 本文指紋 | メモ |
|---|---|---|---|---|---|---|---|

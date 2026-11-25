---
id: test-frontend-next-variant-checks
title: テスト仕様 — frontend の Next の変種の検査 (lint の next の設定 F12〜F16・dependency-cruiser・next build・Igeta の側の変更・実装の順)
type: design
kind: test-spec
context: frontend
arc42: 10
id_prefix: TST
status: draft
canonical: true
owners: [eng]
created: 2026-11-23
depends_on: [adr-0034-frontend-next-variant]
relates_to: [test-frontend-next-variant-tree, test-frontend-react-lint, test-frontend-lint-rollout, test-frontend-naming-enforcement, test-frontend-feature-dependencies, test-frontend-naming-subconcept]
---

# テスト仕様 — frontend の Next の変種の検査

> **TL;DR**: ADR-0034 の決定 7 を、何で何を落とすかの表・lint の `next` の設定 F12〜F16・dependency-cruiser の 13 番・雛形の検査の手順・Igeta の側の変更・実装の順で固定する。
> - 層の向き = dependency-cruiser、feature 間 = dependency-cruiser の表 (検査仕様 11)、名前 = ESLint の F11 と `igeta-check-layout`、server と client の境界 = ESLint の F12〜F14 と dependency-cruiser 13 と `next build`
> - 実装は 3 本 (PR 5〜7。03 の PR 0〜4 に続ける番号)。PR #54 の実装の PR 1・2 の後に入る。TanStack Query の PR (3) は待たない。zustand の PR (4) とは、後に入る方が next にも入れる

## 関連

| 区分 | 文書 | 対応 ID |
|---|---|---|
| 上流 (depends_on) | [ADR-0034](../../../../person/decisions/proposed/0034-frontend-next-variant.md) 決定 7 | ADR-0034 |
| 関連 | [09 Next の変種の木](./09-next-variant-tree.md) (X1〜X10) / [02 ESLint の react の設定](./02-react-lint.md) (F1〜F11) / [03 配り方と実装の割り方](./03-lint-rollout.md) (R1〜R5、PR 1〜4) / [08 名前の検査](./08-naming-enforcement.md) / [11 feature 間の依存](./11-feature-dependencies.md) / [12 副概念と役割の語](./12-naming-subconcept.md) | X・F・R・D・N |
| 下流 | `library/eslint-config/next.js`・`templates/frontend/next/` の `.dependency-cruiser.cjs`・`src/checks/`・`src/generators/`・`.github/workflows/templates.yml` | TST-* |

## 1. 何で何を落とすか

| 見る物 | 機械 | 人 |
|---|---|---|
| 層の向き | dependency-cruiser の 12 本 (admin と同じ。規則 8 は 11 の D1) | — |
| feature 間 | dependency-cruiser の表 (11) | 表の行の理由 |
| 名前 | F11 (08)、F16 (決まりのファイルの例外)、`igeta-check-layout` (12 の N9・N10) | 語が役割を言うか |
| server と client の境界 | F12・F13・F14、dependency-cruiser 13 (直接の import)、`next build` (間接の import と、server から client へ渡せない値) | 門の無い action の理由 (09 の X6) |
| page は殻 | F15 (import できる物) | page の行数と中身 |
| 3 状態の境界 | `igeta-check-layout` の route の境界 (2 節) | `error.tsx` が本文を出さないこと |

## 2. 規則 (lint の `next` の設定と、それ以外)

| # | 規則 | 仕組み | 掛ける file |
|---|---|---|---|
| F12 | `'use client'` を置けるのは `*-client.tsx`・`error.tsx`・`global-error.tsx`・`*-provider.tsx`・`*-nav.tsx` だけ | `no-restricted-syntax` の `Program > ExpressionStatement[directive='use client']` | `src/**` から左の 5 つを除く |
| F13 | `'use server'` を置けるのは `application/*-action.ts` の先頭だけ。関数の中の `'use server'` も不可 | `no-restricted-syntax` の `ExpressionStatement[directive='use server']` | `src/**` から `src/features/*/application/**/*-action.ts` を除く |
| F14 | `import 'server-only'` が要るファイル: `src/features/*/infrastructure/**`・`src/features/*/application/**/*-loader.ts`・`src/features/*/server.ts`・`src/shared/infrastructure/**`・`src/shared/application/session-{loader,guard}.ts`。`import 'client-only'` が要るファイル: `**/application/store/**` | `no-restricted-syntax` の `Program:not(:has(ImportDeclaration[source.value='server-only']))` (client-only も同じ形) | 左の glob。テストは除く |
| F15 | server の screen (`presentation/screen/*-screen.tsx`) は 02 の F4 (a) の `await` を許し、hook を 1 つも呼ばず、application は自分の `-loader` だけを import する。`*-client.tsx` は 02 の F2 の Screen の規則をそのまま受ける。`src/app/**/page.tsx` が import できるのは `@/features/*/server`・`@/shared/presentation/**`・`next/*` だけ | `no-restricted-syntax`・`no-restricted-imports` の `patterns` (02 の 2 節の束ね方で、同じ rule id を glob ごとに 1 つの object にまとめる)。page の許す物は `group` の否定でなく `regex: '^(?!@/features/[^/]+/server$\|@/shared/presentation/\|next/[^/]+$)'` で書く (`group` の否定は許すはずの import も落とした。評価の実測) | 左の glob |
| F16 | 名前の例外 (12 の N11・N12): 決まりのファイルと `server.ts` は `-` の規則の外。決まりのファイルの名前は `src/app/` の外で禁じる。`src/app/` のフォルダ名は `(x)`・`[x]`・`[...x]`・`@x` を許す | 08 の 3 節の `check-file` の設定の上書き | `src/**` |
| 13 | client 側は server の物を import しない: `-client.tsx`・`/application/use-[^/]+\.ts`・`/presentation/components/` から `/infrastructure/`・`-loader\.ts`・`/server\.ts`・`shared/application/session-(loader\|guard)` への import を禁じる | dependency-cruiser の `forbidden` | `src` |
| B1 | どの `page.tsx` も根までに `loading.tsx`・`error.tsx` を持ち、根に `global-error.tsx` がある (09 の X9) | `igeta-check-layout` に `--route-boundaries <dir>` を足す。next の雛形の `check:layout` と Igeta の `check:templates-layout` が渡す | `src/app` |

- 置き場は `library/eslint-config/next.js` (react の設定と同じく別の口 `@igeta/eslint-config/next`)。使い方は `[...base, ...tests, ...react, ...next]`。next は react の F2・F4 の object を、server の screen の glob だけ写して上書きする (02 の 2 節: 同じ rule id は後勝ちで丸ごと置き換わるので、F4 の (b)〜(d) と F8 は書き直す)
- F14 の `:has` は esquery の書き方。評価が ESLint 9.39.5 で動かし、効いた (作り手は動かしていない。TST-101 で確かめ直す)。F12・F13・F16 も評価の実測で意図どおり止まった (F16 は eslint-plugin-check-file 3.3.2 で `(x)`・`[x]`・`[...x]`・`@x` を通し、app の外の `page.tsx` を落とした)

## 3. 雛形の検査の手順 (`check-templates --variant frontend-next`)

順: 土台の写し → `npm ci` → 2 つの 1 単位の展開 (`src/features/__feature__`・`src/app/__feature__`) → 型 (`tsc --noEmit`) → `vitest run` → `depcruise` → `eslint --max-warnings 0 --no-inline-config src` → `igeta-check-layout --route-boundaries src/app` → `next build`。

- `vite build` と `dist/app.js` の確かめは無い。`next build` が 0 で終わることを見る (`.next/` の中身は見ない)
- build の時に backend へ届かなくてよい: 1 単位の page は門で cookie を読むので、build の時に描かれない (要求の時に描く)。根の `page.tsx` は読み込みを持たない
- vitest の設定は `vitest.config.ts` (Next は vite の設定を読まない)。`@/` の alias、jsdom、`server-only` を空の module に差し替える。差し替え先 (`server-only` の package の中の空の file か、`shared/test-support` の 1 本か) は実装で実測して決める
- 版: Next 16.3 以上 (`error.tsx` の `retry` は 16.2 で `unstable_retry` として入り、16.3 で安定した。16.0〜16.1 には無い)。Node 20.9 以上が要る (雛形の `engines` は admin・web と同じ 22 か 24)。React 19.2 以上。`next build` は 16 から lint を走らせないので、lint は別の手順のまま

## 4. Igeta の側の変更

| ファイル | 変更 |
|---|---|
| `src/generators/TemplateExpandModule.ts` | 変種 `frontend-next`、側 `frontend/next`、`VARIANT_FOLDERS` に `frontend/next`、1 単位に `src/features/__feature__` (feature) と `src/app/__feature__` (route) |
| `src/generators/TemplateRegistration.ts` | next は目印に足す行を持たない (登録は route の 1 単位の展開で済む)。`nextSteps` は route の 1 単位の展開を案内する |
| `src/checks/TemplatesRegistry.ts` | `frontend` の第 2 階層に `next` (PR #49 の `web` の後) |
| `src/checks/TemplatesCheck.ts`・`templatesSteps.ts` | 3 節の手順。`templatesSteps.test.ts` に next の並びを足す (hono・nestjs・admin・web の並びは変えない) |
| `library/eslint-config` | `next.js`・`next.d.ts`・`exports` の `./next`・fixture・CHANGELOG。`check-layout.js` に B1 と、12 の規則 N9・N10 |
| `.github/workflows/templates.yml` | `frontend-next` の job |
| `templates/frontend/README.md` | 3 種類の表 (用途・展開先・検査の変種・描画の入口・認証) と選び方 (ADR-0034 決定 1)。next の木は差分だけ書く |

## 5. 実装の順 (1 行 = 1 PR)

| # | 中身 | 前提 |
|---|---|---|
| 文書 | ADR-0034〜0036、検査仕様 09〜12、07 の N1 と 08 の 1 節の行、ADR-0030 と 0033 の Status の追記、生成索引 (`npm run docs:graph` で作る) | PR #54 の文書の PR が先に main に入る |
| PR 5 | feature 間の表 (11)。admin・web の `.dependency-cruiser.cjs` と README | PR #54 の実装の PR 2 (改名で `.dependency-cruiser.cjs` の正規表現が変わる)、ADR-0035 の承認 |
| PR 6 | `@igeta/eslint-config` の次の minor: `next` の設定 (F12〜F16)、`check-layout.js` (B1 と、12 の規則 N9・N10)。R2 のとおり admin・web の同梱の tgz と lockfile を作り直す | PR #54 の実装の PR 1、ADR-0034・0036 の承認 |
| PR 7 | `templates/frontend/next/` と 4 節の全部、Igeta の minor の版と README | PR 5・PR 6、PR #49 (web の登録の後に足す) |

- PR の番号は検査仕様 03 の PR 0〜4 に続ける
- PR #54 の実装の PR 3 (TanStack Query) は待たない (next の土台に入れない)。PR 4 (zustand) が PR 7 より先なら PR 7 が `create-app-store.ts` を入れ、後なら PR 4 が next にも入れる。F10 を入れた版と PR 6 の版がぶつかったら、後に入る方が版を 1 つ上げる
- ADR-0030 か 0033 が見送られたら、PR 6・PR 7 は止め、ADR-0034 を書き直す
- 門の無い action を機械で止めるか (未決): action の各関数の 1 文目が `session-guard` の呼び出しかを ESLint で見る案がある。公開の action の書き方が決まってから足す

## 6. テストケース一覧

| ID | 層 | 対象 | 前提 (Given) | 操作 (When) | 期待結果 (Then) | 対応 |
|---|---|---|---|---|---|---|
| TST-101 | 単体 | `next` の設定 | F12〜F16 ごとの clean と dirty の fixture (`src/features/x/…`・`src/app/…` の形の path) | `npm test -w library/eslint-config` | clean 0 件、dirty は規則ごとに 1 件以上 | F12〜F16 |
| TST-102 | 単体 | 束ね方 | base・tests・react・next を全部足した設定 | server の screen の dirty を lint | `await` は通り、hook の呼び出しと F4 (d) の global は落ちる | F15 |
| TST-103 | 結合 | 雛形 | 展開と登録の後の next | `check-templates --variant frontend-next` | 3 節の全手順が通る | 3 節 |
| TST-104 | 単体 | 展開 | Igeta の雛形 | `igeta expand templates/frontend/next/src/app/__feature__ --app a --feature order-lines` | `apps/a/frontend/next/src/app/order-lines/` に 3 本 | 4 節 |
| TST-105 | 単体 | route の境界 | `src/app/x/page.tsx` だけがあり、`src/app/error.tsx` が無い | `igeta-check-layout --route-boundaries src/app` | 落ちる。根に `loading.tsx`・`error.tsx`・`global-error.tsx` があれば通る | B1 |

## 7. 否定テスト (必須)

| ID | 観点 | ケース | 期待結果 |
|---|---|---|---|
| TST-301 | client の宣言の場所 | `components/x-row.tsx` に `'use client'` | F12 で落ちる |
| TST-302 | server の宣言の場所 | `use-x-mutation.ts` の関数の中に `'use server'` | F13 で落ちる |
| TST-303 | server-only の書き忘れ | `infrastructure/x-endpoint.ts` に `import 'server-only'` が無い | F14 で落ちる |
| TST-304 | 間接の import | `use-x-screen.ts` → `x-messages.ts` → (書き換えて) `x-loader.ts` (application の中の import は 13 の対象外) | dependency-cruiser 13 は通り、`next build` が落ちる |
| TST-305 | 決まりの名前を外で | `features/x/presentation/screen/page.tsx` | F16 で落ちる |
| TST-306 | 誤検知 | `app/(admin)/[id]/page.tsx`、`app/error.tsx` の `'use client'`、`x-action.ts` の `'use server'`、server の screen の `await` | 落ちない |

## 8. トレーサビリティ

| 確認 | 結果 |
|---|---|
| ADR との対応 | ADR-0034 決定 7 = 1・2・3 節 / 効く所 = 4 節 / 実装の順は 5 節 |
| 前提と未確認 | どれも動かしていない。F14 の `:has`、TST-304 で `next build` が落ちること、build の時に backend へ届かなくてよいこと、vitest での `server-only` の差し替えは、PR 6・PR 7 で確かめる。F12〜F16 と 11 の規則 8 の形は評価が動かした (作り手は動かしていない)。出典 (取得 2026-11-23): Next 16 の告知 <https://nextjs.org/blog/next-16> (Node 20.9 以上・`proxy.ts` への改名・`next build` が lint を走らせない・params の await)、<https://nextjs.org/docs/app/guides/upgrading/version-16>、`error.js` の文書 <https://nextjs.org/docs/app/api-reference/file-conventions/error> (`retry` の版) |

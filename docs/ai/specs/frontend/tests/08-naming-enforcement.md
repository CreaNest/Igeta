---
id: test-frontend-naming-enforcement
title: テスト仕様 — frontend の名前の検査 (役割の語と層の対応・shared と app の名前・機械で止める形と設定案)
type: design
kind: test-spec
context: frontend
arc42: 10
id_prefix: TST
status: draft
canonical: true
owners: [eng]
created: 2026-11-10
depends_on: [adr-0033-frontend-file-naming]
relates_to: [test-frontend-file-naming, test-frontend-react-lint, test-frontend-lint-rollout, test-frontend-existing-violations]
---

# テスト仕様 — frontend の名前の検査

> **TL;DR**: 検査仕様 07 の規則 N1〜N8 のうち、機械で止める形 (02 の F11) と、その設定案・shared と app の名前・役割の語と層の対応を固定する。機械で止めるのは、kebab-case・`-` の有無・禁じる語・hook の export の場所。名前と export の照合と spec の隣接は `igeta-check-layout` に足す案。
> - 3 節の設定と `check-layout.js` の数え方は、評価が文面から起こして動かした (6 節)。作り手自身は動かしていない
> - 語が役割を言うか、1 本の spec が 1 つを裁くかは人。役割の語の一覧と意味は 1 節が正本 (語を足す PR が行を足す)

## 関連

| 区分 | 文書 | 対応 ID |
|---|---|---|
| 上流 (depends_on) | [ADR-0033](../../../../person/decisions/proposed/0033-frontend-file-naming.md) 決定 4・6 | ADR-0033 |
| 関連 | [07 ファイルの名前](./07-file-naming.md) (N1〜N8) / [02 ESLint の react の設定](./02-react-lint.md) (F11、束ね方) / [03 実装の割り方](./03-lint-rollout.md) (PR 1・2) / [06 既存の違反](./06-existing-violations.md) | N・F・R |
| 下流 | `library/eslint-config/react.js`・`check-layout.js`、`templates/frontend/{admin,web}` の shared と app のファイル名 | TST-* |

## 1. 役割の語と層・置き場の対応 (07 の N6・N8 の正本)

| 層 | 置き場 | 役割の語 (feature) | 役割の語 (shared・app) | 置き場を守らせる物 |
|---|---|---|---|---|
| presentation | `presentation/screen/`・`presentation/components/`、`shared/presentation/ui/{state,control,label}/` | `screen`・`toolbar`・`form`・`table`・`row` | `view`・`state`・`banner`・`dialog`・`field`・`badge`・`label`、`use-bind-field` | 02 の F1〜F4・F8・F9、dependency-cruiser 4・6・7 |
| application | `application/`・`application/store/`、`shared/application/`・`shared/application/store/` | `use-…-screen`・`use-…-form`・`use-…-list`・`use-…-mutation`・`query-keys`・`messages`・`…-store` | `use-mutation-flow`・`use-navigate`・`use-query-resource`・`api-provider`・`query-provider`・`create-app-store` | 02 の F5・F6・F10、dependency-cruiser 3 |
| domain | `domain/`、`shared/domain/` | `model`・`validation`・`rules` | `api-types`・`api-error`・`resource-types`・`date-calc`・`field-parse`・`url-search` | dependency-cruiser 1・5 |
| infrastructure | `infrastructure/`、`shared/infrastructure/` | `endpoint`・`dto`・`mapper` | `create-api`・`app-bridge`・`browser-history`・`local-storage` | dependency-cruiser 2 |
| 合成と試験 | `app/`、`test-support/`、隣の `.spec` | `fixtures` | `app-router`・`app-routes`・`app-providers`・`not-found-screen`、`fake-api`・`fake-app-bridge`・`test-providers`・`polaris-queries`・`vitest-setup` | dependency-cruiser 8〜11 |

役割の語の一覧 (07 の N8 の登録先。語を足す PR は、この表に 1 行足して意味を 1 行で書く):

| 語 | 意味 | 層 |
|---|---|---|
| `screen` | 画面の入口。hook を 1 本呼び、部品を並べる | presentation |
| `toolbar` | 一覧の上の操作 (絞り込み・追加) | presentation |
| `form` | 入力欄の部品。値・誤り・関数を props で受ける | presentation |
| `table` | 一覧の出し分け (空・該当なし・表) | presentation |
| `row` | 一覧の 1 行 | presentation |
| `view` | 1 つの状態の表示 (読み込み中・エラー・`Resource` の出し分け) | shared/presentation |
| `state` | 中身が無い時の表示 (`empty-state`) | shared/presentation |
| `banner` | 知らせ (入力の誤り・保存の失敗) | shared/presentation |
| `dialog` | 確認 | shared/presentation |
| `field` | 入力欄 1 つ (DOM の購読を包む) | shared/presentation |
| `badge` | 状態の印 | shared/presentation |
| `label` | 数や語の表示 | shared/presentation |
| `bind-field` (hook) | 入力欄の DOM の購読 (`use-bind-field`) | shared/presentation |
| `use-…-screen` | 画面の状態と、部品ごとの props | application |
| `use-…-form` | 入力欄の値・誤り・送信 | application |
| `use-…-list` | 一覧の取得 (`Resource` を返す) | application |
| `use-…-mutation` | 書き込み (作る・閉じる) | application |
| `query-keys` | query の鍵 | application |
| `messages` | 文言と、印の語と色 (code → 文、`STATUS_BADGE`) | application |
| `store` | 画面より長く生きる状態 (`-store` で終わる。読む hook を同じファイルが出す) | application/store |
| `provider` | Provider と、それを読む hook の対 (`api-provider`・`query-provider`) | shared/application |
| `flow`・`navigate`・`resource` | shared の hook の役割: 書き込みの流れ (確認・送信中・通知) / 画面の移動 / 取得を `Resource` に写す adapter | shared/application |
| `model` | 型と、型だけで決まる純関数 | domain |
| `validation` | 入力の文字 → 検証済みの値か、誤りの文 | domain |
| `rules` | 判断 (状態の読み替え・できるか) | domain |
| `types` | 型だけ (`api-types`・`resource-types`) | shared/domain |
| `error`・`calc`・`parse`・`search` | 純関数の種類: 失敗の形 / 日付の計算 / 入力の解析 / URL の検索部 | shared/domain |
| `endpoint` | API のパスと呼び出し | infrastructure |
| `dto` | API の形 (型だけ) | infrastructure |
| `mapper` | dto ⇄ model | infrastructure |
| `api`・`bridge`・`history`・`storage` | ブラウザと外の口 (`create-api`・`app-bridge`・`browser-history`・`local-storage`) | shared/infrastructure |
| `fixtures` | 試験用の値 | test-support |
| `client` | client の根 (`'use client'`)。画面の hook を 1 本呼び、部品を並べる (ADR-0034。next だけ) | presentation/screen |
| `section` | 画面の 1 節 (部品をまとめる見た目。ADR-0036) | presentation |
| `card` | 1 件を札の形で描く (ADR-0036) | presentation |
| `tab` | タブ 1 枚の中身 (ADR-0036) | presentation |
| `picker` | 一覧から選ぶ部品 (ADR-0036) | presentation |
| `loader` | server の読み込み (`import 'server-only'`。ADR-0034。next だけ) | application |
| `action` | Server Action (`'use server'`。ADR-0034。next だけ) | application |
| `guard` | 認可の門 (`session-guard`。匿名と役割の無い要求を止める。ADR-0036。next だけ) | shared/application |
| `env` | 必須の環境変数の読み取り (`server-env`。ADR-0036。next だけ) | shared/infrastructure |
| `reducer` | 状態の移り変わりの純関数 (ADR-0036) | domain |
| `nav` | route 専用の移動の殻 (`<segment>-nav.tsx`。ADR-0036。next だけ) | app |
| `fake-…` | 偽物 (`fake-api`・`fake-app-bridge`) | shared/test-support |
| `test-providers`・`vitest-setup`・`polaris-queries` | 試験の配線 / vitest の初期化 / 部品の探し方 | shared/test-support |
| `router`・`routes`・`providers`・`not-found-screen` | 合成 (`app-router`・`app-routes`・`app-providers`) と該当なしの画面 | app |

## 2. shared と app の名前 (今の名前 → 07 の名前。export は変えない物は書かない)

| 今 | 07 の名前 | export |
|---|---|---|
| `shared/application/hooks/api.tsx` | `shared/application/api-provider.tsx` | `ApiProvider`・`useApi` (Provider と読む hook の対) |
| `hooks/mutation-flow.ts`・`hooks/navigate.ts`・`hooks/resource.ts` | `shared/application/use-mutation-flow.ts`・`use-navigate.ts`・`use-resource.ts` (`hooks/` は無くす) | 同じ |
| (04 で足す) `hooks/query-provider.tsx`・`hooks/query-resource.ts` | `shared/application/query-provider.tsx`・`use-query-resource.ts` | `QueryProvider`、`useQueryResource` |
| (05 で足す) `shared/application/store/create.ts` | `shared/application/store/create-app-store.ts` | `createAppStore`・`resetAllStores` |
| `shared/presentation/bind-field.ts` | `shared/presentation/use-bind-field.ts` | `useBindField` (`bindField` は中に隠す) |
| `shared/presentation/ui/*/*.tsx` (PascalCase) | kebab-case (`confirm-dialog.tsx`・`date-field.tsx`・`text-field.tsx`・`loading-view.tsx`・`error-view.tsx`・`empty-state.tsx`・`form-error-banner.tsx`・`save-error-banner.tsx`・`resource-view.tsx`・`status-badge.tsx`・`count-label.tsx`) | 同じ |
| `shared/domain/api.ts`・`date.ts`・`url.ts`・(01 で足す) `resource.ts` | `api-types.ts`・`date-calc.ts`・`url-search.ts`・`resource-types.ts` (`api-error.ts`・`field-parse.ts` は同じ) | 同じ |
| `shared/infrastructure/navigate.ts`・`session.ts` | `browser-history.ts`・`local-storage.ts` (中身は `window.localStorage` の読み書き。`create-api.ts`・`app-bridge.ts` は同じ) | 同じ |
| `shared/test-support/setup.ts`・`polaris.ts`・(04 で足す) `providers.tsx` | `vitest-setup.ts`・`polaris-queries.ts`・`test-providers.tsx` (`fake-api.ts`・`fake-app-bridge.ts` は同じ) | 同じ |
| `app/App.tsx`・`routes.ts`・`providers.tsx`・`not-found.tsx` | `app-router.tsx`・`app-routes.ts`・`app-providers.tsx`・`not-found-screen.tsx` | `AppRouter`・`routes`/`matchRoute`・`Providers`・`NotFoundScreen` |
| `main.tsx`、feature 直下の `index.ts` | 変えない (07 の N1 の例外。雛形の `index.ts` はこの 1 本だけ) | — |
| 全部のテスト `*.test.ts(x)` | `*.spec.ts(x)` (`.dependency-cruiser.cjs` のテストの正規表現も直す) | — |

## 3. 機械 / 人 (止める形と設定案。02 の F11)

| 形 | 機械 / 人 | 設定案 (02 の `react` の設定か `igeta-check-layout`) |
|---|---|---|
| ファイル名とフォルダ名が kebab-case (`.tsx` も) | 機械 | `unicorn/filename-case` を `kebabCase` だけにする (base の `.tsx` に PascalCase を許す object を react の設定で上書き)。フォルダは `check-file/folder-naming-convention` の `KEBAB_CASE` |
| 名前が `-` を 1 つ以上含む (概念 + 役割) | 機械 | `check-file/filename-naming-convention` に glob `*-*` と `ignoreMiddleExtensions: true`。対象は `src/**`、除くのは feature 直下の `index.ts` (`src/features/*/index.ts`。`components/index.ts` は通さない) と `src/main.tsx` |
| 役割だけの名前 | 機械 (一覧の語) + 人 (一覧に無い語) | `check-file/filename-blocklist` に `entry`・`view`・`views`・`screen`・`types`・`type`・`utils`・`util`・`helpers`・`helper`・`common`・`misc`・`constants`・`hooks`・`components`・`model`・`service` を単独の名前として登録 |
| `*.test.ts(x)` を置かない (テストは `.spec`) | 機械 | `check-file/filename-blocklist` に `'**/*.test.{ts,tsx}': '*.spec.*'` (評価の実測: `.test.tsx`・`.test.ts` が落ち、`.spec.tsx` は 0 件) |
| `use` で始まる関数の export は `use-` のファイルだけ | 機械 | `no-restricted-syntax` の `ExportNamedDeclaration > FunctionDeclaration[id.name=/^use[A-Z]/]` と `ExportNamedDeclaration > VariableDeclaration > VariableDeclarator[id.name=/^use[A-Z]/]` を `src/**` に掛け、`**/use-*.ts`・`**/use-*.tsx`・`**/*-provider.tsx`・`**/*-store.ts` を除く |
| `use-x-y.ts` が `useXY` を 1 つ出す / `x-y.tsx` が `XY` を出す / `x.spec.ts(x)` の隣に `x.ts(x)` がある | 機械 (`igeta-check-layout` に名前の照合を足す案) | ファイル名を camelCase・PascalCase に直して export の名前と突き合わせる。spec は同じ dir に基底名のファイルがあること |
| 先頭 1 行のコメント | 機械 (有無) + 人 (中身) | `igeta-check-layout` に「1 行目が `//` か `/**`」を足す |
| 語が役割を言うか、1 本の spec が 1 つを裁くか | 人 | PR のレビュー。1 節の表に無い語は先に登録する |

`check-layout.js` の数え方の変更 (07 の N5): 接頭辞は、ファイル名から `use-` を除いた後、先頭に付く祖先のフォルダ名 + `-` が無くなるまで、近い祖先から繰り返し除いた残りの先頭の語 (feature なら `features/<x>/` の x、app なら `app`。印のまま当てるときは `__feature__`)。それ以外 (本体 7 本まで・接頭辞 3 本で違反・禁止名・`shared` の形) は変えない。直上のフォルダ名だけを除く形では足りない (層フォルダの直下 (`domain/`・`infrastructure/`・`components/`・`application/` 本体) で feature 名が残る。評価の実測: 改名後の木で admin 4・web 8 件が落ちる)。祖先を 1 回だけ除く形でも足りない (`application/detail/` に detail の hook が 3 本入ると `detail` ×3 で、`components/form/` に入れた直後に `form` ×3 で落ちる。評価 2 人の実測)。繰り返し除く形で、改名後の木は admin・web・印のままの雛形とも 0 件、上の 2 場面も通り、既存の repo (backend 3 変種・persistence・今の frontend) の結果は変わらない。

## 4. テストケース一覧

| ID | 層 | 対象 | 前提 (Given) | 操作 (When) | 期待結果 (Then) | 対応 |
|---|---|---|---|---|---|---|
| TST-101 | 単体 | 名前の規則の lint (F11) | 3 節の形ごとの clean と dirty の fixture | `npm test -w library/eslint-config` | clean 0 件、dirty は形ごとに 1 件以上 | 3 節 |
| TST-102 | 単体 | 置き場の検査の数え方 | `features/x/application/` に `use-x-a.ts`・`use-x-b.ts`・`use-x-c.ts`・`x-d.ts` (x = feature のフォルダ名)、`features/x/application/detail/` に `use-x-detail-screen.ts`・`use-x-detail-form.ts`・`use-x-detail-list.ts` (3 本)、`features/x/presentation/components/form/` に `x-form-field.tsx`・`x-form-row.tsx`・`x-form-footer.tsx` (3 本) | `igeta-check-layout` | 違反 0 (`x-` を除いた後、`detail-`・`form-` も祖先のフォルダ名なので繰り返し除く)。`x-a-1.ts`・`x-a-2.ts`・`x-a-3.ts` は接頭辞 `a` で落ちる。今の数え方の違反 (`firestore-*` 3 本など) は変わらず落ちる | 07 の N5 |
| TST-103 | 結合 | 雛形 | 展開後の admin・web (07 と 2 節の名前) | `check-templates` (lint と check-layout を含む) | 名前の規則の違反 0 | 07 の N1〜N7 |
| TST-104 | 単体 | 名前の照合 (足した場合) | `use-x-y.ts` が `useXY` を出す fixture と、出さない fixture | `igeta-check-layout` | 前者は通り、後者は落ちる | 3 節 |

## 5. 否定テスト (必須)

| ID | 観点 | ケース | 期待結果 |
|---|---|---|---|
| TST-301 | hook の置き場 | `order-lines-messages.ts` から `useOrderLinesNotice` を export する | 落ちる (`use-` のファイル以外からの hook の export) |
| TST-302 | 名前と export の不一致 | `use-order-lines-list.ts` が `useOrderLines` を出す。`order-lines-row.tsx` が `Row` を出す | `igeta-check-layout` の名前の照合で落ちる (足した場合)。足すまでは人 |
| TST-303 | PascalCase のファイル | `components/OrderLinesRow.tsx` | 落ちる (`unicorn/filename-case`) |
| TST-304 | テストの置き場 | `test/order-lines-row.spec.tsx` (隣でない)、`order-lines.spec.tsx` (対象が無い) | `igeta-check-layout` の隣接で落ちる (足した場合)。足すまでは人 |
| TST-305 | 禁じる語 | `shared/presentation/ui/state/view.tsx`、`application/hooks.ts` | 落ちる (`filename-blocklist`) |
| TST-306 | 数え方の広げすぎ | `shared/domain/api-types.ts`・`api-error.ts`・`api-client.ts` (3 本) | 接頭辞 `api` で落ちる (祖先は `src`・`shared`・`domain` で、先頭の `api-` はどれとも違うので 1 つも除かれない) |
| TST-307 | 誤検知 | `index.ts`・`main.tsx`、`use-bind-field.ts`、`api-provider.tsx` の `useApi`、`order-lines-draft-store.ts` の `useOrderLinesDraftStore`、`order-lines-row.spec.tsx` | 落ちない |

## 6. トレーサビリティ

| 確認 | 結果 |
|---|---|
| ADR との対応 | ADR-0033 決定 4 (数え方) と決定 6 (機械で止める形) = 3 節。1 節と 2 節は決定 1・5 の語と名前の正本 |
| 実装 | 03 の PR 1 (react の設定に F11、`check-layout.js` の数え方) と PR 2 (2 節の改名) |
| 機械で確かめないもの | 語が役割を言うか、1 本の spec が 1 つを裁くか、先頭 1 行の中身。名前の照合と隣接は `igeta-check-layout` に足すまで人 |
| 前提と未確認 | 3 節の設定は、評価が文面から起こして動かした (eslint-plugin-check-file 3.3.2 と ESLint 9.39.5。改名した admin に当てて 0 件、止めるべき 16 通りのうち `.test` 以外の 15 通りが止まり、通すべき 10 通りは通った。`.test` は今回足した blocklist の行で止まる)。`unicorn/filename-case` を `.tsx` も kebab にすると、改名前は admin 28・web 28 件、改名後 0 件。作り手自身は動かしていない。`eslint-plugin-check-file` の 2 規則は公開 repo (解説 14 の 7 節) が同じ目的で使っている。`filename-blocklist` の書き方 (単独の名前だけを当てる glob) は実装で確かめる。`__feature__` の印を含む雛形には lint を掛けず (展開後に掛ける)、`check:templates-layout` だけが印のまま当たる |

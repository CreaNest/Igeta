---
id: test-frontend-react-lint
title: テスト仕様 — frontend の見た目を絞る ESLint の react の設定 (規則 F1〜F11・掛ける file・書き起こし)
type: design
kind: test-spec
context: frontend
arc42: 10
id_prefix: TST
status: draft
canonical: true
owners: [eng]
created: 2026-11-09
depends_on: [adr-0030-frontend-logic-out-of-ui]
relates_to: [test-frontend-logic-out-of-ui, test-frontend-lint-rollout, test-frontend-zustand-store, test-frontend-existing-violations, test-frontend-file-naming, test-frontend-naming-enforcement]
---

# テスト仕様 — frontend の見た目を絞る ESLint の react の設定

> **TL;DR**: ADR-0030 の決定 6 と ADR-0032 の決定 7 を、`@igeta/eslint-config` の `react` の設定の規則 F1〜F11・掛ける file の表・base との束ね方・セレクタの書き起こし・テストで固定する。
> - 仕組みは標準の規則 (`no-restricted-imports`・`no-restricted-syntax`・`no-restricted-globals`) と eslint-plugin-react-hooks だけ。自作の規則は作らない
> - F1〜F9 は評価で書き起こして動かした (止めると書いた 46 件が全部止まり、普通の書き方への誤検知は 2 つ。2 節の末尾)。F8・F9 の置き場・F5 と F10 は、評価が文面から起こした設定で動かした結果。作り手自身は動かしていないので、実装の fixture (TST-101) で確かめ直す。F11 (名前の形。07) と、07 の改名に合わせた F2 の import の形は未実測。既存の違反と緩める設定は検査仕様 06

## 関連

| 区分 | 文書 | 対応 ID |
|---|---|---|
| 上流 (depends_on) | [ADR-0030](../../../../person/decisions/proposed/0030-frontend-logic-out-of-ui.md) 決定 6 | ADR-0030 |
| 関連 | [01 feature の木と規則 P1〜P8](./01-logic-out-of-ui.md) / [03 配り方と実装の割り方](./03-lint-rollout.md) / [05 store](./05-zustand-store.md) (F10 は ADR-0032 の決定 7。0032 を見送るなら F10 の行を外す) / [06 既存の違反](./06-existing-violations.md) / [07 ファイルの名前](./07-file-naming.md)・[08 名前の検査](./08-naming-enforcement.md) (F11 は ADR-0033 の決定 6。0033 を見送るなら F11 の行を外す) | P・Z・N |
| 下流 | `library/eslint-config/react.js` と fixture | TST-* |

## 0. 規則

| # | 規則 | 仕組み | 実測 |
|---|---|---|---|
| F1 | feature の見た目が `react` から import できるのは `useId`・`Fragment`・`Suspense`・`memo` と型だけ | `@typescript-eslint/no-restricted-imports` の `allowImportNames` と `allowTypeImports` | 済 |
| F2 | 呼べる hook は、Screen が `use…Screen` だけ、components が `useId` だけ。`X.useY()` の形と class component は不可。Screen が import できる application は自分の画面の hook (`use-<feature>-screen`。副概念フォルダ 1 段の `use-<feature>-<副概念>-screen` を含む) だけ、components は application を import しない | `no-restricted-syntax` (呼び出し側) と `no-restricted-imports` の `patterns` | 済 (import の regex は 07 の名前と副概念フォルダで評価が起こして実測。3 節) |
| F3 | feature の見た目は domain を型でだけ import する。zod と `infrastructure/` は import しない | `@typescript-eslint/no-restricted-imports` の `allowTypeImports` | 済 |
| F4 | 見た目に手順を書かない。(a) `await` (b) JSX の属性の中の、本体が `{}` の関数 (c) 関数の中の、本体が `{}` の関数 (d) 一覧にした global 10 個: `fetch`・`XMLHttpRequest`・`window`・`globalThis`・`document`・`navigator`・`localStorage`・`sessionStorage`・`setTimeout`・`setInterval`。`.then`・`.catch`・`.finally` は base の規則が落とす | `no-restricted-syntax` (a〜c)、`no-restricted-globals` (d) | 済 |
| F5 | feature の application に `.tsx` を置かない (hook は JSX を返さない)。`react` から `createElement`・`cloneElement` を import しない。hook の 2 規則 (`rules-of-hooks`・`exhaustive-deps`) は `src` 全体に掛ける | `no-restricted-syntax` の `Program`、`no-restricted-imports`、eslint-plugin-react-hooks | 済 |
| F6 | `@tanstack/react-query` を import できるのは `application/` の下だけ | `no-restricted-imports` の `paths` | 済 |
| F7 | domain は React・npm を使わない (ESLint ではなく dependency-cruiser の 1・5 番) | 既存 | 済 |
| F8 | 3 状態を手で出し分けない。止めるのは、`.state` か分割代入した `state` と `loading`・`error`・`ready` の比較、`.state` の `switch` の `case` | `no-restricted-syntax` | 済 |
| F9 | `shared/presentation` と `app/` が `react` から import できる物を一覧に絞る (状態の hook は入れない。一覧は 3 節)。feature の直下は 4 層・`test-support/`・`index.ts` だけ、`presentation/` の下は `screen/`・`components/` だけ | F1 と同じ仕組み、`no-restricted-syntax` の `Program` | 済 (hook でない物を一覧に足した形は未) |
| F10 | zustand を import できるのは `application/store/` の下だけ。store は shared の作る口 (`createAppStore`) で作り、`create`・`createStore` を直接 import できるのは `shared/application/store/create-app-store.ts` だけ。store のファイルに `await` を書かず、`infrastructure/` と `@tanstack/react-query` を import しない。`zustand/traditional` はどこでも import しない (中身は検査仕様 05 の 4 節) | `no-restricted-imports` の `paths`・`patterns`・`importNames`、`no-restricted-syntax` | 済 (評価が文面から起こした設定で) |
| F11 | ファイルの名前の形 (検査仕様 07 の N1〜N4): ファイル名とフォルダ名は kebab-case、名前は `-` を含む (概念 + 役割)、`use` で始まる関数の export は `use-` のファイルだけ、役割だけの語 (`screen`・`views`・`types`・`utils` など) を単独の名前にしない、テストは `.spec` だけ (`*.test.ts(x)` を置かない) | `unicorn/filename-case`、`eslint-plugin-check-file` (`filename-naming-convention`・`folder-naming-convention`・`filename-blocklist`)、`no-restricted-syntax`。名前と export の照合と spec の隣接は `igeta-check-layout` に足す案 | 未 (設定案は 08 の 3 節) |

F8 は、業務の値が同じ語 (`ready` など) を使うと当たるので、その値の項目名は `state` 以外にする。web で `form` の `onSubmit` を使うときの `preventDefault()` は、feature の部品には書けない (F4 の (b)(c))。`shared/presentation` の部品に包む。今の雛形は `type="button"` の押下で送るので、その部品はまだ足さない。

## 1. 掛ける file

「テスト」= `*.spec.ts(x)` と `test-support/` の下 (`*.test.ts(x)` は F11 が止める。base の対象の定義には残る)。path は雛形の根から。

| 規則 | 掛ける file | 除く | 補足 |
|---|---|---|---|
| F1・F3・F4・F8 | `src/features/*/presentation/**` | テスト (F4 の `await` だけで admin 35 件・web 32 件が当たる) | shared/presentation は含まない (`SaveErrorBanner` は shared/domain の関数を値で読む)。F3 の domain は `@/features/*/domain/*` と `@/shared/domain/*` の両方 |
| F2 (Screen) | `src/features/*/presentation/screen/**` | テスト (Screen のテストは `ApiProvider` を import する) | 禁じる application は、feature の `use-<feature>-screen` と副概念フォルダ 1 段の `use-<feature>-<副概念>-screen` を除いた全部 (副概念フォルダの form の hook・`store/`・`query-keys`・`messages` を含む) と `@/shared/application/**` |
| F2 (components) | `src/features/*/presentation/components/**` | テスト | 禁じる application は feature と shared の全部 |
| F5 (`.tsx`) | `src/features/*/application/**/*.tsx` | テスト (wrapper に JSX を書く `*.spec.tsx`) | `shared/application/api-provider.tsx` (Provider) は shared なので対象外 |
| F5 (`createElement`) | `src/features/*/application/**` | テスト | — |
| F5 (hook の 2 規則) | `src/**` | 無し | テストにも掛ける |
| F6 | `src/**` | `**/application/**` とテスト | Provider は shared/application に置く (04)。`app/app-providers.tsx` は対象のまま |
| F9 (許可リスト) | `src/shared/presentation/**`、`src/app/**` | テスト | — |
| F9 (feature の直下) | `src/features/*/**` | `src/features/*/{presentation,application,domain,infrastructure,test-support}/**` と `src/features/*/index.ts` | 当たった file ごとに 1 件 |
| F9 (presentation の下) | `src/features/*/presentation/**` | `src/features/*/presentation/{screen,components}/**` | 同上 |
| F10 (import の場所) | `src/**` | `**/application/store/**` とテスト | `zustand/traditional` は除かずに全部で止める |
| F10 (store の中) | `src/**/application/store/**` | テスト。`create`・`createStore` の禁止は `shared/application/store/create-app-store.ts` も除く | F5 の glob と重なるので 1 つの object に束ねる |
| F11 (名前の形) | `src/**` (フォルダも) | `index.ts`・`main.tsx` (`-` の規則だけ)。hook の export の規則は `**/use-*.ts(x)`・`**/*-provider.tsx`・`**/*-store.ts` を除く | 08 の 3 節の設定案。`unicorn/filename-case` は base の `.tsx` の object を上書きする |

## 2. 置き場と束ね方

- 置き場は `library/eslint-config/react.js` (`index.js` は 137 行で、足すと 150 行を超える。react.js が 150 行を超えるなら `react/` に割る)。公開の口は `@igeta/eslint-config/react` 1 つで、`package.json` の `exports`・`files` と型 (`react.d.ts`) を足す。react.js が base の options を `index.js` から読むので、`index.js` から再 export しない (循環 import になる)
- 使い方は `export default [...base, ...tests, ...react]`。有効にする hook の規則は 2 つだけ (束は使わない)
- 同じ rule id の設定は、file の glob ごとに 1 つの object にまとめる。flat config は同じ rule id を後勝ちで丸ごと置き換える (F を 1 行 1 object で足すと、Screen の `useState` が 0 件になった。実測)
- base と同じ rule id (`no-restricted-imports`・`no-restricted-syntax`) には、base の options (`../../` の禁止・boolean の引数・真偽値の名前) を足し直す (足さないと同じファイルで 5 件が 1 件に減った。実測)。base は options を export する
- 誤検知 (実測): F4 (c) は、`map` の中を本体 `{}` で書いて JSX を返すだけの関数と、要素に触る ref の関数にも当たる。前者は式で書き、後者は shared/presentation の部品に包む
- ある glob だけを除く規則 (F11 の hook の export など) は、除く glob を同じ object の `ignores` に書かない (その file で同じ rule id の F4・F8 も消える)。glob ごとに写しの object を置く (例: `**/use-*.ts` 用の object は hook の export の selector だけを外し、F4・F8 の selector は書き直す)

## 3. 書き起こし (評価で動かした形)

```text
F2 Screen       CallExpression[callee.name=/^use([A-Z0-9]|$)/]:not([callee.name=/^use[A-Z].*Screen$/])
F2 components   CallExpression[callee.name=/^use([A-Z0-9]|$)/]:not([callee.name=/^useId$/])
F2 共通         CallExpression[callee.property.name=/^use([A-Z0-9]|$)/]
F2 共通         :matches(ClassDeclaration, ClassExpression)
F2 Screen の import (patterns の regex)   ^@/(features/[^/]+/application/(?!(?:[a-z0-9-]+/)?use-[a-z0-9-]+-screen$)|shared/application/)
F4 (a)          AwaitExpression
F4 (b)          JSXAttribute :matches(ArrowFunctionExpression, FunctionExpression)[body.type='BlockStatement']
F4 (c)          :function :function[body.type='BlockStatement']
F8              BinaryExpression[left.property.name='state'][right.value=/^(loading|error|ready)$/]   (左右を入れ替えた形も)
F8              BinaryExpression[left.name='state'][right.value=/^(loading|error|ready)$/]            (左右を入れ替えた形も)
F8              SwitchStatement[discriminant.property.name='state'] > SwitchCase
F5・F9 (置き場) Program   (glob は 1 節。当たった file ごとに 1 件)
```

- F2 の Screen の import は `regex` で書く。許すのは `application/` 直下と副概念フォルダ 1 段 (`(?:[a-z0-9-]+/)?`) の `use-<feature>-…-screen` だけ。副概念フォルダを許さない形 (`(?!use-[a-z0-9-]+-screen$)`) だと 2 画面目の Screen が `application/detail/use-<feature>-detail-screen` を import できず落ちる (評価の実測)。上の形は評価が起こして実測: detail の画面の hook は通り、detail の入力欄の hook・`store/`・`query-keys`・`messages`・`@/shared/application/` は止まる (fixture 5 本)。F5・F6・F10・dependency-cruiser・置き場の検査は副概念フォルダのままで通る (変更不要、実測)。`group` で書くなら 1 回目の評価で効いた `['@/features/*/application/*', '!@/features/*/application/use-*-screen']` の形 (直下のファイルの否定は効く。フォルダの否定は親が先に除かれて効かない、実測)。`store/` の下は `*` が跨がないので、`regex` の方が漏れが無い
- F1・F9 の許可リストは、一覧に無い名前を hook でなくても落とす。hook でない物も一覧に書く。feature の見た目 = `useId`・`Fragment`・`Suspense`・`memo`。shared/presentation = `useRef`・`useEffect`・`useLayoutEffect`・`useCallback`・`useMemo`・`useId`・`useContext`・`createContext`・`memo`・`forwardRef`・`Fragment`・`Suspense`。app = `useMemo`・`useSyncExternalStore`・`Fragment`・`Suspense`・`lazy`・`StrictMode`。型は `allowTypeImports` で全部通す
- F4 (d) の 10 個は代表で、網羅ではない。一覧に無い global は人が見る (検査仕様 01 の 3 節)

## 4. テストケース一覧

| ID | 層 | 対象 | 前提 (Given) | 操作 (When) | 期待結果 (Then) | 対応 |
|---|---|---|---|---|---|---|
| TST-101 | 単体 | `react` の設定 | 規則ごとの clean と dirty の fixture (`src/features/x/presentation/…` の形の path に置く) | `npm test -w library/eslint-config` | clean は 0 件、dirty は規則ごとに 1 件以上 | F1〜F6・F8〜F11 |
| TST-102 | 単体 | 束ね方 | base・tests・react を全部足した設定 | 見た目の dirty を lint | F の違反と base の違反の両方が出る | 2 節 |
| TST-103 | 単体 | 公開の口 | 版 0.3.0 の package | `@igeta/eslint-config/react` を import | 読めて、型がある | 2 節 |

## 5. 否定テスト (必須)

| ID | 観点 | ケース | 期待結果 |
|---|---|---|---|
| TST-301 | F1 状態を戻す | Screen に `useState` を足す | 落ちる (F1・F2) |
| TST-302 | F1 別の入口 | 別名 (`useState as useLocal`)、名前空間 (`import * as R`)、default import と分割代入、一覧に無い hook (`useSyncExternalStore`・`use`・`useInsertionEffect`)、class component | 全部落ちる (F1・F2) |
| TST-303 | F2 react 以外の hook | 部品が npm の状態の hook (`useAtom`)、shared の自作 hook、画面の hook を呼ぶ。Screen が他 feature の取得の hook や `useSWR` を 2 本目に呼ぶ | 落ちる (F2) |
| TST-304 | F2 import の path | Screen が `application/use-…-list`・`application/…-messages`・`application/store/…`・`@/shared/application/…` を import する。相対の `../../application/…`・`../../domain/…` で import する | 落ちる (前者は F2、後者は base の `../../` の禁止)。Screen の `application/use-…-screen` は通る |
| TST-305 | F3 検証を見た目で | Form が `validate__Feature__Form` を値で import する。部品が `@/shared/domain/field-parse` の関数を値で import する | 落ちる (型の import は通る) |
| TST-306 | F4 通信と待ち | Row に `await fetch(...)`。`window.fetch`・`XMLHttpRequest`・`navigator.sendBeacon`。`.catch(...).finally(...)` | 落ちる (F4 の (a)(d) と base の規則。dependency-cruiser の 4 番は import の向きだけを見るので、ここでは落ちない) |
| TST-307 | F4 手順を属性に | `onClick={() => { a(); b(); }}`、関数で包んだ形、条件で選ぶ形、`form` の `onSubmit` に `preventDefault()` と送信を並べた形 | 落ちる (F4 (b)(c)) |
| TST-308 | F4 手順を本体に | 部品の中に `function submit() { … }` や `const handle = () => { … }` を書く。子の関数に本体 `{}` で計算を書く | 落ちる (F4 (c)) |
| TST-309 | F4 描画中の副作用 | 部品が `document.title`・`localStorage`・`setTimeout` に触る | 落ちる (F4 (d)) |
| TST-310 | F5 hook が JSX を返す | `features/x/application/use-x-dialog.tsx` を置く。`.ts` で `react` から `createElement` を import する | 落ちる (F5)。`.ts` に JSX を書いた場合は規則ではなく構文エラーで止まる |
| TST-311 | F5 hook の規則 | 部品が条件の後で `useId` を呼ぶ。application の hook が deps を漏らす | 落ちる |
| TST-312 | F6 query を外で | Screen・`app/`・infrastructure が `@tanstack/react-query` を import する | 落ちる |
| TST-313 | F8 3 状態の手書き | Screen と部品で、`if (x.state === 'loading')`、`switch (x.state)`、分割代入した `state` の比較 | 落ちる |
| TST-314 | F9 置き場と一覧 | `shared/presentation` に `useState` を持つ部品。`app/` に `useState` を持つ画面。`features/x/widgets/` や `presentation/widgets/` を作る | 落ちる |
| TST-315 | base が消える | 見た目のファイルに boolean の引数、`is` で始まらない真偽値、`../../` の import を書く | base の 3 規則が落ちる |
| TST-316 | 誤検知 | `useId` を使う部品、domain の型だけの import、`() => onClose(id)`、`memo` で包んで `export const` にした部品、`Fragment`、業務の値の `state` を `shipped` と比べる、Provider で包むテスト、shared/presentation の `memo`・`createContext`、app の `Suspense`・`lazy` | 落ちない |

F10 の否定テストは検査仕様 05 の 6 節に置く (fixture の置き場は同じ)。

## 6. トレーサビリティ

| 確認 | 結果 |
|---|---|
| ADR との対応 | ADR-0030 決定 6 = F1〜F9 と 2・3 節 / ADR-0033 決定 6 = F11 (中身は 07・08) / ADR-0032 決定 7 = F10 / ADR-0030 の TL;DR の「機械で止める範囲」= 0 節、「止まらない書き方」= 検査仕様 01 の 3 節 |
| テストの置き場 | `library/eslint-config/test/` の fixture と `config.test.js`。`ci.yml` の `check` job (「library の自己テストと lint」) で全 PR に走る |
| 機械で確かめないもの | 検査仕様 01 の 3 節の「人が見る」の列 |
| 前提 | 実測は評価が行った (ESLint 9.39.5・typescript-eslint 8.72.0・eslint-plugin-react-hooks 7.1.1)。作り手自身は 1 つも動かしていない。F8・F9 の置き場・F5 と F10 は、評価が文面から起こした設定での結果で、実装が同じ設定になることは TST-101 で確かめる。許可リストに hook でない物を足した形は、作り手は動かしていない (TST-316 で確かめる)。未実測: web の直した後の姿に当てた結果 |

---
id: test-frontend-existing-violations
title: テスト仕様 — frontend の雛形に lint を入れるときの既存の違反 (件数・緩める設定 3 つ・コードの直し方)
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
relates_to: [test-frontend-react-lint, test-frontend-lint-rollout, test-frontend-logic-out-of-ui, test-frontend-file-naming]
---

# テスト仕様 — frontend の雛形に lint を入れるときの既存の違反

> **TL;DR**: 今の `@igeta/eslint-config` 0.2.0 (base と tests) を展開後の雛形の `src` に当てると、admin 249 件・web 229 件 (14 規則) が出る。`react` の設定で緩めるのは 3 つで、33 件が消える。残り (admin 216 件・web 196 件) はコードを直し、lint を入れる PR で 0 件にする。
> - `eslint-disable` で先送りしない。雛形の検査は `--no-inline-config` で掛けるので、書いても効かない
> - hook の 2 規則を足すと、さらに admin 3 件・web 2 件が出る。これもコードを直す

## 関連

| 区分 | 文書 | 対応 ID |
|---|---|---|
| 上流 (depends_on) | [ADR-0030](../../../../person/decisions/proposed/0030-frontend-logic-out-of-ui.md) 決定 6 | ADR-0030 |
| 関連 | [02 ESLint の react の設定](./02-react-lint.md) (束ね方) / [03 配り方と実装の割り方](./03-lint-rollout.md) (R3・R4、PR 1・2) / [01 feature の木](./01-logic-out-of-ui.md) | F・R・P |
| 下流 | `library/eslint-config/react.js` (緩める 3 つ)・`templates/frontend/{admin,web}` のコード | TST-* |

## 0. 規則

| # | 規則 |
|---|---|
| V1 | 緩める設定は 1 節の 3 つだけで、`react` の設定に入れる (PR 1)。緩めるときは、base の同じ規則の他の options を書き直してから緩める (検査仕様 02 の 2 節) |
| V2 | 残りはコードを直す。lint を入れる PR (PR 2) の時点で、展開後の `src` が 0 件になる |
| V3 | 件数は、展開と登録の後の `src` で数える (印のまま当てると 48 件多い) |
| V4 | 雛形の検査の lint は `--no-inline-config` を付けて掛ける。違反を `eslint-disable` で隠せない |

## 1. 緩める 3 つ (V1)

| 緩める物 | 掛ける file | 消える件数 (admin・web とも) | 緩めない範囲 |
|---|---|---|---|
| PascalCase の関数名と変数名 (React の部品、`memo` で包んで `export const` にした部品、Context) | `**/*.tsx` | 22 (関数名 21、変数名 1 = `shared/application/hooks/api.tsx` (改名後 `api-provider.tsx`) の `ApiContext`) | `.ts` の PascalCase の関数名と変数名。`app/routes.test.ts` (改名後 `app-routes.spec.ts`) の `Alpha`・`Beta` (2 件) はコードを直す |
| `Props` で終わる型名 | 全体 | 10 | ほかの略語 |
| 真偽値の項目名 | `**/infrastructure/*-dto.ts` (改名前は `dto.ts`。glob は改名後の形で書く) | 1 (API の項目 `truncated`) | dto の外の真偽値の名前 (model と部品は `isTruncated` に直す)。dto の中の変数と引数の名前 |

関数名だけを緩めると 21 件しか消えず、`ApiContext` と、直した後の `memo` で包んだ Row の変数名が残る (実測)。そのため変数名も緩める。33 件 = 関数名だけの実測 32 件に、変数名の 1 件を足した数。

## 2. 件数と直し方 (V2・V3)

| rule id | admin | web | 設定で消える | コードの直し方 |
|---|---|---|---|---|
| `jsdoc/require-jsdoc` | 63 | 60 | 0 | 公開する関数と型に 1〜2 行の JSDoc を付ける |
| `max-len` | 31 | 28 | 0 | 行を割る。印を長い名前に置き換えても 120 字に収まるように書く (下の注) |
| `id-length` | 28 | 27 | 0 | `c`・`s`・`go` などを語にする |
| `@typescript-eslint/consistent-type-assertions` | 27 | 19 | 0 | 型ガードにする。テスト用は `shared/test-support` に集める。任意の型への言い換え 3 件 (`create-api.ts` の応答の本文、`field-parse.ts`、`fake-api.ts`) は型ガードでは書けないので、書き方を PR 2 で決める (候補: `any` を返す境界に頼る、型述語) |
| `@typescript-eslint/naming-convention` | 24 | 24 | 22 | 残る 2 件 (`app/routes.test.ts` の変数 `Alpha`・`Beta`) を camelCase にする |
| `vitest/max-expects` | 23 | 23 | 0 | テストを割る |
| `no-restricted-syntax` | 17 | 17 | 1 | 真偽値の名前 (残り 11 件) を `is`・`has` などで始める。boolean の引数 5 件は確認の答えで、`confirmed`・`cancelled` の union にする |
| `unicorn/prevent-abbreviations` | 16 | 12 | 10 | 残り (admin 6・web 2) を語にする |
| `import/extensions` | 7 | 7 | 0 | `test-support/__feature__.fixtures.ts` を `__feature__-fixtures.ts` に改名する (07 の名前。`.fixtures` が拡張子と読まれる) |
| `@typescript-eslint/no-magic-numbers` | 5 | 4 | 0 | 名前付きの定数にする |
| `max-lines-per-function` | 3 | 3 | 0 | 関数を割る (Screen は検査仕様 01 の P1 で縮む) |
| `promise/prefer-await-to-then` | 2 | 2 | 0 | `await` にする (Screen の 1 件は P1 で消える。`hooks/resource.ts` の 1 件は検査仕様 03 の注 1) |
| `max-params` | 2 | 2 | 0 | オブジェクトの引数にする |
| `no-nested-ternary` | 1 | 1 | 0 | 空・該当なし・表の入れ子。検査仕様 01 の P6 で消える |
| 計 (14 規則) | 249 | 229 | 33 | 残り: admin 216・web 196 |
| `react-hooks/exhaustive-deps` (0.3.0 で足す) | 3 | 2 | 0 | `shared/application/hooks/resource.ts` (改名後 `use-resource.ts`) の 2 件は検査仕様 03 の注 1。admin の `shared/presentation/bind-field.ts` (改名後 `use-bind-field.ts`) の 1 件は、`useCallback` に関数の呼び出しの結果を渡している形で、`useMemo` の中で作る形に直す |
| `unicorn/filename-case` (react の設定で `.tsx` も kebab-case に) | 0 | 0 | 0 | 07 の改名で 0 件のまま。改名の前に当てると PascalCase の `.tsx` が全部落ちる |

注: 雛形の検査は固定の名前 `order-lines` (11 字) で展開する。名前が長いと行長の違反が増える (24 字の名前で 31 件が 66 件になった。実測)。検査は 11 字でしか掛からないので、長い名前での行長は人が見る。

## 3. テストケース一覧

| ID | 層 | 対象 | 前提 (Given) | 操作 (When) | 期待結果 (Then) | 対応 |
|---|---|---|---|---|---|---|
| TST-101 | 単体 | 緩める 3 つ | fixture: 部品の関数名、`memo` で包んだ `export const` の部品名、Context の変数名、`FooProps`、dto の `truncated: boolean` | `npm test -w library/eslint-config` | 落ちない | V1 |
| TST-102 | 結合 | 既存の違反 | 展開後の admin・web の `src` | base・tests・react で lint (雛形の検査の手順) | 0 件 (今は 249 件・229 件と、hook の規則の 3 件・2 件) | V2・V3 |

## 4. 否定テスト (必須)

| ID | 観点 | ケース | 期待結果 |
|---|---|---|---|
| TST-301 | 緩めた範囲の外 | `.ts` の PascalCase の関数名と変数名、`Props` 以外の略語、dto の外の `truncated: boolean` | 落ちる |
| TST-302 | base の他の options が消える | `.tsx` で、snake_case の変数名や camelCase の型名を書く | 落ちる (緩めた object が base の他の options を書き直している) |
| TST-303 | 先送り | 展開後の `src` に違反を足し、`eslint-disable-next-line` で隠す | 雛形の検査の lint が落ちる (V4) |

## 5. トレーサビリティ

| 確認 | 結果 |
|---|---|
| ADR との対応 | ADR-0030 決定 6 (雛形に lint を足す) = V1〜V4 |
| テストの置き場 | TST-101・301・302 は `library/eslint-config/test/` (`ci.yml` の `check` job)。TST-102・303 は雛形の検査 (`templates.yml` の frontend・frontend-web の job) |
| 機械で確かめないもの | 長い名前で展開したときの行長 (2 節の注)。JSDoc の中身 |
| 前提 | 件数は ESLint 9.39.5 と 0.2.0 の設定での実測。「設定で消える」の 33 件のうち変数名の 1 件は、関数名と変数名を緩めた設定で残りが `app/routes.test.ts` の 2 件になった実測から数えた |

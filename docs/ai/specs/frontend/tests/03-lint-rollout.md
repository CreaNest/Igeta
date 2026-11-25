---
id: test-frontend-lint-rollout
title: テスト仕様 — frontend の lint の配り方・雛形の検査の手順・実装の割り方・版と移行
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
relates_to: [test-frontend-logic-out-of-ui, test-frontend-react-lint, test-frontend-tanstack-query, test-frontend-zustand-store, test-frontend-existing-violations, test-frontend-file-naming]
---

# テスト仕様 — frontend の lint の配り方・雛形の検査の手順・実装の割り方・版と移行

> **TL;DR**: ADR-0030 の決定 6・7 を、規則 R1〜R5 で固定する。`@igeta/eslint-config` 0.3.0 を npm 公開なしで雛形と利用 repo に入れる道、雛形の検査に足す lint の手順、実装の PR の順、Igeta の版と移行の案内。
> - 入れ方は 1 つ: `npm pack` の tgz を土台の `vendor/` に同梱し、`file:` で入れる。雛形の検査 (`npm ci`) と利用 repo で同じになる
> - PR の順は、文書 → 前提 #49 → 1 (eslint-config) → 2 (雛形 2 種) → 3 (取得の置き換え。ADR-0031) と 4 (zustand。ADR-0032)。3 と 4 は互いを待たない

## 関連

| 区分 | 文書 | 対応 ID |
|---|---|---|
| 上流 (depends_on) | [ADR-0030](../../../../person/decisions/proposed/0030-frontend-logic-out-of-ui.md) 決定 6・7 | ADR-0030 |
| 関連 | [01 feature の木](./01-logic-out-of-ui.md) / [02 ESLint の react の設定](./02-react-lint.md) / [04 取得の置き換え](./04-tanstack-query.md) / [05 画面より長く生きる状態](./05-zustand-store.md) / [06 既存の違反](./06-existing-violations.md) | P・F・Q・Z・V |
| 下流 | `src/checks/templatesSteps.ts` とそのテスト・`templates/frontend/{admin,web}` の `package.json` と `vendor/`・README | TST-* |

## 0. 規則

| # | 規則 |
|---|---|
| R1 | `@igeta/eslint-config` は npm に公開していない (時期は ADR-0012 で未決)。公開までは、`npm pack` で作った tgz を各変種の土台に `vendor/igeta-eslint-config-<版>.tgz` として同梱し、`package.json` には `file:vendor/igeta-eslint-config-<版>.tgz` と書く |
| R2 | 次の 3 つが一致する: `library/eslint-config` の `files` の中身、同梱した tgz の中身 (バイト一致)、lockfile が持つ `@igeta/eslint-config` の integrity (= tgz の sha512)。版を上げる PR は tgz を作り直し、lockfile を直し、古い tgz を同じ PR で消す |
| R3 | 雛形の検査の lint は、画面の 2 変種 (`frontend`・`frontend-web`) だけに掛ける。展開と登録の後の `src` に、`eslint --max-warnings 0 --no-inline-config` で掛ける |
| R4 | lint を入れる PR は、その時点の全ファイルで違反 0 にする。`eslint-disable` で先送りしない (R3 の `--no-inline-config` で、書いても効かない)。止まるのは行の中の指定だけで、雛形の `eslint.config.js` に `ignores` や規則の off を足す形は人が見る |
| R5 | 土台が変わる PR を含む Igeta の版は、README の「破壊的変更」に、土台の足す・替える・消すファイルを書く |

## 1. 配り方 (R1・R2)

| 場面 | 入り方 |
|---|---|
| 雛形の検査 (admin) | 土台の写し (`TemplatesCheck` の `cpSync`。除くのは `node_modules`・`dist`・`target`・1 単位・README だけ) に `vendor/` も入り、`npm ci` が lockfile の `file:vendor/…tgz` を解決する。検査に新しいオプションは足さない |
| 雛形の検査 (web) | 同じ。web は今 `npm install` で入れている (`templatesSteps.ts`)。`npm ci` に戻すのは #49 の側の扱い |
| 利用 repo | 土台を写すと `vendor/`・`package.json`・lockfile が一緒に来る。雛形の中の path は `apps/<app>/frontend/<変種>/` の中の path と同じなので、`file:` の相対 path はそのまま通る。Igeta 自体は今と同じく tag の git 依存で入り、`templates/` は配る物 (`files`) に入っている |
| Igeta の workspace | `library/persistence/package.json` の `@igeta/eslint-config` を 0.3.0 に上げ、root の `package-lock.json` を直す (上げないと root の `npm ci` が registry を見に行き、E404 で落ちる) |
| 公開した後 | `file:vendor/…tgz` を版の番号に替え、`vendor/` の tgz と R2 の検査を消す (雛形と利用 repo で、1 行と 1 ファイル) |

R2 の一致を機械で見る理由 (実測): tgz の中身を変えて同じ名前で置き、lockfile を据え置くと、空の cache では `EINTEGRITY` で落ちるが、元の tgz が入った cache では通って古い中身が入る。雛形の CI (`templates.yml`) は lockfile の hash を鍵に npm の cache を持ち、`library/**` だけの変更では起動しない。そこで R2 の検査 (TST-103) は、install をせずにファイルを比べる形にし、全 PR で走る `ci.yml` の job に置く。

DB 層ライブラリの検査の計画 (tasks の 02: `npm pack` の tgz を `file:` で入れ、lockfile を使わずに `npm install`) と同じ「tgz を `file:` で入れる」道。違いは 2 つで、tgz を検査の時に作らず同梱することと、lockfile を使うこと。理由: 検査と利用 repo が同じ入れ方になり、admin の `npm ci` を保てる。DB 層ライブラリをこの形に揃えるかは、その後続 PR で決める。

## 2. 実装の分け方 (順に。1 行 = 1 PR)

| # | 中身 | 確かめ方 | 前提 |
|---|---|---|---|
| 文書 | ADR-0030〜0033、検査仕様 01〜08、解説 14、ADR-0014 の Status の 1 行と shared の検査仕様 11 の L6 (0033 が改める旨)、生成索引 (索引の生成は 2 回回す) を 1 本で main に入れる。#49 には混ぜない | `ci.yml` の全 step | なし |
| 0 | 既存の PR #49: web の雛形を main に入れる (web は今 #49 にしか無い)。#49 の CI は docs:lint 5 件で落ちているので、#49 の中で直す | #49 の CI | — |
| 1 | `library/eslint-config` 0.3.0: `react.js`・`react.d.ts`、`package.json` (version・`exports` の `./react`・`files`・依存に eslint-plugin-react-hooks 7.1.1)、base の options の export、緩める 3 つ (06)、名前の形の規則 F11 (08 の 3 節の設定案。`eslint-plugin-check-file` 3.3.2 を dependencies に足す)、fixture、CHANGELOG (新規)。`check-layout.js` の数え方 (08 の 3 節の定義: `use-` を除いた後、先頭に付く祖先のフォルダ名が無くなるまで近い祖先から繰り返し除く)。`library/persistence/package.json` の pin と root の `package-lock.json` (check-file の分も入る。tgz と各変種の lockfile は PR 2 で) | 02 の TST 全部 (F10 の fixture は、PR 4 の行の条件で 0.3.0 に入れる場合だけ)、06 の TST-101・301・302、この文書の TST-105 | なし (#49 を待たない) |
| 2 | 雛形 2 種 (ADR-0030)。順: README の木と解剖図 (07 の N7) を直す → 全ファイルを 07・08 の名前に改名 (テストは `.spec`。追随する物: `.dependency-cruiser.cjs` のテストの正規表現、`vite.config.ts` の `setupFiles` (`vitest-setup.ts`) と `include` (`*.spec`)、`main.tsx` の import 先 (`app-router`)、`src/generators/TemplateRegistration.ts` の登録先 (`src/app/routes.ts` → `app-routes.ts`) と `src/checks/TemplatesCheck.test.ts`、先頭 1 行のコメント) → tgz の同梱・`eslint.config.js`・`lint` の script (`eslint --max-warnings 0 src`。`--no-inline-config` は雛形の検査の手順にだけ付け、script には付けない。eslint は 9.39 系で、peer は `^9.39.0`) → `Resource` の型を `shared/domain/resource-types.ts` へ移し、`resource-view`・`text-field` を足す → 画面と入力欄の hook を足し、Screen と部品を props だけにする → `use-resource.ts` を直す (注 1) → 残りの違反を 06 のとおり直す → `templatesSteps.ts` に lint の手順を足し、R2 の検査を `src/checks/` のテストとして足す → root の `package.json` の版 (0.7.0) と README の「破壊的変更」 | 01 の TST 全部、06 の TST-102・303、この文書の TST-101〜104・106、`check-templates` の全変種 | 0 と 1 |
| 3 | 取得の置き換え (ADR-0031)。中身は 04 | 04 の TST 全部、`check-templates` | 2 と、ADR-0031 の承認 |
| 4 | zustand (ADR-0032)。`@igeta/eslint-config` に F10 と fixture (承認が PR 1 の merge より前なら PR 1 の 0.3.0 に入れる。後なら 0.4.0 にして R2 のとおり tgz を作り直す)。雛形 2 種に、依存 (zustand の 5 系)・`shared/application/store/create-app-store.ts` とテスト・`test-support/vitest-setup.ts` の初期化・README の木と「状態の置き場」の表と、store の書き方の短い見本 (20 行ほど) | 05 の TST 全部、`check-templates` の全変種 | 2 と、ADR-0032 の承認。3 を待たない |

- 注 1 (`shared/application/use-resource.ts` (旧 `hooks/resource.ts`) と hook の 2 規則): lint は PR 2 で入り、このファイルは PR 3 まで残る (ADR-0031 を見送れば、そのまま残る)。hook の 2 規則の既存の違反は admin 3 件・web 2 件で、うち 2 件がこのファイル (取得の関数が deps に無い・deps の配列の展開)。直し方: `useResource(key, load)` にする。`key` は文字列 (型で縛る)。`load` は `Api` を受ける関数で、hook が effect の中で最新の `load` を ref に入れる (`use-bind-field.ts` (旧 `bind-field.ts`) が今している持ち方)。取得の effect の deps は `api`・`key`・読み直しの回数の 3 つで、展開は無い。`load` を ref に入れる effect は、取得の effect より前に宣言する (後に宣言すると、鍵が変わったときに前の関数で取りに行く。今のテストは全部通るので気付けない。実測)。描画の中で ref に書く形にはしない。鍵が変わると新しい関数で取り直すことを TST-106 で見る。呼び出し側に `useCallback` の決まりを持たせない。持たせる形は、付け忘れると取得が回り続け、lint も型検査も止めない (実測で約 36 秒でメモリ不足)。規則に当たらない根拠: 規則の説明 (react.dev) の例は ref を effect の中で読み deps に書いていない。`bind-field.ts` の同じ持ち方と、effect の中で読まない「読み直しの回数」は、今の実測で規則に当たっていない。残る admin の 1 件 (`use-bind-field.ts`) は 06 の 2 節
- 注 2 (README の木): 各 PR は `templates/frontend/README.md` の木と書き方の決まりを、その PR の後の実体に合わせる。PR 2 = 07 の名前 (全部)・解剖図・`vendor/` の tgz・`eslint.config.js`・`resource-view`・`text-field`・`shared/domain/resource-types.ts`・「入力欄は shared の部品を使う」。PR 3 = `use-resource.ts` の 2 行を消し、`query-provider`・`use-query-resource`・`app-providers.tsx` の行を直す。PR 4 = `shared/application/store/create-app-store.ts` の行と「状態の置き場」の節を足す
- 注 3 (手順の期待値): `templatesSteps.test.ts` は、画面の 2 変種の並びに `eslint` を足す (`dependency-cruiser` の後、`vite build` の前)。hono・nestjs の並びは変えない (backend に lint が入らないことの確認になる)
- 注 4 (merge の条件): どの PR も、`ci` と `templates` の全 job が緑になってから merge する (`templates` は必須チェックにしていないので、手で確かめる)。PR 2 は admin と web を同じ PR に入れる (片方だけ直すと README の「共通の形」が嘘になる)。評価は PR ごとに設計と code のレビューに回す

## 3. 版と移行 (R5)

| 版 | 変わる物 | 既存の repo がすること |
|---|---|---|
| `@igeta/eslint-config` 0.3.0 (minor) | `./react` の口が増える。base と tests の規則は変えない | base だけを使う repo は何もしない |
| Igeta 0.7.0 (PR 2 を含む版) | 土台: 全ファイルが 07 の名前になる (`hooks/` は無くなる)。足す: `vendor/` の tgz・`eslint.config.js`・`shared/domain/resource-types.ts`・`resource-view`・`text-field`。中身が替わる: `use-resource.ts`・`use-mutation-flow.ts`・`confirm-dialog`・`count-label`・`package.json`。1 単位: ファイル名が全部変わり、部品の props が変わる | 古い土台のまま新しい 1 単位を `igeta expand` で展開すると、無い部品の import で型検査が落ちる。先に土台の差分を写すか、`.igeta-version` で旧版に留まる。土台を替えた app の既存の feature は、替わった名前 (`isSaving` など)・確認の答えの型・`useResource` の呼び方 (`(key, load)` になる) に合わせて直す。名前の規則 (07) は新しい雛形から。既存の feature は改名しなくても動くが、`react` の設定を入れると 1 語の名前が落ちるので、改名するか、名前の規則の object を外す。`igeta expand` の登録先が `src/app/app-routes.ts` に変わるので、古い土台の app は `routes.ts` をその名前に改名してから展開する (1 本だけで済む) |
| PR 3 を含む版 (0.7.0 に入らなければ 0.8.0) | 土台に足す: `shared/application/query-provider.tsx`・`use-query-resource.ts`・`test-support/test-providers.tsx`。消す: `use-resource.ts`。替わる: `app/app-providers.tsx`・`package.json` | 同じ。`useResource` を使う既存の feature は、`Resource` の形が同じなので、取得の hook 1 本の書き換えで移る |
| PR 4 を含む版 (0.7.0 に入らなければ、その次の版。破壊的変更は無い) | 土台に足す: `shared/application/store/create-app-store.ts`・`package.json` の zustand。替わる: `test-support/vitest-setup.ts` | 何もしなくてよい (1 単位は store を import しないので、古い土台にも新しい 1 単位を展開できる)。store を使い始める app が、土台の差分を写す |
| `@igeta/eslint-config` 0.4.0 (F10 を 0.3.0 に入れなかった場合だけ) | F10 が増える。R2 のとおり、`vendor/` の tgz と各変種の lockfile を 0.4.0 にし、`library/persistence` の pin と root の `package-lock.json` も上げる | `react` の設定を使う repo は、tgz と `file:` の行を差し替える。zustand を使っていなければ、新しく落ちる物は無い |

admin と web で中身が同じファイルは今 18 本 (テストを除いた数。テストを入れると 32 本。評価の実測) で、この変更で増える。写しを package に出すかは別の ADR で扱う (`api-error` は admin と web で中身が違うので、同じ物に数えない)。

## 4. テストケース一覧

| ID | 層 | 対象 | 前提 (Given) | 操作 (When) | 期待結果 (Then) | 対応 |
|---|---|---|---|---|---|---|
| TST-101 | 結合 | 雛形の lint | 展開と登録の後の admin・web | `igeta check-templates --variant frontend` と `frontend-web` | `eslint` の手順が走り、違反 0・警告 0 | R3・R4 |
| TST-102 | 単体 | 手順の表 | `planSteps` | 画面の 2 変種と、hono・nestjs の並びを読む | 画面は `eslint` が `dependency-cruiser` の後にあり、引数に `--no-inline-config` がある。hono・nestjs は今の並びのまま | R3 |
| TST-103 | 単体 | 同梱の tgz と lockfile | `templates/frontend/*/vendor/` と各変種の lockfile | install をせずに、tgz を展開して `library/eslint-config` の `files` と比べ、tgz の sha512 を lockfile の integrity と比べる | 3 つが一致し、版が同じ。tgz は変種ごとに 1 つ | R2 |
| TST-104 | 結合 | 雛形の install | 一時 dir に admin の土台を写す (雛形の検査の最初の手順) | `npm ci` | 通る (`@igeta/eslint-config` を registry に取りに行かない) | R1 |
| TST-105 | 結合 | workspace | Igeta の root | `npm ci` と `npm run test:library` | 通る | R1 |
| TST-106 | 単体 | `useResource` (注 1 の直し) | 鍵 `detail:1` で読めた後 | 鍵を `detail:2` に、取得の関数も 2 を取る物に替える | 2 を取りに行き、2 を出す (ref に入れる effect を後に宣言した実装は、ここで 1 を出して落ちる) | 注 1 |

## 5. 否定テスト (必須)

| ID | 観点 | ケース | 期待結果 |
|---|---|---|---|
| TST-301 | 雛形に違反を足す | 展開後の Screen に `useState` を足して検査する | `eslint` の手順が落ちる。ほかの手順は続けて走る (install だけが打ち切り) |
| TST-302 | tgz を作り直さない | `library/eslint-config/react.js` だけを変える | TST-103 が落ちる (`library/**` だけの PR でも走る) |
| TST-303 | lockfile を据え置く | tgz の中身を変えて同じ名前で置き、lockfile を直さない | TST-103 が落ちる (cache に古い tgz があっても落ちる) |
| TST-304 | 古い tgz を残す | `vendor/` に 0.2.0 と 0.3.0 の 2 つを置く | TST-103 が落ちる |
| TST-305 | pin を上げない | `library/persistence` の pin を 0.2.0 のままにする | root の `npm ci` が E404 で落ちる |
| TST-306 | backend に lint | hono の手順に `eslint` を足す | TST-102 が落ちる |

## 6. トレーサビリティ

| 確認 | 結果 |
|---|---|
| ADR との対応 | ADR-0030 決定 6 = R3・R4 / 決定 7 = R1・R2 / 「効く所」の版 = R5 |
| テストの置き場と走る job | TST-102・103 = `src/checks/` のテスト (`ci.yml` の `check` job の「検査コードの自己テスト」。全 PR で走り、npm の cache を持たない)。TST-105 = 同じ job の `npm ci` と「library の自己テストと lint」。TST-101・104・106 = `templates.yml` の frontend・frontend-web の job (106 は雛形の `use-resource.spec.ts`。雛形か検査を変えた PR で走る。R2 を守ると tgz が変わるので、library だけの変更でも起動する) |
| 根拠にした実装 | `src/checks/TemplatesCheck.ts` (一時 dir と土台の写し)・`src/checks/templatesSteps.ts` (`npm ci` と `npm install`、手順の並び)・`.github/workflows/ci.yml` と `templates.yml` (job と cache の鍵、起動の条件)・`library/persistence/package.json` (pin)・root の `package.json` (`files` に `templates`、`workspaces`) |
| 機械で確かめないもの | README の「破壊的変更」の中身 (R5)。雛形の `eslint.config.js` に足した `ignores` や規則の off (R4)。merge の前に全 job が緑であること (注 4)。PR のレビューで見る |
| 前提と未確認 | tgz を同梱して `npm ci` が通ることは TST-104 で確かめる (R2 の検査があるので、npm の cache の有無は結果を変えない)。注 1 の直した形は、評価が文面から起こした形で動かした (作り手は動かしていない。PR 2 で hook の 2 規則と今のテストを通す)。未実測: Linux で作った tgz が同じ bytes になるか、雛形全体を 0 件にする通し、`check-templates` の通し。eslint-plugin-react-hooks 7.1.1 は評価の実測で使われた版。npm 公開の時期は未決 (ADR-0012) |

---
id: test-frontend-naming-subconcept
title: テスト仕様 — frontend の名前の広げ方 (副概念の名前・基底名の重複・役割の語の取捨・Next の決まりのファイルの例外。規則 N9〜N12)
type: design
kind: test-spec
context: frontend
arc42: 10
id_prefix: TST
status: draft
canonical: true
owners: [eng]
created: 2026-11-23
depends_on: [adr-0036-frontend-naming-subconcept-and-words]
relates_to: [test-frontend-file-naming, test-frontend-naming-enforcement, test-frontend-next-variant-tree, test-frontend-next-variant-checks]
---

# テスト仕様 — frontend の名前の広げ方

> **TL;DR**: ADR-0036 を、規則 N9〜N12・語の取捨の表・テストで固定する。ファイル名は祖先の feature か副概念のフォルダの名前で始まり、app の中で基底名を重ねない。役割の語は 11 足す (元の案件の 18 語のうち 8 語を採り 10 語を採らず、Igeta が 3 語を足す)。Next の決まりのファイルと `server.ts` は名前の形の例外。
> - N9 は CEO の判断待ち (ADR-0036 の「決めてほしいこと」)。B (緩めない) になれば N9・N10 は外し、07 の N1 のまま
> - N9・N10 は `igeta-check-layout` に足す。足すまでは人。N11・N12 は ESLint (F11 と next の設定の F16)
> - 07 の N1 と 08 の 1 節の語の表は、この PR で直した (語の正本は 08 のまま)

## 関連

| 区分 | 文書 | 対応 ID |
|---|---|---|
| 上流 (depends_on) | [ADR-0036](../../../../person/decisions/proposed/0036-frontend-naming-subconcept-and-words.md) 決定 1〜7 | ADR-0036 |
| 関連 | [07 名前](./07-file-naming.md) (N1〜N8) / [08 名前の検査](./08-naming-enforcement.md) (1 節の語の表・3 節の設定) / [09 Next の変種の木](./09-next-variant-tree.md) / [10 Next の変種の検査](./10-next-variant-checks.md) (F16・5 節の PR 6) | N・F・X |
| 下流 | `library/eslint-config/check-layout.js`・`next.js`、`templates/frontend/README.md` の名前の節 | TST-* |

## 0. 規則

| # | 規則 | 止める物 |
|---|---|---|
| N9 | feature の中のファイル名 (`use-` を除く) は、祖先のフォルダのうち feature のフォルダか副概念のフォルダの名前 + `-` で始まる。層のフォルダ (`presentation`・`screen`・`components`・`application`・`domain`・`infrastructure`・`store`・`test-support`) は概念に数えない。07 の N1 の「概念 = feature 名」はこの規則の一つの場合 | `igeta-check-layout` (足す) |
| N10 | `src/` の中で、基底名 (拡張子と `.spec` を除いた名前) が同じファイルを 2 つ置かない。例外は N11・N12 の名前 (`page`・`index`・`server` など) | `igeta-check-layout` (足す) |
| N11 | Next の決まりのファイル (`page`・`layout`・`loading`・`error`・`global-error`・`not-found`・`template`・`default`・`route` と metadata の `icon`・`apple-icon`・`opengraph-image`・`twitter-image`・`sitemap`・`robots`・`manifest`・`favicon`) は `src/app/` の中だけ。`proxy.ts`・`instrumentation.ts` は project の根か `src/` の直下だけ。`src/app/` のフォルダ名は kebab-case か Next の形 (`(group)`・`[param]`・`[...param]`・`@slot`)。決まりでないファイル (route 専用の殻) は使う layout と同じフォルダに `<segment>-<役割>` (segment = そのフォルダの名前。括弧は外す) | 10 の F16、`igeta-check-layout` (N9 を app にも当てる) |
| N12 | 名前の形 (`-` を含む) の例外は、feature 直下の `index.ts`・`server.ts` (next だけ)、`src/main.tsx` (admin・web)、N11 の決まりのファイル。feature の中のフォルダと shared には `index.ts` を置かない | 08 の 3 節の `filename-naming-convention` の除外、10 の F16 |

## 1. 役割の語の取捨 (08 の 1 節に足した物と、足さない物)

| 語 | 決めた | 層 | 理由 |
|---|---|---|---|
| `client` | 足す | presentation (next) | client の根。`screen` (server) と対で、境界が名前で読める |
| `loader` | 足す | application (next) | server の読み込み。`use-…-list` (client の取得) と別物 |
| `action` | 足す | application (next) | Server Action。`use-…-mutation` (client の書き込みの流れ) が呼ぶ |
| `guard` | 足す | shared/application (next) | 認可の門 (`session-guard`)。読み取り (`session-loader`) と別の役 |
| `env` | 足す | shared/infrastructure (next) | 必須の環境変数の読み取り (`server-env`) |
| `section` | 足す | presentation | 画面の 1 節 (部品をまとめる見た目)。一覧の語のどれとも違う |
| `card` | 足す | presentation | 1 件を札の形で描く (`row` は表の 1 行) |
| `tab` | 足す | presentation | タブ 1 枚の中身 |
| `picker` | 足す | presentation | 一覧から選ぶ部品 (`field` は 1 つの入力欄、`dialog` は確認) |
| `reducer` | 足す | domain | 状態の移り変わりの純関数。状態が多い画面で、画面の hook の中身を純関数に出す |
| `nav` | 足す | app | route 専用の移動の殻 (N11) |
| `chip` | 足さない | — | `badge` と同じ |
| `panel` | 足さない | — | `section` と同じ |
| `viewer` | 足さない | — | `section` と同じ。1 つの状態の表示は `view` |
| `editor` | 足さない | — | `form` と同じ |
| `summary` | 足さない | — | 要約の値は `model` か `rules` の純関数。見た目なら `section` |
| `context` | 足さない | — | 依存を配る物は `provider` |
| `rows` | 足さない | — | `table` と同じ |
| `parts` | 足さない | — | 意味を言わない袋の語 (`utils` と同じ) |

- 足した後の presentation の語は 10 (`screen`・`toolbar`・`form`・`table`・`row`・`client`・`section`・`card`・`tab`・`picker`)。ADR-0033 の見直しの線 (10 を超えたとき) にちょうど届く。11 個目を足す PR は、語を減らすか層を割る案を一緒に出す
- 数え方: 元の案件が足した語は 18。上の表で「足す」のうち 8 語 (`client`・`action`・`guard`・`section`・`card`・`tab`・`picker`・`reducer`) が元の案件の語、3 語 (`loader`・`env`・`nav`) は Igeta が足す語。「足さない」の 8 語に、元の案件の業務の値の表を指す 2 語 (Igeta では `model` に当たる) を加えた 10 語を採らない

## 2. 例 (`order-lines` の feature)

| ファイル | N9 | N10 |
|---|---|---|
| `presentation/components/order-lines-row.tsx` | 通る (feature 名) | — |
| `presentation/components/history/history-table.tsx` | 通る (副概念 `history`) | app の中に別の `history-table` があると落ちる |
| `presentation/components/history/table-row.tsx` | 落ちる (`table` は祖先のフォルダ名でない) | — |
| `application/detail/use-detail-screen.ts` | 通る (`use-` を除いて `detail-`) | 別の feature にも `use-detail-screen` があると落ちる。そのときは `use-order-lines-detail-screen.ts` (07 の形) |
| `domain/order-lines-reducer.ts` | 通る | — |
| `presentation/screen/screen-client.tsx` | 落ちる (`screen` は層のフォルダ) | — |

## 3. テストケース一覧

| ID | 層 | 対象 | 前提 (Given) | 操作 (When) | 期待結果 (Then) | 対応 |
|---|---|---|---|---|---|---|
| TST-101 | 単体 | N9 | 2 節の 6 本の fixture | `igeta-check-layout` | 2 節の N9 の列のとおり | N9 |
| TST-102 | 単体 | N10 | 2 つの feature に `history/history-table.tsx` | `igeta-check-layout` | 落ちる。片方を `order-lines-history-table.tsx` にすると通る | N10 |
| TST-103 | 単体 | N11 | `src/app/(admin)/[id]/page.tsx`・`src/app/(admin)/admin-nav.tsx` | ESLint (F16) と `igeta-check-layout` | 通る | N11 |
| TST-104 | 結合 | 雛形 | 展開後の admin・web・next | `check-templates` | 名前の違反 0 (今の admin・web の 1 単位は副概念を持たないので、結果は変わらない) | N9〜N12 |

## 4. 否定テスト (必須)

| ID | 観点 | ケース | 期待結果 |
|---|---|---|---|
| TST-301 | 狭い名詞 | `components/history/chart-tab.tsx` (`chart` は祖先に無い) | 落ちる (N9) |
| TST-302 | 決まりの名前を外で | `features/x/presentation/screen/layout.tsx` | 落ちる (N11) |
| TST-303 | 中のフォルダの index | `features/x/presentation/components/history/index.ts`、`shared/infrastructure/index.ts` | 落ちる (N12) |
| TST-304 | 袋の語 | `components/x-parts.tsx` | 機械は通す (`-` はある)。1 節の表に無い語なので、人が見る (07 の N8) |
| TST-305 | 誤検知 | `features/x/index.ts`・`server.ts`、`app/not-found.tsx`、`app/opengraph-image.tsx`、`app/(member)/member-nav.tsx`、`src/proxy.ts` | 落ちない |

## 5. トレーサビリティ

| 確認 | 結果 |
|---|---|
| ADR との対応 | 決定 1 = N9 / 決定 2 = N10 / 決定 3 = 実装の置き場 / 決定 4・5 = 1 節 / 決定 6 = N11・N12 / 決定 7 = N11 |
| 直した文書 | 07 の N1 (この規則への 1 文)、08 の 1 節の語の表 (11 行)、ADR-0033 の Status (2 行) |
| 実装 | 検査仕様 10 の 5 節の PR 6 (`check-layout.js` と `next.js`) |
| 前提と未確認 | どれも動かしていない。N9 は 07 の N5 の「祖先のフォルダ名を接頭辞から除く数え方」と同じ祖先の一覧を使うので、同じ関数で書ける見立て (未実測)。N10 を既存の repo に当てたときの件数は数えていない |

---
id: test-frontend-file-naming
title: テスト仕様 — frontend のファイルの名前 (概念-役割の形・hook と部品とテストの形・名前だけで層と依存が読める木)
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
relates_to: [test-frontend-logic-out-of-ui, test-frontend-react-lint, test-frontend-naming-enforcement, test-frontend-zustand-store, test-templates-layout, frontend-reference-repos]
---

# テスト仕様 — frontend のファイルの名前

> **TL;DR**: ADR-0033 を、規則 N1〜N8・feature の木・解剖図・名前だけのテストで固定する。ファイル名は `<概念>-<役割>` の kebab-case で、フォルダが無くても層と役割が読める。hook は `use-` で始まり同じ名前の hook を 1 つ出す。部品は kebab のファイル名と PascalCase の export。テストは隣に同じ基底名 + `.spec`。
> - feature 名をファイル名に含めるので、置き場の検査は `use-` と祖先のフォルダ名 (feature 名) を接頭辞に数えない。`application/` の `query/`・`state/` は要らなくなる。shared と app の名前、機械で止める形と設定案は検査仕様 08
> - 全 feature が同じ 18 の名前の組 (`index.ts` と store を除く) を使う。1 つ覚えれば他の feature も読める

## 関連

| 区分 | 文書 | 対応 ID |
|---|---|---|
| 上流 (depends_on) | [ADR-0033](../../../../person/decisions/proposed/0033-frontend-file-naming.md) 決定 1〜6 (ADR-0030 の hook の置き場と部品の決まりを前提にする) | ADR-0033 |
| 関連 | [01 feature の木](./01-logic-out-of-ui.md) / [02 ESLint の react の設定](./02-react-lint.md) (F2・F11) / [08 名前の検査](./08-naming-enforcement.md) / [05 store](./05-zustand-store.md) / [templates の木](../../shared/tests/11-templates-layout.md) (L4・L6) / [解説 14](../../../handbook/explanation/14-frontend-reference-repos.md) (7 節) | P・F・Z・L |
| 下流 | `templates/frontend/{admin,web}` の全ファイル名・README の解剖図 | TST-* |

## 0. 規則

| # | 規則 | 止める物 |
|---|---|---|
| N1 | ファイル名は `<概念>-<役割>` の kebab-case。概念 = feature 名か shared の部品の主語、役割 = そのファイルが何かを言う名詞 (08 の 1 節の語)。役割だけの名前 (`screen.ts`・`views.tsx`・`entry.tsx`・`types.ts`・`utils.ts`) と概念だけの名前は作らない。例外は公開面の `index.ts` と起動の `main.tsx` だけ。ADR-0036 が承認されたら、概念は副概念のフォルダ名でもよく、例外に next の `server.ts` と Next の決まりのファイルが加わる (検査仕様 12 の N9〜N12) | 08 (`-` の有無と禁じる語は機械、語の意味は人) |
| N2 | hook のファイルは `use-<概念>-<役割>.ts` で、同じ名前の hook を 1 つだけ export する (`use-order-lines-list.ts` → `useOrderLinesList`)。`use` で始まる関数は `use-` のファイル以外から export しない。例外は Provider とそれを読む hook の対 (`api-provider.tsx` が `ApiProvider` と `useApi` を出す) と、store とそれを読む hook の対 (`<x>-store.ts`。05) | 08 |
| N3 | 部品のファイルは kebab-case、export は同じ語の PascalCase (`order-lines-row.tsx` → `OrderLinesRow`)。1 ファイルが公開する部品は 1 つ | 08 |
| N4 | テストは対象の隣に、同じ基底名 + `.spec.ts` か `.spec.tsx`。1 本の spec は 1 つのファイルだけを裁く | 08 (隣接)、人 (裁く範囲) |
| N5 | フォルダは概念 (feature 名・shared の部品の群) か層。接頭辞を共有するファイルが 3 本になったら接頭辞をフォルダにするが、フォルダにした時にファイル名を短くしない (`line-login/line-login-screen.tsx` のまま。`line-login/screen.tsx` にも `line-login/login-screen.tsx` にもしない)。置き場の検査の接頭辞は、ファイル名から `use-` を除いた後、先頭に付く祖先のフォルダ名 + `-` が無くなるまで、近い祖先から繰り返し除いた残りの先頭の語 (feature なら `features/<x>/` の x、app なら `app`)。`application/` の本体が 7 本を超えるときは、画面ごとの副概念のフォルダに割る (`application/detail/use-<x>-detail-screen.ts`。名前はそのまま) | `igeta-check-layout` (数え方を変える。08 の 3 節)、人 |
| N6 | 層フォルダ (`presentation/`・`application/`・`domain/`・`infrastructure/`) には、その層の物だけを置く。役割の語は層と対応する (08 の 1 節)。別の層の物が混ざる形は 02 の F5・F9 と dependency-cruiser が止める | 02、dependency-cruiser |
| N7 | 全部のファイルの先頭 1 行に「何のファイルか」を書く。feature の解剖図 (2 節の図と表) を `templates/frontend/README.md` に 1 枚置く | 08 (有無)、人 (中身) |
| N8 | 語彙は 1 つ: どの feature も 1 節の名前の組 (要る物だけ) を使う。役割の語を足すとき (`views.tsx` を割って `-header.tsx` を作るときも) は、その PR の作り手が同じ PR で 08 の 1 節の語の表に行を足し、意味を 1 行書く | 人 (PR のレビューで表の行を見る) |

## 1. feature の木 (admin と web で同じ。雛形では `order-lines` が `__feature__`)

```text
features/order-lines/
  index.ts                                   公開面 (例外 1)
  presentation/
    screen/order-lines-screen.tsx            OrderLinesScreen
    components/order-lines-toolbar.tsx       OrderLinesToolbar
    components/order-lines-form.tsx          OrderLinesForm
    components/order-lines-table.tsx         OrderLinesTable (空・該当なし・表の出し分け)
    components/order-lines-row.tsx           OrderLinesRow
  application/
    use-order-lines-screen.ts                useOrderLinesScreen
    use-order-lines-form.ts                  useOrderLinesForm
    use-order-lines-list.ts                  useOrderLinesList (取得)
    use-order-lines-mutation.ts              useOrderLinesMutation
    order-lines-query-keys.ts                orderLinesQueryKeys (ADR-0031 の PR で足す)
    order-lines-messages.ts                  code → 文、印の語と色
    store/order-lines-<主語>-store.ts         要る feature だけ (ADR-0032)
  domain/
    order-lines-model.ts  order-lines-validation.ts  order-lines-rules.ts
  infrastructure/
    order-lines-endpoint.ts  order-lines-dto.ts  order-lines-mapper.ts
  test-support/order-lines-fixtures.ts
```

テストは各ファイルの隣に同じ基底名 + `.spec.tsx` (`.ts` の物は `.spec.ts`)。`application/` の本体は 6 本で、`use-` と `order-lines-` を数えない接頭辞 (`screen`・`form`・`list`・`mutation`・`query`・`messages`) に共有は無い。直下に置くのは feature 共通の物 (取得・書き込み・鍵・文言) と 1 画面目の hook、フォルダに入れるのは 2 画面目以降。2 画面目は `screen/order-lines-detail-screen.tsx` と `use-order-lines-detail-screen.ts` を対で足す。その入力欄の hook で `application/` が 8 本になったら、画面ごとの副概念のフォルダに割る (`application/detail/use-order-lines-detail-screen.ts`・`use-order-lines-detail-form.ts`。N5)。`detail/` の中で `detail-` が 3 本に並んでも、`detail` は祖先のフォルダ名なので接頭辞に数えない (08 の TST-102)。

## 2. 解剖図と、名前だけのテスト (初見の人がツリーだけで言えること)

```mermaid
flowchart LR
  I[index.ts] --> S[order-lines-screen.tsx]
  I --> UL[use-order-lines-list.ts]
  S --> US[use-order-lines-screen.ts]
  S --> T[order-lines-toolbar.tsx]
  S --> F[order-lines-form.tsx]
  S --> TB[order-lines-table.tsx] --> R[order-lines-row.tsx]
  US --> UL
  US --> UM[use-order-lines-mutation.ts]
  US --> UF[use-order-lines-form.ts] --> V[order-lines-validation.ts]
  US --> MS[order-lines-messages.ts]
  UL --> E[order-lines-endpoint.ts] --> D[order-lines-dto.ts]
  UL --> MP[order-lines-mapper.ts] --> M[order-lines-model.ts]
  UM --> E
  UM --> MP
  UM --> RU[order-lines-rules.ts] --> M
  UM --> MS
  UM --> QK[order-lines-query-keys.ts]
```

矢印は import の向き。名前で分かる範囲は「層・役割・依存の向き」。名前では分からず規則で読む範囲は、部品が hook を呼ばないこと (01 の P2)、文言は hook が props に入れること (P4)、`rules` が判断で `validation` が入力の検証であること (08 の 1 節の語の意味)。表は、木だけを渡された人が前者について言えること。

| ファイル | 層 | 役割 | 依存先 (import の向き) |
|---|---|---|---|
| `index.ts` | 公開面 | Screen・取得の hook・型を出す | screen、use-…-list、model |
| `screen/order-lines-screen.tsx` | presentation | 画面。hook を 1 本呼び、部品を並べる | use-…-screen、4 つの部品、shared の resource-view |
| `components/order-lines-toolbar.tsx` | presentation | 絞り込みと追加 (props だけ) | shared の text-field |
| `components/order-lines-form.tsx` | presentation | 登録の入力欄 (props だけ) | shared の text-field・form-error-banner |
| `components/order-lines-table.tsx` | presentation | 空・該当なし・表の出し分け | order-lines-row、shared の empty-state・count-label |
| `components/order-lines-row.tsx` | presentation | 1 行を描く | shared の status-badge |
| `use-order-lines-screen.ts` | application | 画面の状態と、部品ごとの props | use-…-list、use-…-mutation、use-…-form、messages、model、rules |
| `use-order-lines-form.ts` | application | 入力欄の値・誤り・送信 | validation |
| `use-order-lines-list.ts` | application | 一覧の取得 → `Resource` | endpoint、mapper、shared の use-query-resource |
| `use-order-lines-mutation.ts` | application | 作る・閉じる | endpoint、mapper、rules、messages、query-keys、shared の use-mutation-flow |
| `order-lines-query-keys.ts` | application | query の鍵 | 無し |
| `order-lines-messages.ts` | application | code → 文、印の語と色 | model (型)、shared/domain の api-types (型) |
| `domain/order-lines-model.ts` | domain | 型と、絞り込みの純関数 | 無し |
| `domain/order-lines-validation.ts` | domain | 入力の検証 | model、shared/domain の field-parse |
| `domain/order-lines-rules.ts` | domain | 判断の純関数 | model |
| `infrastructure/order-lines-endpoint.ts` | infrastructure | API のパスと呼び出し | dto、shared/domain の api-types |
| `infrastructure/order-lines-dto.ts` | infrastructure | API の形 (型だけ) | 無し |
| `infrastructure/order-lines-mapper.ts` | infrastructure | dto ⇄ model | dto、model、rules |
| `test-support/order-lines-fixtures.ts` | 試験 | 試験用の値 | dto、model |

向きは 1 方向: presentation → application → domain、application → infrastructure → domain。名前から読めない物 (hook の中身・props の形) は 01 の 2 節。

## 3. テストケース一覧

| ID | 層 | 対象 | 前提 (Given) | 操作 (When) | 期待結果 (Then) | 対応 |
|---|---|---|---|---|---|---|
| TST-101 | 人 | 名前だけのテスト | 1 節の木 (フォルダ名とファイル名だけ。文書は読ませない) | 初見の人が各ファイルの層・役割・依存の向きを言う | 層は 19 件とも 2 節の表と一致する。役割と向きは表と一致する (規則で読む範囲、2 節の注、は問わない) | N1〜N4 |
| TST-102 | 結合 | 語彙 | admin と web の 1 単位 | ファイル名の組を比べる | 同じ組 (1 節)。README の解剖図の節点も同じ名前 | N7・N8 |
| TST-103 | 結合 | 接頭辞をフォルダにする | `line-login-screen.tsx`・`line-login-form.tsx`・`line-login-flow.ts` が 1 つのフォルダに並ぶ | `igeta-check-layout` に従ってフォルダにする | `line-login/` の中が `line-login-screen.tsx`・`line-login-form.tsx`・`line-login-flow.ts` のまま (短くしない) で、検査が通る (祖先のフォルダ名 `line-login-` を除いた接頭辞 `screen`・`form`・`flow` に共有は無い) | N5 |

## 4. 否定テスト (必須)

| ID | 観点 | ケース | 期待結果 |
|---|---|---|---|
| TST-301 | 役割だけ | `presentation/components/views.tsx`・`application/screen.ts`・`domain/types.ts` | 落ちる (08 の F11: `-` が無く、`screen`・`views`・`types` は禁じる語) |
| TST-302 | 概念だけ | `domain/order-lines.ts` | 機械は通す (`-` はある)。役割の語が無いことは人が見る |
| TST-303 | 接頭辞をフォルダにして役割を落とす | `line-login/entry.tsx`・`line-login/views.tsx`・`line-login/screen.ts` | 落ちる (TST-301 と同じ) |
| TST-304 | 1 本の spec で 2 つを裁く | `order-lines-screen.spec.tsx` が `use-order-lines-screen` も裁く | 人が見る (08 の隣接の検査は基底名の対応だけを見る) |

## 5. トレーサビリティ

| 確認 | 結果 |
|---|---|
| ADR との対応 | ADR-0033 決定 1 = N1・N8 / 決定 2 = N2・N3 / 決定 3 = N4 / 決定 4 = N5 / 決定 5 = N6・N7 / 決定 6 = 08 の 3 節。ADR-0014 決定 4 (後半) と検査仕様 11 の L6 は ADR-0033 で改め、同じ文書の PR で 0014 の Status と 11 の L6 に 1 行ずつ書いた |
| 実装 | 03 の PR 1 (08 の設定案と `check-layout.js` の数え方) と PR 2 (全ファイルの改名、`.spec`、`.dependency-cruiser.cjs`・`vite.config.ts`・`main.tsx`・`TemplateRegistration.ts` の追随、README の解剖図、先頭 1 行) |
| 機械で確かめないもの | 語が役割を言うか (N1)、1 本の spec が 1 つを裁くか (N4)、先頭 1 行の中身 (N7)、語彙の登録 (N8) |
| 前提と未確認 | 1 節の木と 2 節の表は、評価が直した後の木を改名して作った。評価の実測: 改名した admin は tsc・vitest・depcruise を通り、名前だけのテスト (文書を読ませない初見役) は層 19/19 一致、自信 8/10 (今の雛形の名前の木は 5/10)。読めなかった 3 点 (部品が hook を呼ぶか、rules と validation の境目、toolbar と form が messages を読むか) は規則で読む範囲として 2 節の注に出した。祖先のフォルダ名を除く数え方は、改名後の木で 0 件、既存の repo の結果は不変 (08 の 3 節)。公開 repo の出典は解説 14 の 7 節 |

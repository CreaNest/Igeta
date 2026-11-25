---
id: test-frontend-next-variant-tree
title: テスト仕様 — frontend の Next の変種の木 (1 単位 2 つ・土台・server と client の受け渡し・3 状態・セッション・データと状態)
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
relates_to: [test-frontend-next-variant-checks, test-frontend-logic-out-of-ui, test-frontend-file-naming, test-frontend-naming-enforcement, test-frontend-zustand-store, test-frontend-feature-dependencies, test-frontend-naming-subconcept]
---

# テスト仕様 — frontend の Next の変種の木

> **TL;DR**: ADR-0034 の決定 1〜6・8 を、規則 X1〜X10・木・受け渡す値・テストで固定する。page は殻、screen は server で loader を await して client の根へ渡す、client の根が画面の hook を 1 本呼ぶ、書き込みは Server Action。
> - feature の中の presentation・domain・部品の決まりは admin・web と同じ (検査仕様 01 の P2・P4・P5・P8)。違うのは、読み込みが loader (server)、3 状態の読み込み中とエラーが route のファイル、infrastructure が server だけ、口が 2 つ
> - 検査 (lint・dependency-cruiser・`next build`)・Igeta の側の変更・実装の順は検査仕様 10

## 関連

| 区分 | 文書 | 対応 ID |
|---|---|---|
| 上流 (depends_on) | [ADR-0034](../../../../person/decisions/proposed/0034-frontend-next-variant.md) 決定 1〜6・8 (ADR-0030・0033 を前提にする) | ADR-0034 |
| 関連 | [10 Next の変種の検査](./10-next-variant-checks.md) (F12〜F16) / [01 feature の木](./01-logic-out-of-ui.md) (P1〜P8) / [07 名前](./07-file-naming.md) / [05 store](./05-zustand-store.md) / [11 feature 間の依存](./11-feature-dependencies.md) / [12 副概念と役割の語](./12-naming-subconcept.md) | P・N・Z・D |
| 下流 | `templates/frontend/next/`・`templates/frontend/README.md` | TST-* |

## 0. 規則

| # | 規則 | 止める物 |
|---|---|---|
| X1 | `app/**/page.tsx` は params (と searchParams) を await して、feature の `server.ts` から screen を 1 つ描くだけ。読み込み・認可・状態・表示の組み立てを持たない。複数の feature の口を並べる合成は page か layout だけがする | 10 の F15 (page が import できる物)、人 (行数と中身) |
| X2 | `presentation/screen/<x>-screen.tsx` は Server Component。`application/<x>-loader.ts` を await し、`<x>-client.tsx` に `initial` を props で渡すだけ。hook を呼ばず、loader 以外の application を import しない | 10 の F15 |
| X3 | `presentation/screen/<x>-client.tsx` は `'use client'` の client の根で、01 の P1 の Screen と同じ (`use-<x>-screen` を 1 本呼び、部品に props を渡す) | 02 の F1・F2、10 の F12 |
| X4 | `use-<x>-screen.ts` は `initial` を `useState` に写さず、毎回の props から行と表示用の値を作る (書いた後に server が描き直すと、新しい `initial` が届く) | TST-103、人 |
| X5 | `application/<x>-loader.ts` は `import 'server-only'` を持ち、門 → endpoint → mapper で model を返す。0 件は空の配列。失敗は投げる (route の `error.tsx` が出す) | 10 の F14、TST-101・102 |
| X6 | `application/<x>-action.ts` は `'use server'`。各 action は門 → 検証 (domain の純関数をもう一度) → endpoint → 読み直し (`next/cache`) の順で、結果を `ApiResult` で返し、投げない。ただし門の redirect と not-found は Next が投げて扱う物なので、action を try/catch で包んで握りつぶさない (包むなら catch の中で投げ直す)。門を通さない公開の action は、理由をファイルの先頭に書く | 10 の F13、TST-104・105・303 |
| X7 | infrastructure の全ファイル、loader、`server.ts`、shared の server の口は `import 'server-only'` を持つ。client 側 (`-client.tsx`・`use-*.ts`・`components/`) は、これらを import しない | 10 の F14、dependency-cruiser 13、`next build` |
| X8 | 口は 2 つ: `index.ts` (client でも読める型と部品)、`server.ts` (screen と server の関数)。shared と、feature の中のフォルダには `index.ts` を置かない | 11 の D1、12 の N12 |
| X9 | どの `page.tsx` も、根までの間に `loading.tsx` と `error.tsx` を持つ。根に `global-error.tsx` を置く。`error.tsx` は `retry` でやり直し、`digest` や本文を画面に出さない | `igeta-check-layout` (10 の 2 節)、TST-106 |
| X10 | store (ADR-0032) は module に 1 つずつ置く素の store のまま。client の部品も server で描かれ (prerender)、その間 module の store は要求の間で共有されるので、store に書くのはイベントの処理と effect の中だけにし、描画の中では書かない (どちらも server では走らない)。初期の値は定数で、server の値で初期化しない。`import 'client-only'` は Server Component からの import を止めるだけで、この共有は止めない | TST-110 (書く所の守り)、10 の F14 (`client-only`)、人 (描画の中で書いていないか) |

## 1. feature の 1 単位 (`src/features/__feature__/`)

`★` = admin・web に無い役割、`△` = admin・web と役割は同じで中身が違う。テストは隣に同じ基底名 + `.spec.ts(x)`。

```text
features/__feature__/
  index.ts                              公開面 (client でも読める)。型 (model) だけ
  server.ts                             ★ server だけの口。__Feature__Screen だけ
  presentation/
    screen/__feature__-screen.tsx       ★ Server Component。loader を await し、client の根へ initial
    screen/__feature__-client.tsx       ★ 'use client'。use__Feature__Screen(initial) を 1 本呼び、部品を並べる
    components/__feature__-toolbar.tsx  絞り込みと追加 (props だけ)
    components/__feature__-form.tsx     登録の入力欄 (props だけ)
    components/__feature__-table.tsx    空・該当なし・表を kind で出し分ける
    components/__feature__-row.tsx      1 行
  application/
    use-__feature__-screen.ts           △ 画面の状態と部品ごとの props。initial から作る (X4)
    use-__feature__-form.ts             入力欄の値・誤り・送信
    use-__feature__-mutation.ts         △ action を shared の use-mutation-flow で呼ぶ (確認・送信中・二重防止・通知)
    __feature__-loader.ts               ★ server-only。門 → endpoint → mapper → model の配列
    __feature__-action.ts               ★ 'use server'。作る・閉じる
    __feature__-messages.ts             code → 文、印の語と色
  domain/
    __feature__-model.ts  __feature__-validation.ts  __feature__-rules.ts
  infrastructure/                       △ 全部 server-only
    __feature__-endpoint.ts  __feature__-dto.ts  __feature__-mapper.ts
  test-support/__feature__-fixtures.ts
```

- `application/` の本体は 6 本。`use-` と `__feature__-` を除いた接頭辞 (`screen`・`form`・`mutation`・`loader`・`action`・`messages`) に共有は無い。`presentation/screen/` は 2 本
- admin・web の `use-__feature__-list.ts` (取得の hook) は無い。読みは loader が持つ。`query-keys` も無い (TanStack Query を土台に入れない。ADR-0034 決定 6)
- model は server から client へ渡すので、class の実体と関数を持たない (React が渡せる値だけ)

## 2. route の 1 単位と app の土台

```text
src/
  app/
    layout.tsx           根。html・body・globals.css。Provider は無い (足すときは app-providers.tsx)
    page.tsx             / の入口。shared の empty-state で「画面がまだない」を出す
    loading.tsx          shared の loading-view
    error.tsx            'use client'。shared の error-view と retry
    global-error.tsx     'use client'。html と body を自分で持つ
    not-found.tsx        見つかりません (入口へ戻る案内)
    globals.css          色の token の正本 (Next は global の CSS を layout からしか読めない)
    __feature__/         route の 1 単位 (URL は /<feature>)
      page.tsx           X1。server.ts の __Feature__Screen を描くだけ
      loading.tsx        shared の loading-view (読み込みの対象の語を渡す)
      error.tsx          'use client'。shared の error-view と retry
  features/__feature__/  1 節
  shared/                3 節
next.config.ts  vitest.config.ts  tsconfig.json  package.json  package-lock.json  .dependency-cruiser.cjs  eslint.config.js
```

- route 専用の殻 (ナビ・サイドの帯) は雛形に置かない。置くときは使う layout と同じフォルダに `<segment>-nav.tsx` (12 の N11)
- `proxy.ts` (旧 `middleware.ts`) と `instrumentation.ts` は置かない。認可は loader と action の門が持つ (ADR-0034 の捨てた案)

## 3. shared の土台

| 層 | ファイル | 中身 |
|---|---|---|
| domain | `api-types.ts`・`api-error.ts`・`field-parse.ts`・`date-calc.ts` | admin・web と同じ (08 の 2 節の名前) |
| domain | `session-types.ts` ★ | `Session` = 匿名か、署名済み (`userId`・`roles`) |
| domain | `session-rules.ts` ★ | `hasRole(session, role)` (純関数) |
| application | `session-loader.ts` ★ | server-only。`loadSession`。cookie の token → backend に問い合わせて `Session`。token が無ければ匿名、backend に届かなければ投げる (匿名にしない) |
| application | `session-guard.ts` ★ | server-only。門 `requireSession`。匿名は login の path へ redirect、役割が無ければ not-found。署名済みの `Session` を返す |
| application | `use-mutation-flow.ts` △ | 確認 → 送信中 → 二重防止 → 通知。読み直しの関数は受けない (action が server で読み直させる) |
| infrastructure | `create-api.ts` △ | server-only。backend の URL と token を中で読んで `Api` を作る (呼び出し側は引数を渡さない) |
| infrastructure | `session-cookie-storage.ts` ★ | server-only。token の cookie の読み・書き・消し (書き・消しはログインの feature の action が呼ぶ。役割の語は 08 の `storage`) |
| infrastructure | `server-env.ts` ★ | server-only。必須の環境変数を読み、無ければ起動で投げる (既定値を持たない。役割の語 `env` は 08 に足した) |
| presentation | `ui/state/`・`ui/control/`・`ui/label/` | web と同じ部品の組から `resource-view` を除く (client 側で読む feature を足すときに戻す) |
| test-support | `fake-api.ts`・`vitest-setup.ts` | admin・web と同じ。`server-only` は vitest で空の module に差し替える (10 の 3 節) |
| application/store | `create-app-store.ts` | ADR-0032 が承認されたときだけ。`import 'client-only'` を足す |

- ログインの画面と手順は土台に無い。足す app が 1 単位から feature を作り (名前は app が決める)、cookie は `session-cookie-storage.ts` を通して書く。他の feature はその feature を import しない
- 門の login の path は `session-guard.ts` の定数 1 つ (雛形は `/login`。ログインの feature を足すまでは 404)

## 4. 受け渡す値

| 渡す所 | 値 | 形 |
|---|---|---|
| page → screen | route の params | 文字列の props (await 済み) |
| screen → client の根 | `initial` | model の配列 (loader の戻り値そのまま) |
| client の根 → 画面の hook | `initial` | そのまま |
| 画面の hook → 部品 | 01 の 2 節の表と同じ (`banner`・`toolbar`・`form`・`table`・`onClose`・`confirm`) | ただし `Resource` で包まない (読み込み中とエラーは route が出す) |
| 書き込みの hook → action | 検証済みの値 | 引数 |
| action → 書き込みの hook | `ApiResult` | 成功か、失敗の `ApiError` (投げない。本番では投げた本文が client に届かない) |

## 5. 3 状態の分担

| 状態 | 最初の読み込み | 書き込み | client 側の読み (足した feature だけ) |
|---|---|---|---|
| 読み込み中 | route の `loading.tsx` | 送信中の印 (`use-mutation-flow`) | `ResourceView` (ADR-0031) |
| エラー | route の `error.tsx` (`retry`) | 保存失敗の知らせ | `ResourceView` |
| 空 | `<x>-table` の `kind` | — | `<x>-table` の `kind` |

02 の F8 (3 状態を手で出し分けない) はそのまま掛ける。

## 6. データと状態の置き場 (ADR-0032 の図を Next に当てる)

| 問い | はい → 置き場 |
|---|---|
| サーバーに正本がある | loader (読み) と action (書き)。client 側で読むときだけ TanStack Query (ADR-0031) |
| URL を開き直しても同じに見せたい | URL (searchParams は page が受けて screen に渡す) |
| その画面か入力欄を閉じたら消えてよい | 画面の hook・入力欄の hook |
| どれでもない | zustand の store (client だけ。X10) |

## 7. テストケース一覧

| ID | 層 | 対象 | 前提 (Given) | 操作 (When) | 期待結果 (Then) | 対応 |
|---|---|---|---|---|---|---|
| TST-101 | 単体 | loader | 偽の API に 2 件、署名済みの session | 呼ぶ | model の配列 2 件。0 件なら空の配列 | X5 |
| TST-102 | 単体 | loader | API が失敗を返す | 呼ぶ | 投げる (空の配列にしない) | X5 |
| TST-103 | 単体 | `use-<x>-screen` | `initial` 2 件で描いた後 | `initial` を 3 件にして描き直す | 行が 3 件になる | X4 |
| TST-104 | 単体 | action | 匿名の session | 作る | backend を呼ばず、門で止まる | X6 |
| TST-105 | 単体 | action | 名称が空 | 作る | backend を呼ばず、検証の失敗を `ApiResult` で返す | X6 |
| TST-106 | 結合 | route の境界 | 展開と登録の後の `src/app` | `igeta-check-layout` | 全部の `page.tsx` が根までに `loading.tsx` と `error.tsx` を持ち、根に `global-error.tsx` がある | X9 |
| TST-107 | 単体 | screen | 偽の loader | screen の関数を await して戻り値の要素を見る | client の根に `initial` を渡している (描かない。Vitest は async の Server Component を描けない) | X2 |
| TST-108 | 単体 | `session-loader` | token が無い / backend が失敗 | 呼ぶ | 匿名 / 投げる | 3 節 |
| TST-109 | 結合 | client の根と部品 | 01 の TST-101〜109 を `initial` で起こす | 同じ操作 | 同じ結果 | X3 |
| TST-110 | 単体 | store の書く所 | store を読む client の根 | `react-dom/server` の `renderToString` で 2 回描く (別の `initial`) | 2 回とも、描いた後の store の値が初期の値のまま (描画の中で書く実装はここで落ちる) | X10 |

## 8. 否定テスト (必須)

| ID | 観点 | ケース | 期待結果 |
|---|---|---|---|
| TST-301 | client から server | `<x>-client.tsx` か `use-<x>-screen.ts` が `<x>-loader` か infrastructure を import する | dependency-cruiser 13 と `next build` で落ちる |
| TST-302 | page が太る | page が loader を呼ぶ、`features/<x>/application` を import する | 10 の F15 で落ちる |
| TST-303 | 門の無い action | action が門を呼ばず、先頭に理由も無い | 人 (機械で止める案は 10 の 5 節の未決) |
| TST-304 | 写した状態 | `use-<x>-screen` が `useState(initial)` にする | TST-103 が落ちる |
| TST-305 | 境界の抜け | `app/x/page.tsx` に、根までの `error.tsx` が無い | TST-106 が落ちる |

## 9. トレーサビリティ

| 確認 | 結果 |
|---|---|
| ADR との対応 | 決定 1 = 2 節と README の選び方 / 決定 2 = X1〜X4 / 決定 3 = X7・X8 / 決定 4 = X9・5 節 / 決定 5 = X6・3 節 / 決定 6 = X4・X10・6 節 / 決定 8 = 1・2 節。決定 7 は検査仕様 10 |
| 元にした物 | 先に試した構成の設計 (page は殻・screen は server・client の根・2 つの口・セッションを shared へ)。その構成に固有の語は抜いた |
| 前提と未確認 | どれも動かしていない。版は Next 16.3 以上 (`retry` は 16.2 で `unstable_retry` として入り、16.3 で安定。16.0〜16.1 には無い)。出典 (取得 2026-11-23): `error.js` の文書 <https://nextjs.org/docs/app/api-reference/file-conventions/error> (`error.tsx` は client で `retry` を受ける・本番の server のエラーは本文が隠れ `digest` が付く)、<https://nextjs.org/docs/app/guides/upgrading/version-16> (params は await する)、<https://nextjs.org/docs/app/guides/testing/vitest> (Vitest は async の Server Component を描けない)、<https://nextjs.org/docs/app/getting-started/server-and-client-components> (client の部品も HTML の prerender に使われる)、<https://zustand.docs.pmnd.rs/learn/guides/nextjs> (server は要求を同時に扱うので store を要求の間で共有しない)。TST-107・TST-110 の書き方、`next/cache` の読み直しの関数の選び方 (`refresh` か `revalidatePath`)、`server-only` の vitest での差し替え方は、実装の PR で確かめる |

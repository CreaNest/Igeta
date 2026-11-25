---
id: adr-0034-frontend-next-variant
title: ADR-0034 Next.js (App Router) の frontend の変種 templates/frontend/next を足す — page は殻、screen は server、client の根が画面の hook を 1 本呼ぶ
type: adr
kind: adr
arc42: 9
status: proposed
canonical: true
owners: [eng]
created: 2026-11-23
proposed: 2026-11-23
awaiting: CEO
depends_on: [adr-0030-frontend-logic-out-of-ui, adr-0033-frontend-file-naming]
relates_to: [adr-0014-templates-tree, adr-0031-frontend-fetch-with-tanstack-query, adr-0032-frontend-long-lived-state-with-zustand, adr-0035-frontend-feature-dependencies, adr-0036-frontend-naming-subconcept-and-words]
---

# ADR-0034: Next.js (App Router) の frontend の変種 templates/frontend/next を足す — page は殻、screen は server、client の根が画面の hook を 1 本呼ぶ

> **TL;DR**: `templates/frontend/next/` を admin・web と並ぶ 3 つ目の変種として足す。選ぶのは、最初の HTML に中身が要る・server だけが持つ秘密で読む・書き込みを Server Action で受ける、のどれかに当たる app だけ。web (PR #49) は Vite の SPA のまま残し、Next に替えない。
> - 形: `app/**/page.tsx` は params を受けて feature の screen を 1 つ描く殻。screen (Server Component) は loader を await して client の根 (`-client.tsx`) に値を渡すだけ。client の根は ADR-0030 の Screen と同じく画面の hook を 1 本呼ぶ。書き込みは `application/<x>-action.ts`。feature の口は `index.ts` (client でも読める) と `server.ts` (server だけ) の 2 つ
> - ADR-0030 が Next を捨てた理由 (backend が別の service で、server 側の機能を使わない) は admin と web には今も当たる。この変種は server 側の機能を使う app のためで、0030 を覆さない。ADR-0030・0033 に依る (どちらかを見送ると、この ADR は書き直す)。0031・0032 とは独立

```mermaid
flowchart LR
  subgraph APP["app/ (route の殻)"]
    PG["page.tsx<br/>params を受けて screen を描く"]
    LE["loading.tsx・error.tsx<br/>読み込み中とエラー"]
  end
  subgraph F["features/〈x〉"]
    SC["screen/〈x〉-screen.tsx ★<br/>Server Component"]
    CL["screen/〈x〉-client.tsx ★<br/>client の根"]
    HK["application/use-〈x〉-screen.ts<br/>画面の hook (ADR-0030)"]
    LD["application/〈x〉-loader.ts ★<br/>server だけ"]
    AC["application/〈x〉-action.ts ★<br/>Server Action"]
    IN["infrastructure<br/>server だけ"]
  end
  SH["shared/application<br/>セッションの読み取りと門 ★"]
  PG -->|"server.ts から描く"| SC
  LE -->|"待つ間とエラーで代わりに出る"| PG
  SC -->|"await して値を渡す"| LD
  SC -->|"initial を props で渡す"| CL
  CL -->|"1 本だけ呼ぶ"| HK
  HK -->|"書き込みを呼ぶ"| AC
  LD -->|"読む"| IN
  AC -->|"書く"| IN
  LD -->|"門を通る"| SH
  AC -->|"門を通る"| SH
```

図の読み方: 矢印は「import して使う」向きで、線の語がすること (loading・error から page への矢印だけは import でなく、Next が page を包む向き)。★ = この変種で足す役割。印なし = admin・web と同じ役割。部品 (`components/`) は図から省いた (ADR-0030 のまま、props だけで描く)。

## 関連

- **上流 (depends_on)**: ADR-0030 (4 層・画面の hook 1 本・部品は hook を呼ばない・lint の設定) / ADR-0033 (`<概念>-<役割>` の名前。`-client`・`-loader`・`-action` はこの形の役割の語)
- **並ぶ物**: ADR-0035 (feature 間の依存の許可リストと shared の基準。3 変種に効く) / ADR-0036 (副概念の名前・役割の語・Next の決まりのファイルの名前) / ADR-0014 (`templates/` の登録制。frontend の第 2 階層に `next` を足す)
- **下流**: ai 側の検査仕様と解説 (索引が出す) / `templates/frontend/README.md` / `library/eslint-config`

## Status

2026-11-23 提案。CEO が依頼したのは「server 側の機能を使う Next の frontend の形を、Igeta にも土台として用意する」ことと、先に試した構成への 3 つの指摘 (feature の中に ui と page を持つ・共通の置き場が無い・feature 間の依存) まで。用途の線引き・形・口・3 状態の分担・セッションの置き場・検査は、先に試した構成を一般化して開発部門が新しく決めた。CEO の判断待ち。上流の ADR-0030・0033 も判断待ち。決めてほしいことが 2 つある (下の節)。

## Decision

| 決めた | (1) 置き場と用途: `templates/frontend/next/` (写し先 `apps/<app>/frontend/next/`、検査の変種 `frontend-next`) を足す。選ぶのは、最初の HTML に中身が要る (検索・共有の表示)、server だけが持つ秘密 (backend の鍵・セッションの cookie) で画面を読む、書き込みを Server Action で受ける、のどれかに当たる app。どれにも当たらなければ web (認証の無い公開サイト) か admin (埋め込みの管理画面)。(2) 形: `app/**/page.tsx` は params を受けて feature の `server.ts` から screen を 1 つ描くだけ。`presentation/screen/<x>-screen.tsx` は Server Component で、`application/<x>-loader.ts` を await し、結果を `<x>-client.tsx` に props で渡すだけ。`<x>-client.tsx` は `'use client'` の client の根で、ADR-0030 の Screen の規則 (画面の hook を 1 本呼び、部品に props を渡す) をそのまま受ける。書き込みは `application/<x>-action.ts` (`'use server'`) に置き、client の書き込みの hook が呼ぶ。(3) 口: feature の口は `index.ts` (client でも読める物: 型と client の部品) と `server.ts` (server だけの物: screen と server の関数) の 2 つ。server だけのファイル (loader・infrastructure・`server.ts`・shared の server の口) は各ファイルが `import 'server-only'` を持つ。shared には `index.ts` の門を置かない。(4) 3 状態: 最初の読み込みの読み込み中とエラーは route の `loading.tsx`・`error.tsx` が出し (shared の `loading-view`・`error-view` を描く。やり直しは `retry`)、空は一覧の部品が出し分ける。どの `page.tsx` も、根までの間に `loading.tsx` と `error.tsx` を持つ。書き込みの失敗は今の保存失敗の知らせ。`ResourceView` は client 側で読む feature だけが使う。(5) セッション: 型と役割の判定 (純関数) は `shared/domain`、読み取りと門 (匿名は login へ、役割が無ければ not-found) は `shared/application`、cookie の読み書きは `shared/infrastructure`。ログインの画面と手順は普通の feature にし、他の feature はそれを import しない。Server Action は外から呼べる口なので、どの action も先頭で門を通る (通さない公開の action は、理由をファイルの先頭に書く)。backend に届かないときは匿名にせず失敗にする。(6) データと状態: 読みは loader、書きは action、書いた後は action が読み直させる (`next/cache`)。client の hook は受けた値を状態に写さず、毎回の props から作る。TanStack Query は土台に入れない (client 側の読みが要る feature が出たら ADR-0031 の形で足す)。zustand は ADR-0032 のまま (module に置く素の store)。client の部品も server で描かれ、その間 module の store は要求の間で共有されるので、store に書くのはイベントの処理と effect の中だけ (どちらも server では走らない) にし、描画の中で書かず、初期の値は定数にする。`import 'client-only'` も付けるが、これは Server Component からの import を止めるだけ。(7) 検査: lint は `@igeta/eslint-config` に `next` の設定を足す (server の screen だけ `await` を許す、`'use client'`・`'use server'` を置けるファイル、`server-only` が要るファイル、page が import できる物)。向きは dependency-cruiser の 12 本に「client 側は server の物を import しない」を足す。雛形の検査は `vite build` の代わりに `next build` を走らせる。(8) 1 単位は 2 つ: `src/features/__feature__/` と route の殻 `src/app/__feature__/` (page・loading・error) |
|---|---|
| なぜ | 先に試した構成 (Next の App Router の画面) では、page に読み込み・認可・表示が溜まり、画面の実体が feature の外に出ていた。セッションの読み取りのためだけに 4 つの feature がログインの feature を読んでいた。page を殻にし、screen を feature に置き、セッションを shared に置くと、この 2 つが無くなる。web (PR #49) を Next に替えない理由: web は server を持たない成果物 (`dist/index.html`) で、admin と同じ 1 単位の木を持つ。Next に替えると server の process が要り、admin と web の同じ木が割れる。client の根を `screen/` に置くのは、ADR-0030 の Screen の規則と lint (F2) がそのまま掛かるから。server の screen に `await` を許すのは、Server Component は読み込みを await する形が Next の基本で、lint の `await` の禁止の目的 (見た目に手順を書かない) は、loader を 1 回呼ぶだけの screen には当たらないから。Vitest は async の Server Component を描けない (Next の手引き <https://nextjs.org/docs/app/guides/testing/vitest>、2026-08 更新)。`retry` は 16.3 で安定したので、版は 16.3 以上にする (<https://nextjs.org/docs/app/api-reference/file-conventions/error>)。screen を数行にし、試験は loader・hook・client の根で持つ。`next build` を検査に入れるのは、server だけの module を client から読んだときに落とせるのが build だけで、型の検査も兼ねるから。ADR-0014 で退役した旧 `web-feature` (Next) は層の無い旧世代で、退役の理由 (層が無い・退役したコマンドだけが読む) はこの変種に当たらない |
| 捨てた | web を Next に替える (上の理由) / page に読み込みと認可を書く (先に試した構成の形。page が太り、画面が feature の外に出る) / client の根を `components/` に置く (先に試した構成の形。部品は hook を呼ばない決まりと食い違う) / `<form action>` と `useActionState` で送る (JS が無くても送れるが、入力欄の値を hook が持つ ADR-0030 の形と 2 通りになる) / shared に server だけの門 (`index.ts`) を置く (先に試した構成の形。`index.ts` は feature の根だけ、の決まりに例外が増え、試験が門の差し替えに頼る。ファイルごとの `server-only` で足りる) / store を要求ごとに Provider で作る (zustand の Next の手引きの形。手引きは「Next の server は複数の要求を同時に扱うので、store は要求ごとに作り、要求の間で共有しない」とする。Igeta の store は server で描く間に書かないので、共有されても中身は初期の値のまま。Provider にすると ADR-0032 の「React の外でも読める素の store」と全部の store を戻す口が next だけ別の形になる。代価: 描画の中で書く誤りがあると要求の間で値が漏れるので、試験 (検査仕様 09 の、server で 2 回描いて store が初期の値のままかを見る試験) で見る) / TanStack Query を土台に入れる (読みは loader が持ち、使い手が居ない) / `proxy.ts` (旧 `middleware.ts`) で認可する (認可の正本は loader と action の門。proxy は先回りの転送で、土台には置かない) / Pages Router |
| 効く所 | `templates/frontend/next/` (新規)、`templates/frontend/README.md` (3 種類の表と選び方)、`library/eslint-config` (`next` の設定と F11 の例外)、`src/checks/TemplatesRegistry.ts` (frontend の第 2 階層に `next`)、`src/generators/TemplateExpandModule.ts` (変種・側・1 単位 2 つ)、`src/checks/TemplatesCheck.ts`・`templatesSteps.ts` (`next build`)、`.github/workflows/templates.yml`。admin と web は変えない (feature 間の許可リストは ADR-0035)。変種を足すだけで既存の土台は変わらないので、破壊的変更ではない |
| 見直し | client 側の読みが要る feature が 2 件出たとき (TanStack Query を土台に入れる) / store に描画の中で書く誤りが実物で 1 件見つかったとき (要求ごとの Provider に替える) / Next の major が上がり、決まりのファイル・`server-only`・`retry` の扱いが変わったとき / Vitest が async の Server Component を描けるようになったとき (screen の試験を足す) / JS が無くても送れる form が要る案件が出たとき / web か admin から next へ移したい app が 2 件出たとき (web を退かせるかを決め直す) |

## 決めてほしいこと

- 変種の名前 (CEO 判断)。この ADR は `next` で書いた。admin・web は用途の名前、backend の 3 変種は技術の名前で、next は後者に倣う。用途の名前 (`fullstack` など) にする得: 第 2 階層の名前が用途で揃う。代価: 公開サイトにも認証付きの画面にも使うので、用途の 1 語に収まらない
- セッションを土台に入れるか (CEO 判断)。この ADR は「入れる」で書いた (決定 5)。得: Server Action は外から呼べる口で、門の書き方を最初から 1 つにできる。1 単位の loader と action も門を通る見本になる。代価: 認証の無い公開サイトでは、1 単位の門の 2 行を消し、理由を書く手間が要る。入れない場合は、セッションの 5 つのファイルを土台から外し、README に置き場の決まりだけを書く

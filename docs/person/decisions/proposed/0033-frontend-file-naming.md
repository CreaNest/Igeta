---
id: adr-0033-frontend-file-naming
title: ADR-0033 frontend の雛形のファイル名は「概念 + 役割」の kebab-case で、名前だけで層と依存が読めるようにする — ADR-0014 決定 4 (後半) を frontend について改める
type: adr
kind: adr
arc42: 9
status: proposed
canonical: true
owners: [eng]
created: 2026-11-10
proposed: 2026-11-10
awaiting: CEO
depends_on: [adr-0030-frontend-logic-out-of-ui]
relates_to: [adr-0014-templates-tree]
---

# ADR-0033: frontend の雛形のファイル名は「概念 + 役割」の kebab-case で、名前だけで層と依存が読めるようにする — ADR-0014 決定 4 (後半) を frontend について改める

> **TL;DR**: `templates/frontend/{admin,web}` の全ファイルを `<概念>-<役割>` の kebab-case にし、feature 名をファイル名に含める。hook は `use-` で始めて同じ名前の hook を 1 つ出し、テストは隣の `.spec`。役割の語は一覧 (検査仕様 08) から選ぶ。
> - ADR-0014 決定 4 の後半 (ファイル名にフォルダが言う名前を繰り返さない) を、frontend の雛形については「feature 名は含める」に改める (0014 は承認待ちなので、本文の Status に 1 行足す。`decision-amend` は承認済みの ADR を改めるときの物で、ここでは使わない)。置き場の検査は祖先のフォルダ名を接頭辞に数えない形に変える
> - ADR-0030 にだけ依る。この ADR を見送ると、名前は今の形 (役割だけ) のまま残り、0030 の hook は `application/query/`・`state/` のフォルダに割る (今の数え方で通る)。0031・0032 の決定は役割の言い方で書いてあり、そのまま成り立つ

```mermaid
flowchart LR
  F["use-order-lines-screen.ts"] -->|先頭| H["use-<br/>hook (export は useOrderLinesScreen 1 つ)"]
  F -->|真ん中| C["order-lines<br/>概念 (feature 名)"]
  F -->|末尾の語| R["screen<br/>役割 (一覧の語。層が決まる)"]
  F -->|拡張子| E[".ts<br/>JSX 無し (feature の .tsx は presentation だけ)"]
```

図の読み方: 名前を `-` で切ると、先頭の `use-` で hook か、真ん中で何の feature か、末尾の語で層と役割が読める。フォルダを見なくても、import を開かなくても、何に依ってよいかが分かる (役割の語ごとの依存は検査仕様 07 の表)。

## 関連

- **上流 (depends_on)**: ADR-0030 (4 層・役割ごとの hook と部品。この ADR はその役割に名前を与える)
- **改める物**: ADR-0014 決定 4 (後半)。frontend の雛形だけ。backend の雛形は 0014 のまま
- **下流**: ai 側の検査仕様 07・08 と解説 (索引が出す) / `templates/frontend/README.md` / `library/eslint-config` / `check-layout.js` / `src/generators/TemplateRegistration.ts`

## Status

2026-11-10 提案。CEO の依頼 (名前だけで層・役割・依存が分かる形にする) を受け、形と検査は開発部門が決めた。CEO の判断待ち。決めてほしいことが 1 つある (下の節)。
2026-11-23: 決定 1 の「feature の中では概念 = feature 名」と名前の形の例外は、ADR-0036 (提案) が改める (副概念のフォルダ名も概念にできる。next の `server.ts` と Next の決まりのファイルを例外に足す)。役割の語の表には 11 語を足した。副概念の名前で決定 4 の「フォルダにしても短くしない」を緩めるかは、ADR-0036 の「決めてほしいこと」で CEO にかけている。

## Decision

| 決めた | (1) ファイル名は `<概念>-<役割>` の kebab-case (`.tsx` も)。feature の中では概念 = feature 名。`-` を 1 つ以上含み、役割だけの語 (`screen.ts`・`model.ts`・`types.ts`・`hooks.ts` など) を単独の名前にしない。役割の語は一覧 (検査仕様 08 の 1 節) から選び、無い語を使う PR は同じ PR で一覧に行と 1 行の意味を足す。例外は feature 直下の `index.ts` と `main.tsx` だけ。(2) hook のファイルは `use-<概念>-<役割>.ts` で、ファイル名を camelCase にした hook を 1 つ export する。`use` で始まる関数を export してよいのは `use-` のファイルと、Provider の対の hook (`*-provider.tsx`)・store の読む hook (`*-store.ts`) だけ。部品は kebab-case のファイル名に PascalCase の export (`order-lines-row.tsx` → `OrderLinesRow`)。(3) テストは対象の隣に同じ基底名 + `.spec.ts(x)`。`*.test.ts(x)` は置かない。1 本の spec は 1 本の対象を裁く。(4) フォルダは概念 (feature 名・shared の部品の群) か層だけ。接頭辞を共有するファイルが 3 本になったら接頭辞をフォルダにするが、フォルダにした時にファイル名は短くしない (`line-login/line-login-screen.tsx` のまま)。`application/` の本体が 7 本を超えるときは、画面ごとの副概念のフォルダに割る (`application/detail/use-<x>-detail-screen.ts`)。置き場の検査 (`check-layout.js`) の接頭辞は、ファイル名から `use-` を除いた後、先頭に付く祖先のフォルダ名 + `-` が無くなるまで、近い祖先から繰り返し除いた残りの先頭の語とする。(5) shared と app のファイルも同じ形に改名する (対応表は検査仕様 08 の 2 節。`App.tsx` → `app-router.tsx`、`routes.ts` → `app-routes.ts`、`session.ts` → `local-storage.ts` など)。全ファイルの先頭 1 行に、何のファイルかを書く。(6) 機械で止める物は ESLint の `react` の設定 (kebab-case・`-` の有無・禁じる語・`.test`・hook の export の場所) と `check-layout.js` (数え方)。名前と export の照合・spec の隣接・先頭 1 行の有無・語が役割を言うかは、`igeta-check-layout` に足すまで人が見る |
|---|---|
| なぜ | 今の雛形は、ファイル名が役割だけ (`screen.tsx`・`model.ts`・`messages.ts`) で、どの feature の物かも、何に依ってよいかも、フォルダと import を開かないと分からない。名前だけを見せて層と依存を当てる試験 (10 問) を評価が行い、今の名前は 5/10、この形は 8/10 (層は 19/19)。残る 2 つは「部品が hook を呼ぶか」「`rules` と `validation` の境目」で、名前でなく規則 (ADR-0030・検査仕様 07 の表) で読む。改名した admin の雛形は tsc・vitest (24 件)・dependency-cruiser・ESLint の規則を全部通った (評価が文面から起こした形で動かした)。置き場の検査は、今の数え方だと `use-` と feature 名の共有で落ちる (改名後の木で admin 6・web 10・印のまま 4 件)。直上のフォルダ名だけを除く形でも、層フォルダの直下 (`domain/`・`infrastructure/`・`components/`・`application/` 本体) で feature 名が残って落ちる (4・8・4 件)。祖先を 1 回だけ除く形は、副概念のフォルダに 3 本入った時 (`detail` ×3) と接頭辞をフォルダにした直後 (`form` ×3) に落ちる。繰り返し除く形で 0・0・0 件、この 2 場面も通り、既存の repo (backend 3 変種・persistence・今の frontend) の結果は変わらない (評価 2 人の実測)。公開 repo のうち feature で切る 2 件 (bulletproof-react・workout-cool) が同じ形 (kebab-case・概念 + 役割・`use-`) を使っている (解説 14 の 7 節) |
| 捨てた | 役割だけの名前のまま、フォルダで読む (ADR-0014 の形。名前だけの試験で 5/10。feature をまたいで同じ名前が並び、エディタのタブと検索で区別できない) / 部品だけ PascalCase のファイル名 (cal.com の形。ファイル名の規則が 2 つになり、`check-file` の kebab-case の検査から `.tsx` を外すことになる) / `.store.ts`・`.spec.ts` のような点の接尾辞を役割に使う (`import/extensions` が拡張子と読む。点はテストの `.spec` だけに残す) / 直上のフォルダ名だけを接頭辞から除く数え方 (層フォルダの直下で feature 名が残り、4・8・4 件が落ちる) / 祖先を 1 回だけ除く数え方 (設計自身の育て方で落ちる。上の 2 場面) / 最初から画面ごとのフォルダに割る (1 画面の feature でもフォルダが 1 段増え、feature 共通の取得・書き込み・鍵・文言の置き場が別に要る) / `query/`・`state/` のフォルダを残す (役割がフォルダ名に逃げ、ファイル名だけで読めない。数え方を変えれば要らない。見送った場合の逃げ道としてだけ残す) / 名前の決定を ADR-0030 の中に置く (前の下書きの形。名前を見送ると 0030 ごと見送ることになる。0030 の決定は役割の名前で書き直し、名前はこの ADR に分けた) / フォルダにした時にファイル名を短くする (`line-login/screen.tsx`。名前だけで読めなくなり、改名の規則が 2 段になる) / `*.test.ts(x)` を残す (2 つの形が並び、`.dependency-cruiser.cjs` と `vite.config.ts` の正規表現が 2 倍になる) / 検査を足さず人のレビューだけ (今の雛形の 5 件の置き場の違反が人の目を通って入った) |
| 効く所 | `templates/frontend/admin`・`web` の全ファイル (改名と先頭 1 行)。追随する物: `.dependency-cruiser.cjs` のテストの正規表現、`vite.config.ts` の `setupFiles` と `include`、`main.tsx` の import 先、`src/generators/TemplateRegistration.ts` の登録先 (`src/app/routes.ts` → `app-routes.ts`) と `src/checks/TemplatesCheck.test.ts`、`library/eslint-config/react.js` (名前の規則を足す)、`check-layout.js` (数え方)、`templates/frontend/README.md` の木。ADR-0014 決定 4 (後半) と shared の検査仕様 11 の L6 に、frontend はこの ADR による旨を足す。既存の repo: `igeta expand` の登録先が `src/app/app-routes.ts` に変わるので、古い土台の app は `routes.ts` を改名してから展開する (1 本だけ。他の 1 単位は展開し直さなくてよい) |
| 見直し | 名前だけで読めない残り 2 つが実害 (誤った依存の PR) になったとき / 1 つの層の役割の語が 10 を超えたとき (語を減らすか層を割る) / 祖先のフォルダ名を除く数え方が、落とすべき共有を通した例が出たとき / backend の雛形にも同じ形を広げるとき (別の ADR で 0014 決定 4 を全体について改める) |

## 決めてほしいこと

- 改める範囲を frontend の雛形だけにするか (CEO 判断)。この ADR は「frontend だけ」で書いた。backend の雛形 (Hono・NestJS・Rust) は `<feature>/domain/model.ts` の形のままで、ADR-0014 決定 4 がそのまま効く。frontend だけにした時の代価: 同じ app の backend は `domain/model.ts`、frontend は `domain/x-model.ts` で名前の形が割れ、鏡の木の対応は層までになる。backend も同じ形にする場合は、3 変種の改名と `igeta expand` の鏡の path の変更が要るので、別の ADR で扱う

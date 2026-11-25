---
id: frontend-reference-repos
title: 解説 — frontend 雛形の参考にした公開 repo (feature で切る構成・責務の分け方)
type: explanation
kind: explanation
status: active
canonical: false
owners: [eng]
created: 2026-11-09
depends_on: [adr-0030-frontend-logic-out-of-ui]
relates_to: [test-frontend-logic-out-of-ui, test-frontend-zustand-store, test-frontend-file-naming]
---

# 解説 — frontend 雛形の参考にした公開 repo

> **TL;DR**: GitHub の topics・検索・trending から 19 repo を開いた (取得日 2026-11-09、star は GitHub の表示の丸め)。feature で切る構成は大半が「ui / api (hook) / model / schema」を feature の中に並べ、層の向きを ESLint か専用の検査で落とす。Igeta の現行雛形は向きの検査 (dependency-cruiser 12 本) を既に持つが、**見た目のファイルの中の状態と手順** (useState・送信の分岐) を落とす検査が無い。ここを足すのが ADR-0030。
> - 採る: 取得と書き込みを hook に出す (bulletproof-react・cal.com・workout-cool に共通)・入口の index だけを見せる (FSD の public API)・ESLint で境界を落とす (boundaries・steiger)・サーバの値の置き場は専用のライブラリ (TanStack Query。ADR-0031)・画面をまたぐ状態は小さい store に置く (zustand。6 節、ADR-0032)・ファイル名は kebab-case で概念 + 役割、hook は `use-` (bulletproof-react・workout-cool。7 節、ADR-0033)
> - どの repo もしていない物: 部品から hook を無くし、画面の hook を 1 本にする。開いた 3 件は、見た目のファイルが状態と送信の分岐を持っていた (3 節)。ここは Igeta 独自の決まり
> - 採らない: FSD の 6 層 (Igeta は backend と同じ 4 層の鏡を既に決めた)・Next.js の App Router (backend が別の service)・react-hook-form (5 節)

## 関連

| 区分 | 文書 | 対応 ID |
|---|---|---|
| 上流 (depends_on) | [ADR-0030](../../../person/decisions/proposed/0030-frontend-logic-out-of-ui.md) (「なぜ」の行が 3 節の実測を引く) | — |
| 関連 | [検査仕様 — frontend の見た目からロジックを抜く](../../specs/frontend/tests/01-logic-out-of-ui.md) / [検査仕様 — 画面より長く生きる状態を store に置く](../../specs/frontend/tests/05-zustand-store.md) / [検査仕様 — ファイルの名前](../../specs/frontend/tests/07-file-naming.md) (7 節を引く) | — |
| 下流 | (生成索引が出す) | — |

## 1. 探した入口

| 入口 | 結果 |
|---|---|
| <https://github.com/topics/vertical-slice-architecture> | 417 repo。上位 20 は .NET・Go の backend が占め、React の frontend を主にする物は無い (PlatformPlatform だけが React の SPA を持つ) |
| <https://github.com/topics/feature-sliced-design> | React + TypeScript が中心。上位は workout-cool (8.7k)・realworld-react-fsd (533) |
| <https://github.com/search?q=vertical+slice+react&type=repositories&s=stars> | 97 件。最大で 73 star。「vertical slice」は frontend では語として定着していない |
| <https://github.com/trending/typescript?since=monthly> | AI agent と動画の道具が占め、frontend の構成の参考になる repo は無い (vite・playwright のみ) |

frontend で「vertical slice」に当たる語は **feature-based / Feature-Sliced Design** で、実例はこちらの語で探した。

## 2. 開いた repo

| repo | star | 開いた所 | 分け方 (実測) | 採否 |
|---|---|---|---|---|
| [alan2207/bulletproof-react](https://github.com/alan2207/bulletproof-react) | 36.1k | `docs/project-structure.md`・`apps/react-vite/src/features/discussions/{api,components}` | feature = `api/ assets/ components/ hooks/ stores/ types/ utils/`。`api/create-discussion.ts` に zod の入力 schema・fetch・`useMutation` の hook を同居。component は取得と書き込みの hook を自分で呼び、読み込み中の分岐と先読みも持つ (3 節)。境界は `import/no-restricted-paths` (feature 間禁止・shared → features → app の一方向) | 採る: 取得と書き込みを hook に出す・ESLint で境界。採らない: component が hook を呼ぶ形 (Igeta は画面の hook 1 本)・`utils/` (袋のフォルダ)・schema と fetch の同居 (検証と通信は変わる理由が別) |
| [feature-sliced/documentation](https://github.com/feature-sliced/documentation) | 2.4k | README | layer (scope)・slice (domain)・segment (目的) の 3 軸。「同じ layer と上の layer を使えない」 | 採る: slice の公開面。採らない: 6 層 (4 層の鏡と二重になる) |
| [feature-sliced/steiger](https://github.com/feature-sliced/steiger) | 455 | README | FSD の検査器。`public-api`・`no-public-api-sidestep`・`forbidden-imports`・`segments-by-purpose` など | 採る: 公開面の迂回を落とす考え (Igeta は dependency-cruiser の 8 番で既に持つ) |
| [effozen/eslint-plugin-fsd-lint](https://github.com/effozen/eslint-plugin-fsd-lint) | 66 | topics の一覧のみ | FSD の層を ESLint で落とす plugin | 採らない: FSD 前提 |
| [yurisldk/realworld-react-fsd](https://github.com/yurisldk/realworld-react-fsd) | 533 | README・`src/pages/editor` | `app/ pages/ shared/`。page = `editor.route.ts`・`editor.loader.ts`・`editor.ui.tsx`・`actions/`。React Query 5・Zod 4・Orval (OpenAPI → client) | 採る: 役割をファイル名の接尾辞で示す・OpenAPI から client を作る。採らない: webpack |
| [Snouzy/workout-cool](https://github.com/Snouzy/workout-cool) | 8.7k | README・`src/features/workout-builder`・`hooks/`・`ui/` | feature = `actions/ hooks/ model/ schema/ types/ ui/` + `index.ts`。hooks は `use-workout-stepper.ts` など画面の手順。ただし `ui/workout-stepper.tsx` も状態・副作用・`await` を持つ (3 節) | 採る: 画面の手順 (stepper・modal の開閉) を hook に出す方向。採らない: ui に残った状態と `await` |
| [epicweb-dev/epic-stack](https://github.com/epicweb-dev/epic-stack) | 5.5k | `app/routes`・`app/utils`・`docs/decisions` 046 | route ごとの colocation。検証は `app/utils/user-validation.ts`。決定 046 で tsconfig の paths をやめ package.json の `imports` に一本化 | 採る: subpath imports の根拠。採らない: route のファイルに loader と UI を同居 |
| [TanStack/router](https://github.com/TanStack/router) | 15.3k | `examples/react/start-basic-react-query/src` | `components/ routes/ utils/`・生成の `routeTree.gen.ts` | 採らない (今は): 経路は雛形の `app/app-routes.ts` (08 の改名前は `routes.ts`) で足りる |
| [TanStack/query](https://github.com/TanStack/query) | 50.5k | README | サーバの値の取得・キャッシュ・重複の除去 | 採る: 手書きの `useResource` を置き換える (ADR-0031) |
| [calcom/cal.com](https://github.com/calcom/cal.diy) (今の名前は calcom/cal.diy) | 49.8k | `packages/features`・`packages/features/schedules/components` | feature = `components/ hooks/ lib/ repositories/ services/`。Next.js・tRPC・zod。components は開閉の状態と送信の組み立てを持つ (3 節) | 採る: 取得と書き込みを components の外に置く。採らない: components の中の状態と送信の組み立て・`lib/` (袋)・tRPC (backend が 3 言語) |
| [dubinc/dub](https://github.com/dubinc/dub.link) (今の名前は dubinc/dub.link) | 25.1k | README | `apps/web` + `packages/`。Next.js・Prisma | 採らない: 画面と API を 1 つの Next.js に持つ形 |
| [documenso/documenso](https://github.com/documenso/documenso) | 15.7k | README・`packages/` | `ui/`・`trpc/`・`lib/`・`api/` を package に分ける。React Router v7 + Hono | 採る: 見た目の部品を package (Igeta では library) に出す考え |
| [platformplatform/PlatformPlatform](https://github.com/platformplatform/PlatformPlatform) | 443 | README | `application/<system>/WebApp` + `shared-webapp`。TanStack Router・TanStack Query | 採る: 共通の部品を別の置き場に出す。backend と同じ単位で WebApp を切る |
| [davidroberto/react-redux-clean-architecture-tdd-eda-vertical-slices](https://github.com/davidroberto/react-redux-clean-architecture-tdd-eda-vertical-slices) | 73 | README | slice ごとに UI・application (use case)・domain・infrastructure。フォルダでなくファイルで層を表す | 採る: frontend にも 4 層を当てる根拠。採らない: Redux |
| [javierbrea/eslint-plugin-boundaries](https://github.com/javierbrea/eslint-plugin-boundaries) | 1.0k | README | path の pattern で要素の種類を決め、種類の間の依存を allow / disallow | 採らない (今は): 向きは dependency-cruiser が既に落とす。ファイルの中は ESLint の標準の規則で足りる |
| [orval-labs/orval](https://github.com/orval-labs/orval) | 6.6k | README | OpenAPI → fetch client・TanStack Query の hook・zod・msw の偽物 | 候補: 契約の package を作るとき (未決) |
| [hey-api/openapi-ts](https://github.com/hey-api/hey-api) (今の名前は hey-api/hey-api。openapi-ts はその中の package) | 5.6k | README | OpenAPI → SDK・zod・TanStack Query (plugin 20 本以上) | 候補: 同上 |
| [react-hook-form/react-hook-form](https://github.com/react-hook-form/react-hook-form) | 44.9k | README | フォームの状態 | 採らない: 5 節 |
| [colinhacks/zod](https://github.com/colinhacks/zod) | 44.3k | README | schema の検証 | 採らない (frontend の domain では): 5 節 |

## 3. 見た目のファイルが実際に持っている物 (3 件を開いた実測)

行番号は取得日 (2026-11-09) の既定の branch での値。

| repo | 見た目のファイル | 持っている物 |
|---|---|---|
| bulletproof-react | `features/discussions/components/discussions-list.tsx` (92 行) | hook を 3 つ呼ぶ (22〜27 行: `useSearchParams`・`useDiscussions`・`useQueryClient`)。読み込み中の分岐 (29〜35 行)。行のリンクでの先読み (63〜67 行: `prefetchQuery`) |
| bulletproof-react | `features/discussions/components/create-discussion.tsx` | `useNotifications` と `useCreateDiscussion` を呼び、成功の通知を component が渡す。送信は Form の `onSubmit` の中で `mutate` を呼ぶ |
| workout-cool | `features/workout-builder/ui/workout-stepper.tsx` (371 行) | `useState` 2 つ (64・148 行)、`useEffect` 3 つ (60・66・79 行)、`await` を持つ handler 2 つ (89〜101 行)。手順の一部は `hooks/use-workout-stepper.ts` に出ている |
| cal.com | `packages/features/schedules/components/DateOverrideInputDialog.tsx` | `useState` 4 つと `useForm`。送信の handler (109 行から) が日付の範囲を組み立てる |
| cal.com | `packages/features/schedules/components/ScheduleListItem.tsx` (179 行) | 削除の確認の開閉を `useState` で持つ (62 行)。取得と書き込みは props で受ける |

3 件に共通するのは、取得と書き込みを hook (`api/`・`hooks/`) に出すところまで。開閉の状態・送信の組み立て・読み込み中の分岐は component に残っている。「部品は hook を呼ばず、画面の hook を 1 本にする」は、開いた repo のどれもしていない。Igeta がこれを決まりにする得と代価 (入力欄の値の寿命・描き直し) は ADR-0030 の「なぜ」の行に書いた。

## 4. 共通して見えた形と、Igeta での読み替え

| 公開 repo の形 | Igeta の雛形での置き場 |
|---|---|
| `components/` / `ui/` (見た目) | `presentation/screen/`・`presentation/components/` |
| `hooks/`・`api/` の hook (取得・書き込み・画面の手順) | `application/use-<feature>-list.ts`・`use-<feature>-mutation.ts` (取得・書き込み) と `use-<feature>-screen.ts`・`use-<feature>-form.ts` (画面・入力欄)。hook だけを置く層 |
| `schema/`・`*-validation.ts` | `domain/<feature>-validation.ts` |
| `api/` の fetch・型 | `infrastructure/<feature>-endpoint.ts`・`<feature>-dto.ts`・`<feature>-mapper.ts` |
| `index.ts` (公開面) | `index.ts` |
| `shared/` の ui・lib | `shared/` の 4 層 (横断の部品は library へ出す候補) |

## 5. 採らなかった物の理由

| 物 | 理由 |
|---|---|
| FSD の 6 層 (pages・widgets・entities) | Igeta は backend の module と同じ 4 層の鏡で、展開 (`igeta expand`) と検査が path に依存する。層を足すと 2 つの軸が並ぶ |
| Next.js App Router | backend は Hono・NestJS・Rust の別の service。Next.js の server 側 (Route Handler・Server Action) を使わないなら利点が薄い。管理画面は配る側の HTML が固定名の `dist/app.js` を読む |
| react-hook-form | `register` は素の input を前提にする。管理画面 (admin) の入力欄は web components (`s-*`) で、値はプロパティから読み、確定の購読を 1 回にする部品が要るので合わない。公開サイト (web) は素の input なので使えるが、admin と web の feature を同じ形に保つために採らない。入力欄が少ない雛形では、入力欄の hook と純関数の検証で足りる |
| zod を frontend の domain に入れる | domain は npm を使わない (検査 5 番)。zod を入れるにはこの検査に例外が要る。項目ごとに誤りを集めて日本語の文で返す検証は、`shared/domain/field-parse` の純関数で既に書けている。サーバとの形の共有は zod の写しでなく、OpenAPI から作る契約の package で行う (未決) |
| msw | 偽の API (`shared/test-support/fake-api.ts`) が呼ばれた要求を残し、Screen の結合テストに足りている |

## 6. zustand を使っている repo (3 件を開いた実測)

行番号は取得日 (2026-11-09) の既定の branch での値。

| repo | store のファイル | 入れている物 | 誰が読むか |
|---|---|---|---|
| bulletproof-react | `apps/react-vite/src/components/ui/notifications/notifications-store.ts` (32 行。`create`、middleware なし) | 通知の配列と、足す・消すの action 2 つ | `notifications.tsx` (21 行) が selector なしで全体を読み、`app/provider.tsx` の 37 行目に 1 つ置かれる。feature の component が `addNotification` を呼ぶ。`lib/api-client.ts` の 27 行目は React の外から `getState()` で呼ぶ |
| workout-cool | `src/features/workout-builder/model/workout-builder.store.ts` (187 行。`create`、middleware なし) | 画面の手順 (今の段・選んだ器具と部位) と、取得した結果・読み込み中・エラー。action 14 個のうち複数が通信を `await` する (79 行目ほか) | `hooks/use-workout-stepper.ts` の 28 行目が selector なしで全体を読み、ui の部品がその hook を呼ぶ |
| cal.com | `packages/features/bookings/Booker/store.ts` (約 777 行。`zustand/traditional` の `createWithEqualityFn`) | 予約の画面の状態 (日付・月・時間枠・入力の値ほか)。URL の検索部と同期する | `BookerStoreProvider.tsx` が Context で store を配り、`useBookerStoreContext(selector)` で読む |

3 件の違いは、store に何を入れるか。bulletproof-react はサーバーに無い通知だけを入れ、取得は TanStack Query に置く。workout-cool と cal.com は、取得した結果や URL の状態まで store に入れ、store が大きい。Igeta は前者の持ち場を採り、サーバーのデータ・URL・画面で閉じる状態を先に別の置き場へ振り分ける (ADR-0032)。3 件とも見た目の component が store を直接読むが、Igeta は application の hook が読んで props で渡す (ADR-0030 の決定 3 のまま)。

zustand の公式の文書で確かめた点 (<https://github.com/pmndrs/zustand> の `docs/` と `package.json`): 版は 5 系で peer は React 18 以上。素の store は `createStore`、React からは `useStore(store, selector)` で読む。selector の結果は `Object.is` で比べ、新しい配列やオブジェクトを返す selector は `useShallow` で包む。複数の store をまとめて初期に戻すには、作る関数を包んで戻す関数を集める。`persist` の既定の保存先は localStorage で、読み込みは同期。module に置いた store を避けるよう勧めるのは、サーバーで描く場合。

## 7. ファイルの名前の出典 (検査仕様 07・08 が引く)

| repo | 名前の付け方 (実測) | Igeta での扱い |
|---|---|---|
| bulletproof-react | `docs/project-standards.md`: 「all files should be named in `kebab-case`」。`apps/react-vite/.eslintrc.cjs` で `check-file/filename-naming-convention` (`**/*.{ts,tsx}` を `KEBAB_CASE`、`ignoreMiddleExtensions: true`) と `check-file/folder-naming-convention` (`src/` の下を `KEBAB_CASE`) で止める。feature の中でもファイル名に概念を含める (`features/discussions/components/discussions-list.tsx`・`api/create-discussion.ts`) | 採る: kebab-case を機械で止める。概念 + 役割の名前 |
| workout-cool | `features/workout-builder/ui/workout-stepper.tsx`・`hooks/use-workout-stepper.ts`・`model/workout-builder.store.ts`。概念 + 役割で、hook は `use-`、store は `.store.ts` の接尾辞 | 採る: 概念 + 役割、`use-`。採らない: `.store.ts` の点の接尾辞 (`import/extensions` が拡張子と読む。`-store.ts` にする) |
| cal.com | `packages/features/bookings/Booker/store.ts`・`BookerStoreProvider.tsx`・`DateOverrideInputDialog.tsx`。部品は PascalCase のファイル名、store は概念フォルダの中で役割だけ | 採らない: PascalCase のファイル名、役割だけの名前 (フォルダが無いと読めない) |
| feature-sliced (steiger の `segments-by-purpose`) | segment は本質 (`components`・`hooks`) でなく目的 (`ui`・`api`・`model`) で名付ける。同じ一覧は `store`・`fixtures`・`validation`・`mutation` も本質の名としている | 読み替え: Igeta は層フォルダが目的で、ファイル名の役割の語 (`screen`・`model`・`endpoint`) がその中の目的を言う。`store`・`fixtures`・`validation`・`mutation` は、Igeta では層の中の役割の語として使う (steiger の「本質」の禁止は segment 名に対する物で、ファイル名には当てない) |

eslint-plugin-check-file の 2 規則は上の 1 件目がそのまま使っており、検査仕様 08 の設定案の元。`filename-blocklist` を同じ目的で使う公開 repo は見つけていない。

---
id: test-frontend-zustand-store
title: テスト仕様 — frontend の画面より長く生きる状態を zustand の store に置く (状態の置き場の表・store の置き場・規則 Z1〜Z8)
type: design
kind: test-spec
context: frontend
arc42: 10
id_prefix: TST
status: draft
canonical: true
owners: [eng]
created: 2026-11-09
depends_on: [adr-0032-frontend-long-lived-state-with-zustand]
relates_to: [test-frontend-logic-out-of-ui, test-frontend-react-lint, test-frontend-lint-rollout, test-frontend-tanstack-query, test-frontend-file-naming, frontend-reference-repos]
---

# テスト仕様 — frontend の画面より長く生きる状態を zustand の store に置く

> **TL;DR**: ADR-0032 を、状態の置き場の表・規則 Z1〜Z8・lint の規則 F10・テストで固定する。zustand (5 系) の store に置くのは、サーバーに無く、1 つの画面より長く生きるか、複数の画面・feature で共有する状態だけ。
> - 今の雛形に store へ移す状態は無い (2 節)。入れるのは依存・store を作る口・lint・テストの初期化で、見本の store は足さない
> - 実装は検査仕様 03 の PR 4。ADR-0031 (取得の置き換え) とは独立で、順は問わない

## 関連

| 区分 | 文書 | 対応 ID |
|---|---|---|
| 上流 (depends_on) | [ADR-0032](../../../../person/decisions/proposed/0032-frontend-long-lived-state-with-zustand.md) 決定 1〜8 | ADR-0032 |
| 関連 | [01 feature の木](./01-logic-out-of-ui.md) (P2・P3・P5) / [02 ESLint の react の設定](./02-react-lint.md) (F2・F10) / [03 実装の割り方](./03-lint-rollout.md) (PR 4) / [04 取得の置き換え](./04-tanstack-query.md) (Q1) / [解説 14](../../../handbook/explanation/14-frontend-reference-repos.md) (6 節) | P・F・Q |
| 下流 | `templates/frontend/{admin,web}` の `shared/application/store/`・`shared/test-support/vitest-setup.ts`・README、`library/eslint-config/react.js` | TST-* |

## 0. 規則

| # | 規則 | 止める物 |
|---|---|---|
| Z1 | store に置くのは、サーバーに無く、1 つの画面より長く生きるか、複数の画面・feature で共有する状態だけ。置き場は 1 節の表で決め、store は最後に当てる | 人 (PR のレビュー)。一部は F10 |
| Z2 | store のファイルは `features/<x>/application/store/<x>-<主語>-store.ts` (例: `order-lines-draft-store.ts`)。業務の語を知らない物は `shared/application/store/<主語>-store.ts`。名前の形は 07 の N1 (概念 + 役割。役割の語は `store`) | `igeta-check-layout`、07 の F11、名前は人 |
| Z3 | store は `shared/application/store/create-app-store.ts` の `createAppStore` で作る。この口は素の store (`createStore`) を作り、初期に戻す一覧に載せる。zustand を import できるのは `application/store/` の下だけ | F10 |
| Z4 | 読むのは application の hook で、selector を付ける。selector は store の値をそのまま返し、新しい配列やオブジェクトを作らない。複数の値をまとめて取るときは、store のファイルの読む hook の中で `useShallow` で包む (画面の hook に書くと F10 で落ちる)。feature の部品と Screen は読まない。画面をまたぐ表示は `app/` が読み、shared の部品へ props で渡す。他の feature へは `index.ts` から読む hook だけを出す | 02 の F2、F10、dependency-cruiser 8 番。selector の形は人 |
| Z5 | store に入れない物: サーバーのデータの写し、派生の値、打鍵ごとに変わる値と誤りの文 (入力欄の hook が持つ)、その画面や入力欄を閉じたら消えてよい値、DOM・関数・Promise。画面をまたいで持ち越す下書きは置けるが、置くのは確定した値 (入力欄を離れた・次へ進んだ時点) だけ。action は store に同居させ、同期で `set` だけを呼ぶ。通信は取得と書き込みの hook (`use-<x>-list.ts`・`use-<x>-mutation.ts`) に書く | F10 (`await`・infrastructure・`@tanstack/react-query` の import)。残りは人 |
| Z6 | store の値は画面を閉じても残る。store ごとに「いつ空に戻すか」を決めてファイルの先頭に書き、契機ごとにテストを 1 件持つ。`resetAllStores()` は全部の store を初期に戻す口で、テストの後に必ず呼ぶ | TST-101・103。契機の有無は人 |
| Z7 | `persist` は、使う最初の store を足す PR で決める (保存の名前・残す項目・版)。その PR で `shared/infrastructure/session.ts` (08 の改名後は `local-storage.ts`) を退かす (置き場を 2 つ並べない)。`zustand/traditional` と slices は使わない | F10 (`zustand/traditional`)、残りは人 |
| Z8 | 雛形に入れるのは、依存・作る口とそのテスト・`vitest-setup.ts` の初期化・README の表と、store のファイルと読む hook の短い見本 (README に 20 行ほど。木に実例が無いため)。見本の store のファイルは足さない | TST-104 |

## 1. 状態の置き場 (Z1)

| 状態の種類 | 雛形での例 | 置き場 | 理由 |
|---|---|---|---|
| サーバーのデータ | 一覧 | 取得の hook (`use-<x>-list.ts`)。04 の後は TanStack Query のキャッシュ | 正本はサーバー。store に写すと正本が 2 つになる |
| URL に置く状態 | 今の path、埋め込みの引数。足すなら、ページ番号・画面をまたいで残したい絞り込み・選んだタブ | URL (`shared/infrastructure/browser-history.ts`・`shared/domain/url-search.ts`) | 再読み込み・戻る・共有で同じ画面を出したい物は、URL が正本 |
| 正本がブラウザにある状態 | 今の path の購読 (上の行)。足すなら、接続の有無・画面幅 | 購読する hook (`useSyncExternalStore`。今の経路は `browser-history.ts` の購読を `app/app-router.tsx` が読む形) | ブラウザが正本。store に写すと正本が 2 つになる |
| 1 つの画面で閉じる状態 | 絞り込みの文字、入力欄の開閉、送信中、確認、通知と保存失敗 | 画面の hook (`use-<x>-screen.ts`) と `useMutationFlow` | 画面を離れたら消えてよい |
| 入力途中の値 | 名称、誤りの文 | 入力欄の hook (`use-<x>-form.ts`) | 打鍵ごとに変わる値はここが持つ。入力欄を閉じたら空に戻す (01 の P5)。画面をまたいで持ち越す下書きも、打っている間の値はここで持ち、確定した時点で store に渡す |
| 画面より長く生きる・共有する状態 | 今の雛形には無い。例: 複数の画面で進む入力の下書き (確定した値だけ)、選んだ行の持ち越し、画面をまたぐ通知、表示の好み | zustand の store (`application/store/`) | Context は selector で絞れず、値が変わるたびに、その Context を読む所が全部描き直る。module の変数は React が購読できない |
| 変わらない依存 (状態ではない) | `Api` | Context (`ApiProvider`) のまま | テストで差し替える継ぎ目は Provider |

決め方は上から順に当てる: (1) サーバーに正本があるなら取得の hook、(2) URL を開き直しても同じに見せたいなら URL、(3) 正本がブラウザにあるなら購読する hook、(4) その画面か入力欄を閉じたら消えてよい値と、打鍵ごとに変わる値は、画面・入力欄の hook、(5) どれでもなければ store。

## 2. 今の雛形の状態の棚卸し (admin・web の実物)

| 今の持ち方 | 中身 | 判定 |
|---|---|---|
| `shared/application/hooks/api.tsx` (改名後 `api-provider.tsx`) の Context | `Api` を 1 つ配る | Context のまま (状態ではない) |
| `app/App.tsx` (改名後 `app-router.tsx`) の `useSyncExternalStore` と `shared/infrastructure/navigate.ts` (改名後 `browser-history.ts`) | 今の path の購読 | URL のまま |
| `shared/infrastructure/session.ts` | localStorage の読み書き。雛形の中に使い手は無い (自分のテストだけ) | 今は触らない。`persist` を使う最初の store が代わりになり、そのとき退かす (Z7) |
| `useMutationFlow` の通知・保存失敗・確認・送信中 | 1 つの画面の書き込みの流れ | 画面の hook のまま |
| Screen の絞り込みの文字と入力欄の開閉 | 1 つの画面 | 画面の hook のまま (ADR-0030)。またいで残すなら URL |
| Form の名称と誤り | 入力途中の値 | 入力欄の hook のまま (ADR-0030) |

store へ移すのが妥当な状態は 0 件。選択肢は 3 つで、採るのは A。

- A0: 規則だけ (lint と README の表)。依存も口も入れない。最初の store を足す PR が全部を持ち込むので、初期化の漏れを先に止められない
- **A (採る)**: 依存・作る口・lint・テストの初期化を入れる。口は自分のテストと `vitest-setup.ts` が使うので、zustand が雛形の React と入って動くことを雛形の検査が確かめる
- B: A に加えて、成功の通知を全画面共通の store に移す見本を足す。Screen のテスト 2 件の期待が変わり、通知を消す契機の決まりが要る (ADR-0032 の「決めてほしいこと」)

## 3. store の形と作る口 (Z2〜Z6)

- 作る口 `shared/application/store/create-app-store.ts` が出すのは 2 つ: `createAppStore(init)` (zustand の `createStore` で素の store を作り、`store.setState(store.getInitialState(), true)` を一覧に足して返す) と `resetAllStores()` (一覧を全部呼ぶ)。zustand の手引きの「複数の store をまとめて戻す」形。口は zustand の `createStore`・`useStore` を再 export しない (すると feature の store が口を通さずに作れる)。口の引数の型は、`persist` で包んだ作り方を受けられる形に、`persist` を決める PR で変わりうる (今の型のままだと、包んだ物が型検査で落ちる)
- store のファイル (`<x>-<主語>-store.ts`) が出すのは、store 本体 (`<X><主語>Store`。テストと React の外の呼び出しが `getState()` で使う) と、読む hook (`use<X><主語>Store(selector)`。中身は `useStore(store, selector)`)。hook を出す `use-` でないファイルは 07 の N2 の例外に数える (store とそれを読む hook の対)。複数の値を返す selector は、読む hook の中で `useStore(store, useShallow(selector))` と包む。画面の hook はこの読む hook を呼び、zustand を直接 import しない
- 置き場の検査: `application/` の下のフォルダは `store/` と、本体が 7 本を超えるときに切る画面ごとの副概念のフォルダ (07 の N5。`application/detail/use-<x>-detail-screen.ts`)。`shared/application/` は `store/` だけ。`store` は禁止名ではなく、祖先のフォルダ名を数えない数え方 (08 の 3 節) で `<主語>-store` の接頭辞は主語ごとに違う
- 依存の検査 (12 本) は変えない。store は application の層で、presentation を見ない (3 番)。`shared/presentation/ui` は application を読めない (7 番) ので、shared の部品は store を読めず、props で受ける。他の feature の store は `index.ts` 経由だけ (8 番)
- SSR を使わない (Vite の SPA) ので、store は module に 1 つ置いてよい。zustand の手引きが module の store を避けるのは、サーバーが要求ごとに store を分ける必要があるときで、ここには当たらない
- 版と依存: zustand 5 系は React 18 以上を peer にする (雛形は 19)。`use-sync-external-store` が要るのは `zustand/traditional` だけで、使わない

## 4. lint (02 の規則 F10 の中身)

| 規則 F10 の中身 | 掛ける file | 除く |
|---|---|---|
| (a) `zustand`・`zustand/*` を import しない | `src/**` | `**/application/store/**` とテスト |
| (b) `create`・`createStore` (と `zustand/vanilla`) を import しない。store は `createAppStore` で作る | `src/**/application/store/**` | `src/shared/application/store/create-app-store.ts` とテスト |
| (c) `await` を書かない。`infrastructure/` と `@tanstack/react-query` を import しない | `src/**/application/store/**` | テスト |
| (d) `zustand/traditional` を import しない | `src/**` | 無し |

仕組みは F6 と同じ (`no-restricted-imports` の `paths`・`patterns`・`importNames`、(c) の `await` は `no-restricted-syntax`)。4 つとも、評価が文面から起こした設定で動かして止まった (作り手は動かしていない)。実装では 02 の TST-101 の fixture で確かめる。`application/store/**` は F5 の glob と重なるので、02 の 2 節のとおり 1 つの object に束ねる。部品と Screen が store の読む hook を呼ぶ形は、02 の F2 (呼べる hook の許可リスト) が既に止める。

## 5. テストケース一覧

| ID | 層 | 対象 | 前提 (Given) | 操作 (When) | 期待結果 (Then) | 対応 |
|---|---|---|---|---|---|---|
| TST-101 | 単体 | 作る口 | `createAppStore` で store を 2 つ作る | 両方の値を変えてから `resetAllStores()` | 2 つとも初期の値に戻り、action はそのまま呼べる | Z3・Z6 |
| TST-102 | 単体 | 読む hook | テストの中で作った store | `renderHook` で selector 付きで読み、selector が返さない項目・返す項目の順に変える | 描き直すのは返す項目を変えたときだけ | Z4 |
| TST-103 | 結合 | 初期化の配線 | 同じファイルの 2 つの test | 1 つ目で store の値を変える | 2 つ目は初期の値から始まる (`vitest-setup.ts` の `afterEach`) | Z6 |
| TST-104 | 結合 | 雛形 | 展開後の admin・web | `igeta check-templates` | install・型・テスト・lint・build が通る | Z8 |
| TST-105 | 単体 | store の書き方 (最初の store を足す PR が使う型) | store 1 つ | React なしで `getState()` の action を呼び、`getState()` を読む。空に戻す契機を起こす | 値が変わり、契機で初期に戻る | Z5・Z6 |

## 6. 否定テスト (必須)

| ID | 観点 | ケース | 期待結果 |
|---|---|---|---|
| TST-301 | 見た目が読む | Screen が `zustand` を import する。部品が store の読む hook を呼ぶ | 落ちる (F10 (a)、02 の F2) |
| TST-302 | 置き場の外 | `application/use-x-screen.ts` が `zustand` を import する。domain が import する | 落ちる (F10 (a)、dependency-cruiser 5 番) |
| TST-303 | 口を通さない | feature の store が `createStore` を直接 import する | 落ちる (F10 (b)) |
| TST-304 | store で通信 | action に `await` を書く。store が `infrastructure/endpoint` や `@tanstack/react-query` を import する | 落ちる (F10 (c)) |
| TST-305 | 比較の関数 | `zustand/traditional` を import する | 落ちる (F10 (d)) |
| TST-306 | 初期化を外す | `vitest-setup.ts` から `resetAllStores()` を消す | TST-103 が落ちる |
| TST-307 | 誤検知 | `application/store/` のファイルが `useStore`・`useShallow`・`persist` を import する。`create-app-store.ts` が `createStore` を import する | 落ちない |
| TST-308 | 束ね方で消える | store のファイルに boolean の引数、`is` で始まらない真偽値、`../../` の import を書く。feature の `application/store/` に `.tsx` を置く | base の 3 規則と F5 が落ちる (F10 の object が同じ rule id を置き換えていない) |

## 7. トレーサビリティ

| 確認 | 結果 |
|---|---|
| ADR との対応 | ADR-0032 決定 1 = Z1 / 決定 2 = Z2 / 決定 3 = Z3 / 決定 4 = Z4 / 決定 5 = Z5 / 決定 6 = Z6 / 決定 7 = F10 / 決定 8 = Z7・Z8 |
| 実装とテストの置き場 | 検査仕様 03 の PR 4。F10 の fixture (TST-301〜305・307・308) は `library/eslint-config/test/`。README に載せる見本 (Z8) は、store のファイル 1 つと読む hook の形。TST-101〜103・105・306 は雛形の `shared/application/store/create-app-store.spec.ts` と `test-support/vitest-setup.ts`。前提は PR 2 だけで、PR 3 を待たない |
| 既存のテストへの影響 | store が 0 個なので、既存のテストの期待は変わらない。足すのは TST-101〜103 と `vitest-setup.ts` の 1 行 |
| 機械で確かめないもの | Z1 (置き場の選び方)、Z4 の selector の形 (新しい参照を返すと zustand 5 では描き直しが止まらなくなる)、Z5 のうちサーバーのデータの写しと派生の値、Z6 の契機の有無。評価で試して通った書き方 (人が見る): action に `void fetch(…)`・`navigator.sendBeacon(…)`・`new XMLHttpRequest()` を書く、`Api` を引数で受けて `void api.post(…)` を呼ぶ (F10 が止めるのは `await` と 2 つの import だけ)。shared の store を `.tsx` で書いて JSX を持つ。Screen が `use-<x>-screen.ts` の再 export 経由で store 本体を受けて `getState()` を呼ぶ。`app/` や `use-<x>-*.ts` が `createAppStore` を呼んで store を作る。動的 import (`await import('zustand')`)。別の状態のライブラリを application の hook で使う |
| 前提と未確認 | zustand の版と peer、作る口の形、`persist` の既定、selector の比較は公式の docs と `package.json` を開いて確かめた (2026-11-09)。F10 の 4 つと、作る口 (`createAppStore`・`resetAllStores`) は、評価が文面から起こした形で動かした (設計の形どおりに書いた store 2 つが動いた)。作り手自身は動かしていない。未実測: `persist` の動き (localStorage が使えない環境を含む。Z7 の PR で確かめる)、雛形の検査 (`check-templates`) の通し |

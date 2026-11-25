---
id: test-frontend-logic-out-of-ui
title: テスト仕様 — frontend の見た目からロジックを抜く (feature の木・hook の分け方・受け渡す値)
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
relates_to: [test-frontend-react-lint, test-frontend-lint-rollout, test-frontend-zustand-store, test-frontend-existing-violations, test-frontend-file-naming, test-frontend-naming-enforcement, test-templates-layout, frontend-reference-repos]
---

# テスト仕様 — frontend の見た目からロジックを抜く

> **TL;DR**: ADR-0030 の決定 1〜5 を、規則 P1〜P8・feature の木・画面の hook が返す値・テストで固定する。見た目 (`presentation/`) は props を描くだけ、状態と手順は `application/` の hook、検証は `domain/<feature>-validation.ts`。
> - 機械で止める規則は検査仕様 02、配り方と実装の割り方は 03、取得の置き換えは 04、画面より長く生きる状態 (zustand) は 05、既存の違反の直し方は 06、ファイルの名前は ADR-0033 (07・08)。この文書の規則は役割の名前で書いてあり、0033 を見送ると名前は今の形のまま、hook は `application/query/`・`state/` に割る (1 節の注)
> - admin と web は同じ木。差は `shared/presentation` の部品の中身 (`s-*` か素の要素) だけ

## 関連

| 区分 | 文書 | 対応 ID |
|---|---|---|
| 上流 (depends_on) | [ADR-0030](../../../../person/decisions/proposed/0030-frontend-logic-out-of-ui.md) 決定 1〜5 | ADR-0030 |
| 関連 | [02 ESLint の react の設定](./02-react-lint.md) (F1〜F11) / [03 配り方と実装の割り方](./03-lint-rollout.md) / [05 画面より長く生きる状態](./05-zustand-store.md) / [06 既存の違反](./06-existing-violations.md) / [07 ファイルの名前](./07-file-naming.md) (N1〜N8) / [templates の木](../../shared/tests/11-templates-layout.md) (置き場の検査) / [解説 14](../../../handbook/explanation/14-frontend-reference-repos.md) | F1〜F11・N1〜N8 |
| 下流 | `templates/frontend/{admin,web}`・`templates/frontend/README.md` | TST-* |

## 0. 規則

| # | 規則 | 止める物 |
|---|---|---|
| P1 | Screen は自分の画面の hook (`use__Feature__Screen`) を 1 本呼び、戻り値を部品に渡す。状態・計算・分岐を持たない | 02 の F1・F2・F4・F8。props だけの計算は人 |
| P2 | components は props だけで描く。呼べる hook は `useId` だけ。入力欄の DOM の購読は `shared/presentation` の部品 (`TextField`・`DateField`) が持つ | 02 の F1・F2 |
| P3 | 状態と手順は `application/` に置く。hook は `use-<feature>-<役割>.ts` (画面・入力欄・取得・書き込み)、文言と鍵は `<feature>-messages.ts`・`<feature>-query-keys.ts`、画面より長く生きる状態は `store/` (05。要る feature だけ)。本体が 7 本を超えるときは画面ごとの副概念のフォルダに割る (`application/detail/`。07 の N5)。ここに `.tsx` を置かない | 02 の F5、dependency-cruiser 3 番、`igeta-check-layout` |
| P4 | 見た目が出す値のうち、規則・文言・上限から決まる物 (印の語と色・押せるか・打ち切りの知らせ・入力の最大長) は画面の hook が作って渡す。見た目は domain を型でだけ import し、`<feature>-messages.ts` を import しない | 02 の F2・F3 |
| P5 | 入力欄の値と誤りは `use-<feature>-form.ts` が持つ。閉じるとき (やめる・送れた) に空へ戻す。送信の失敗と検証の誤りでは閉じず、残す | TST-103〜106・111 |
| P6 | 読み込み中・エラー・中身は `ResourceView` が出し分ける。空・該当なし・表のどれを出すかは画面の hook が `kind` で決め、`<Feature>Table` が出し分ける | 02 の F8、TST-101 |
| P7 | `Resource` の型は `shared/domain/resource-types.ts` に置く (型だけ)。`shared/presentation/ui` が読めるのは shared/domain と shared/presentation だけ | dependency-cruiser 7 番 (既存。型の import も数える) |
| P8 | `domain/<feature>-validation.ts` は「入力欄の文字 → 検証済みの値か、誤りの文の全部」を返す純関数。React・npm を使わない | dependency-cruiser 1・5 番 (既存) |

## 1. feature の木 (1 単位。admin と web で同じ。名前の決まりは 07)

`★` = 足す、`△` = 中身か名前を変える。テストは隣に同じ基底名 + `.spec.ts(x)` (07 の N4)。

```text
features/__feature__/
  index.ts                                  △ 公開面。取得の hook の名前が use__Feature__List になる
  presentation/
    screen/__feature__-screen.tsx           △ 画面の hook を 1 本呼び、ResourceView と部品を並べる
    components/__feature__-toolbar.tsx      △ 絞り込みと追加。props だけ (admin は TextField を使う)
    components/__feature__-form.tsx         △ 値・誤り・関数を props で受ける。入力欄は shared の TextField
    components/__feature__-table.tsx        ★ 空・該当なし・表を kind で出し分ける
    components/__feature__-row.tsx          △ 行の表示用の値を描く。domain も messages も import しない
  application/
    use-__feature__-screen.ts               ★ use__Feature__Screen。画面の状態と、部品ごとの props
    use-__feature__-form.ts                 ★ use__Feature__Form。入力欄の値・誤り・送信
    use-__feature__-list.ts                 △ 旧 use-__feature__.ts。取得 (use__Feature__List)
    use-__feature__-mutation.ts             △ 書き込み (use__Feature__Mutation)
    __feature__-query-keys.ts               ★ 鍵 (ADR-0031 の PR で足す。04)
    __feature__-messages.ts                 △ 旧 messages.ts。code → 文、印の語と色
  domain/
    __feature__-model.ts  __feature__-validation.ts  __feature__-rules.ts   △ 名前と、model の真偽値 (06)
  infrastructure/
    __feature__-endpoint.ts  __feature__-dto.ts  __feature__-mapper.ts      △ 名前だけ
  test-support/__feature__-fixtures.ts      △ 旧 __feature__.fixtures.ts (06)
```

- 置き場の検査 (`igeta-check-layout`): `application/` の本体は 6 本。接頭辞は、ファイル名から `use-` を除いた後、先頭に付く祖先のフォルダ名 + `-` が無くなるまで近い祖先から繰り返し除いた残りの先頭の語 (07 の N5・08 の 3 節。PR 1 で `check-layout.js` を変える) で、共有は無い。今の数え方だと `use` と `__feature__` の共有で落ちる (評価の実測)。`query/`・`state/` のフォルダは、この数え方の変更で要らなくなった。ADR-0033 を見送る場合はこの 2 つに割る形に戻す (`application/query/` に取得・書き込み、`application/state/` に画面・入力欄。今の数え方で通る)
- 2 画面目は `screen/__feature__-detail-screen.tsx` と `use-__feature__-detail-screen.ts` を対で足す。画面より長く生きる状態が要る feature は `application/store/<概念>-store.ts` を足す (05)。雛形の 1 単位には置かない
- shared に足す物: `shared/domain/resource-types.ts` (P7)、`shared/presentation/ui/state/resource-view.tsx` (本体 6 本)、`shared/presentation/ui/control/text-field.tsx` (本体 3 本。admin は `s-text-field` と `useBindField`、web は素の `input`)。shared と app の改名は 08 の 2 節

## 2. 画面の hook が返す値

`use__Feature__Screen()` は `Resource` を 1 つ返す。ready の中身が部品ごとの props で、次の表のとおり。

| 項目 | 渡す先 | 中身 | 作る元 |
|---|---|---|---|
| `banner` | Screen の通知と保存失敗 | 通知の文、失敗の `error` と文 | 書き込みの hook、`failureText` (messages) |
| `toolbar` | Toolbar | 絞り込みの文字、押せないか、`onQueryChange`、`onAdd` | 画面の hook の状態 |
| `form` | Form (閉じていれば無い) | 名称、誤りの文、送信中か、最大長、`onNameChange`、`onSubmit`、`onCancel` | `use-<feature>-form.ts`、`NAME_MAX` (validation) |
| `table` | Table | `kind` (`empty`・`no-match`・`rows`)。`rows` のとき: 行、件数、打ち切りの知らせの文 | `filterByName`・`LIST_LIMIT` (model) |
| `table` の 1 行 | Row | `id`、`name`、印 (`label`・`tone`)、終了を押せないか | `STATUS_BADGE` (messages)、`canClose` (rules)、送信中か |
| `onClose` | Row | 行の `id` を受けて閉じる | 書き込みの hook |
| `confirm` | `ConfirmDialog` | 確認の文、答えを受ける関数 | 書き込みの hook |

- 部品の props の型は部品が持ち、hook の戻り値は構造で合わせる (application は presentation を import できない。既存の `CloseConfirmText` と同じ)。食い違いは Screen の型検査で落ちる
- 入力の 1 打鍵で画面の hook が走り直すので、行の値は `useMemo`、渡す関数は `useCallback`、Row は `memo` で包む (TST-109)。`memo` で包んで `export const` にした部品の名前は、06 の緩める設定で通る
- 評価が直した後の木を素直に書いた実測では、画面の hook のファイルは 102 行で、hook の関数は 41 行 (上限 40 行を 1 行超える)。この 41 行は、行の値を作る部分を切り出した後の数。入力欄の開閉を別の関数に出すと上限 40 行に収まる (評価の 2 通りの書き方で 25 行と 31 行)
- application の hook は DOM の要素への ref を持たない (要素に触るのは shared/presentation)
- `ResourceView` の props: `resource`、`loadingSubject`、`errorHeading`、`errorMessage`、`children` (ready の中身を受けて描く、式 1 つの関数)。やり直しは `resource.reload` を呼ぶ。Screen の根に 1 つ置く (読み込み中とエラーでは、今と同じく画面全体がその表示になる)

## 3. 書いてはいけない物 (機械 / 人)

「人が見る」の列は、評価で試して lint も型検査も通った書き方。PR のレビューで見る。

| ファイル | 書いてはいけない | 機械が止める (02 の規則) | 人が見る |
|---|---|---|---|
| `*-screen.tsx` | 状態・副作用、2 本目の hook、3 状態の手書き、絞り込みや並べ替えの計算、通信 | F1、F2 (名前が `use…Screen` でない hook の呼び出し)、F4、F8 (`.state` か分割代入した `state` と `loading`・`error`・`ready` の比較、`.state` の `switch`) | props と hook の戻り値だけで書いた計算 (`filter`・`sort`)。`in` や表引き、分割代入した `state` の `switch`、別名での分割代入による 3 状態の出し分け。hook が真偽値に直した 3 状態の `if`。他 feature の `use…Screen` や、自分の feature の 2 本目の `use…Screen` を呼ぶ。`use-*-screen.ts` が domain の関数や messages を再 export し、Screen がそこから値で取る |
| `components/` の下 | `useId` 以外の hook、domain の関数、messages、検証、手順 | F1、F2、F3、F4 (`await`、関数の中の本体が `{}` の関数、一覧にした global 10 個) | 手順や検証を、部品の外 (module の直下) の関数や `components/` の中の `.ts` に書いて、式 1 つで呼ぶ。一覧に無い global (`confirm`・`alert`・`self`・`location`・`history`・`WebSocket`・`queueMicrotask` など)。関数を props で受けて結果で分岐する。式 1 つに複数の手順を詰める (カンマ・三項・`&&`)。callback の結果での分岐。npm の hook を `use` で始まらない名前に付け替えて呼ぶ。`shared/presentation` のファイルが shared/domain の関数を再 export し、部品がそこから取る |
| `use-*-screen.ts`・`use-*-form.ts` | JSX、パスや fetch、検証の規則、DOM の要素 | F5 (`.tsx`、`react` からの `createElement` の import)、dependency-cruiser | default import の `React.createElement` や `react/jsx-runtime` の `jsx` で要素を作る。3 状態を真偽値に直して返す。DOM の要素への ref。画面より長く生きる状態を module の変数で持つ (05 の store に置く) |
| `use-*-list.ts`・`use-*-mutation.ts` | 画面の開閉、文言の表示 | (無し) | レビューで見る |
| `store/*-store.ts` (05) | サーバーのデータの写し、派生の値、打鍵ごとに変わる値 (持ち越す下書きは、確定した値だけを置ける)、通信、JSX | F10 (`await`、infrastructure と `@tanstack/react-query` の import、`createStore` の直呼び)、F5 (feature の `.tsx`) | `await` を使わない通信 (action に `void fetch(…)`・`navigator.sendBeacon(…)`・`new XMLHttpRequest()` を書く。`Api` を引数で受けて `void api.post(…)` を呼ぶ)。shared の store を `.tsx` で書いて JSX を持つ。`app/` や `use-*.ts` が `createAppStore` を呼んで store を作る。Screen が `use-*-screen.ts` の再 export 経由で store 本体を受けて `getState()` を呼ぶ。サーバーのデータの写し。空に戻す契機の有無。新しい配列やオブジェクトを返す selector。残りは 05 の 7 節 |
| `*-validation.ts`・`*-rules.ts` | React・npm・API の呼び出し | dependency-cruiser 1・5 番 | (無し) |
| 置き場と名前 | feature の直下に 4 層・`test-support`・`index.ts` 以外。`presentation/` の下に `screen/`・`components/` 以外。状態を持つ画面や部品を feature の見た目の外に置く。役割だけの名前 | F9: 置き場の 2 つと、`shared/presentation`・`app/` が `react` から一覧に無い hook (`useState` など) を import する形。F11: 名前の形 (07) | `shared/presentation` の部品が npm の状態の hook を使う。`app/` に `useSyncExternalStore` と module の変数で状態を持つ画面を置く。状態を持つ画面を feature の `infrastructure/` や `shared/application/` に `.tsx` で置く。`shared/presentation` の、状態を持たないが業務の語や検証を持つ部品。役割の語が意味を言っているか (07) |

## 4. テストケース一覧

| ID | 層 | 対象 | 前提 (Given) | 操作 (When) | 期待結果 (Then) | 対応 |
|---|---|---|---|---|---|---|
| TST-101 | 単体 | `use-<feature>-screen` | 偽の API に 2 件 | `renderHook` で絞り込みを入れる | `table.kind` が `rows` で 1 行。全部外れると `no-match`、0 件なら `empty` | P1・P6 |
| TST-102 | 単体 | `use-<feature>-screen` | 開いた行と閉じた行 | 行の値を読む。送信中にもう一度読む | 印の語と色が状態どおり。閉じた行と送信中の行は押せない | P4 |
| TST-103 | 単体 | `use-<feature>-form` | 名称が空 | submit | 送らず、誤りの文が 1 つ。名称を入れると、前後の空白を除いた値で送る | P5・P8 |
| TST-104 | 単体 | `use-<feature>-form` | 名称あり。送信が失敗する | submit | 送信中も失敗の後も名称が残る (今の Form のテスト「送っても入力は残る」を引き継ぐ) | P5 |
| TST-105 | 結合 | Screen | 偽の API | 追加 → 空のまま登録 → 名称を打つ → やめる → 追加 | 開き直した入力欄も誤りも空 | P5 |
| TST-106 | 結合 | Screen | 登録が 409 を返す | 追加 → 名称 → 登録 | 入力欄は閉じず、名称が残り、保存失敗の知らせが出る | P5 |
| TST-107 | 単体 | Toolbar・Form・Table・Row | Provider なし | 値と関数を props で渡して描く | 描ける。操作は props の関数に 1 回返る | P2 |
| TST-108 | 結合 | Screen | 偽の API | 今の Screen のテスト 11 件 (3 状態・打ち切り・絞り込み・閉じる・登録) | 全部通る。Screen のテストは配線を見て、状態と手順の細目は TST-101〜104 が持つ | P1・P6 |
| TST-109 | 単体 | Screen | 100 行 | 入力欄に 3 文字打つ | 行の描き直しが 0 回 | 2 節 |
| TST-110 | 結合 | 置き場と向き | 展開後の admin・web | `igeta-check-layout`、`depcruise` | 違反 0 | P3・P7 |
| TST-111 | 結合 | Screen | 登録が成功する | 追加 → 名称 → 登録 → 追加 | 開き直した入力欄が空 (やめるで戻すだけの実装は、ここで落ちる) | P5 |
| TST-112 | 単体 | `TextField` (admin・web) | 値と `onChange` を渡す | 打つ。再描画してからもう一度打つ | 値が出る。`onChange` は確定ごとに 1 回 (今の `useBindField` の「再描画しても 1 回」の行き先) | P2 |

## 5. 否定テスト (必須)

| ID | 観点 | ケース | 期待結果 |
|---|---|---|---|
| TST-301 | 型を domain に置かない | `ResourceView` が `shared/application` から `Resource` の型を読む | dependency-cruiser 7 番で落ちる |
| TST-302 | hook と props の食い違い | 画面の hook が行の印を返さない | Screen の型検査で落ちる |
| TST-303 | 閉じても残る | form の hook が、やめるで空に戻さない / 送れたときに空に戻さない | TST-105 / TST-111 が落ちる |
| TST-304 | 失敗で閉じる | 送信の失敗で入力欄を閉じる | TST-106 が落ちる |
| TST-305 | 役割だけの名前 | `application/screen.ts`・`domain/model.ts` のように feature 名を落とす | 02 の F11 (07) で落ちる |
| TST-306 | 部品が Provider に頼る | Row が `useApi` を呼ぶ | 02 の F2 で落ち、TST-107 も落ちる |

## 6. トレーサビリティ

| 確認 | 結果 |
|---|---|
| ADR との対応 | ADR-0030 決定 1 = P1・P4 / 決定 2 = P5・P8 / 決定 3 = P2 / 決定 4 = P4 / 決定 5 = P6・P7 / 決定 6・7 = 検査仕様 02・03・06。ファイルの名前は ADR-0033 = 検査仕様 07・08 (この文書は名前を 07 から借りるだけ) |
| テストの置き場 | hook は `application/use-*.spec.tsx`、部品は隣の `*.spec.tsx`、Screen は `*-screen.spec.tsx`。今の `Form.test.tsx` 5 件のうち、検証と入力の 3 件は TST-103・104 へ移し、「送信中は押せない」「やめる」の 2 件は部品に残す |
| 機械で確かめないもの | 3 節の「人が見る」の列。PR のレビューで見る |
| 前提 | この木が置き場の検査を通ることは、作り手は `check-layout.js` を読んで見立てただけで、動かしていない。評価が文面から起こした木 (`query/`・`state/` に割った前の形) で検査を動かし、通った。祖先のフォルダ名と `use-` を数えない数え方 (07 の N5) も評価が起こして動かし、改名後の admin・web・印のままの雛形で 0 件 (08 の 3 節)。web の直した後の姿 (名前以外) は未実測 (実装では TST-110 で見る)。描き直しの回数と入力欄の寿命は評価の実測 (React 19・jsdom)。まとまり `frontend` は新設 (`shared/tests/` が 15 本に届くため、要件定義書 02 の 7 節の決まりで分けた)。対になる PRD は無い (Igeta 自身の文書は PRD を持たない) |

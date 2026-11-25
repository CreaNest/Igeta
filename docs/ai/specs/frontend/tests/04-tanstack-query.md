---
id: test-frontend-tanstack-query
title: テスト仕様 — frontend の取得を TanStack Query に置き換える (状態の写し方・既定・鍵・Provider)
type: design
kind: test-spec
context: frontend
arc42: 10
id_prefix: TST
status: draft
canonical: true
owners: [eng]
created: 2026-11-09
depends_on: [adr-0031-frontend-fetch-with-tanstack-query]
relates_to: [test-frontend-logic-out-of-ui, test-frontend-react-lint, test-frontend-lint-rollout, test-frontend-zustand-store]
---

# テスト仕様 — frontend の取得を TanStack Query に置き換える

> **TL;DR**: ADR-0031 を、規則 Q1〜Q7・状態の写し方の表・`QueryClient` の既定・テストで固定する。取得は TanStack Query 5 を `application/` の中だけで使い、画面へは今の `Resource` (loading・error・ready) で返す。
> - 写し方と既定は今の動きに合わせる (画面を閉じたらキャッシュを捨てる)。変わるのは、書き込みの後の読み直しで画面全体が読み込み中に戻らなくなる点だけ
> - 実装は検査仕様 03 の PR 3。ADR-0030 の PR (1・2) の後に入る

## 関連

| 区分 | 文書 | 対応 ID |
|---|---|---|
| 上流 (depends_on) | [ADR-0031](../../../../person/decisions/proposed/0031-frontend-fetch-with-tanstack-query.md) 決定 1〜7 | ADR-0031 |
| 関連 | [01 feature の木](./01-logic-out-of-ui.md) (取得の hook と `Resource` の型の置き場) / [02 ESLint の react の設定](./02-react-lint.md) (F6・F10) / [03 実装の割り方](./03-lint-rollout.md) (PR 3) / [05 画面より長く生きる状態](./05-zustand-store.md) | P7・F6 |
| 下流 | `templates/frontend/{admin,web}` の `shared/application`・`shared/test-support`・`app/app-providers.tsx`・feature の取得と書き込みの hook | TST-* |

## 0. 規則

| # | 規則 | 確かめる物 |
|---|---|---|
| Q1 | `@tanstack/react-query` を import するのは `application/` の下だけ。feature の取得は `shared/application/use-query-resource.ts` の adapter (`useQueryResource`) を通し、画面へは `Resource` で返す。取得の結果を zustand の store (05) に写さない | 02 の F6・F10。adapter を通すかは人 |
| Q2 | TanStack の状態は 1 節の表のとおり `Resource` に写す。再取得中 (`isFetching`) を loading に写さない | TST-101〜105・110 |
| Q3 | `reload` は「読み直し中」の印を同期で立ててから `refetch` を呼び、最後の `refetch` が終わったときに印を下ろす。重なった `reload` は最後の結果だけを使う | TST-103・104・111 |
| Q4 | `QueryClient` の既定は 2 節の表。本番とテストで同じ値 (1 つの定数から作る) | TST-102・106・110 |
| Q5 | endpoint は今のまま、失敗を投げずに `ApiResult` で返す。adapter が取得の関数の結果を見て、失敗を `ApiFailure` (`status` と `error` を持つ Error) にして投げ、`Resource` の error に戻す。`ApiFailure` は adapter の外に export しない | TST-102 |
| Q6 | 鍵は feature ごとの `application/<feature>-query-keys.ts` に置き、先頭の要素を feature 名にする。書き込みの後は feature 名の接頭辞で無効にする (再取得の関数を画面から受けない) | TST-107・108 |
| Q7 | Provider は `shared/application/query-provider.tsx` の `QueryProvider` (mount ごとに client を 1 つ作る)。`app/app-providers.tsx` が `ApiProvider` の外に積む。テストは `shared/test-support/test-providers.tsx` の `TestProviders` (`QueryProvider` と `ApiProvider`) で包む | TST-106 |

## 1. 状態の写し方 (Q2・Q3)

| # | TanStack の `status` / `fetchStatus` | いつ | `Resource` |
|---|---|---|---|
| 1 | `pending` / `fetching` | 初回の取得中。画面を閉じて開き直したときも、ここから始まる | loading |
| 2 | `success` / `idle` | 読めた | ready |
| 3 | `success` / `fetching` | 裏の再取得中 (書き込みの後の無効化。同じ鍵を別の所が読み始めたとき) | ready (前の結果のまま。印は持たない) |
| 4 | `error` / `idle` | 失敗が確定した (初回でも再取得でも。前の結果が残っていても出さない) | error (`status` と `error` は `ApiFailure` から) |
| 5 | `error` / `fetching` | 失敗の後の裏の再取得中 | error のまま |
| 6 | どれでも、「読み直し中」の印あり | `reload` を呼んでから、その `refetch` が終わるまで | loading (1〜5 より先に効く) |
| — | `paused` | 起きない (`networkMode` を `always` にする。通信できないときは今と同じく失敗になる) | — |

- 6 は今のテスト (再取得の直後に loading で、GET が 1 回増える) を通すための行。印は hook の中の React の状態で持ち、`reload` を呼んだ描画で loading になる。TanStack の通知が同じ描画で届くことには頼らない
- 3 が今と違う 1 点。今は書き込みの後に画面全体が読み込み中に戻る。置き換えた後は前の一覧のまま、届いたら差し替わる。その再取得が失敗したら 4 (今と同じ error の画面)
- 画面を閉じると (その鍵を読む所が 0 になると) キャッシュを捨てる (`gcTime` を 0 にする)。雛形は経路を替えても Provider を外さないので、捨てないと、開き直したときに読み込み中が出ず、前の一覧が先に出て操作もできてしまう (実測)
- `reload` が呼ぶのは `refetch` で、鍵の無効化ではない。書き込みの後が呼ぶのは鍵の無効化で、`reload` ではない
- `ApiFailure` でない物が投げられたとき (mapper の例外など) は、`status` 0・`error` 無しの error にする

## 2. `QueryClient` の既定 (Q4)

| 項目 | 値 | TanStack の既定 | 理由 |
|---|---|---|---|
| `retry` | `false` | 3 回 | 既定だと失敗の確定まで 4 回・約 7 秒かかる (実測 7009ms)。今は 1 回で error を出す。401 の再送は `createApi` が持つ |
| `refetchOnWindowFocus` | `false` | `true` | 今は自動の再取得が無い。GET の回数を変えない |
| `staleTime` | `0` | `0` | 読み始めるたびに取り直す (今と同じ) |
| `gcTime` | `0` | 5 分 | 画面を閉じたら結果を捨て、開き直すと読み込み中から始める (今と同じ。実測で、今のテスト 20 件も通った) |
| `networkMode` | `always` | `online` | 通信できないときに待ち続けず、今と同じく失敗にする |

本番とテストで差を作らない。client は `QueryProvider` の mount ごとに新しく作るので、テストの間でキャッシュは混ざらない。画面をまたいで結果を残したい案件は `gcTime` を伸ばす。そのとき、開き直しで前の結果が先に出て操作もできる動きを受け入れるか、`Resource` に取り直し中の印を足すかを、その案件で決める。

## 3. 足す物・替える物・消す物 (PR 3)

| 区分 | 物 |
|---|---|
| 足す | `shared/application/query-provider.tsx`・`use-query-resource.ts` (`shared/application/` の本体は 6 本。`use-` を数えない接頭辞で `query` の共有は 2 本)、`shared/test-support/test-providers.tsx`、feature の `application/<feature>-query-keys.ts` |
| 替える | feature の `use-<feature>-list.ts` (adapter を呼ぶ)・`use-<feature>-mutation.ts` (終わったら鍵を無効にする)、`app/app-providers.tsx`、`package.json` (`@tanstack/react-query` の 5 系)、README の木 |
| 消す | `shared/application/use-resource.ts` とそのテスト (`Resource` の型は PR 2 で `shared/domain/resource-types.ts` に移してある) |
| 残す | `useMutationFlow` (確認 → 送信中 → 二重防止 → 通知 は画面の手順で、TanStack Query に無い) |

## 4. テストケース一覧

| ID | 層 | 対象 | 前提 (Given) | 操作 (When) | 期待結果 (Then) | 対応 |
|---|---|---|---|---|---|---|
| TST-101 | 単体 | 取得の hook | 偽の API が 200 | mount | loading から ready。応答は画面の値になり、GET は 1 回 (今のテストのまま) | Q2 |
| TST-102 | 単体 | 取得の hook | 偽の API が 500 | mount | error で `status` が 500。GET は 1 回だけ | Q4・Q5 |
| TST-103 | 単体 | 取得の hook | ready の後 | `reload` | 呼んだ直後に loading。GET が 1 回増え、読み直した結果になる (今のテストのまま) | Q3 |
| TST-104 | 単体 | 取得の hook | error の後、次は 200 | `reload` | 呼んだ直後に loading。GET が 1 回増え、ready になる (今のテストのまま) | Q3 |
| TST-105 | 単体 | 取得の hook | ready の後 | 鍵を無効にする (書き込みの後と同じ) | 再取得中も ready のまま。再取得が失敗したら error | Q2 |
| TST-106 | 結合 | Screen | `TestProviders` | 今の Screen のテスト 11 件 | 全部通る。取得の失敗から再読み込みを押すと GET が 2 回で、待ち時間が無い | Q4・Q7 |
| TST-107 | 単体 | `<feature>-query-keys.ts` | — | 全部の鍵を作る | どの鍵も先頭の要素が feature 名 | Q6 |
| TST-108 | 単体 | 書き込みの hook | 一覧が ready | 作る・閉じるが成功する | 一覧の GET が 1 回増える。hook は再取得の関数を引数で受けない | Q6 |
| TST-109 | 単体 | 取得の hook | 同じ鍵を 2 か所で使う | 同時に mount | GET は 1 回 (同時に読むと要求は 1 つ) | Q1 |
| TST-110 | 結合 | 画面の開き直し | 同じ `TestProviders` の下で、画面を出して ready にする | 画面を外し、もう一度出す | 読み込み中から始まり、GET が 1 回増える (前の一覧が先に出ない) | Q2・Q4 |
| TST-111 | 単体 | 取得の hook | ready の後。`reload` の 1 回目の応答を遅らせる | `reload` を続けて 2 回呼ぶ | 取得の関数は初回と合わせて 3 回呼ばれ、最後の応答だけが結果になる (今の `resource.test.ts` の「重なった要求は最後だけ」を引き継ぐ。初回の応答の前に `reload` する今の手順のままでは、取得が 1 回にまとまって成り立たない) | Q3 |

## 5. 否定テスト (必須)

| ID | 観点 | ケース | 期待結果 |
|---|---|---|---|
| TST-301 | 既定のまま使う | `retry` を既定に戻す | TST-102 (GET 1 回) と TST-106 (待ち時間なし) が落ちる |
| TST-302 | 再取得を loading に写す | `isFetching` で loading にする | TST-105 が落ちる |
| TST-303 | 失敗を投げない | 取得の関数が、失敗の `ApiResult` をそのまま値として返す | TanStack の `status` が `success` になり (実測)、TST-102 が落ちる |
| TST-304 | 鍵に feature 名が無い | 鍵を `['list']` にする | TST-107 が落ちる |
| TST-305 | 画面で使う | Screen が `useQuery` を import する | 02 の F2・F6 で落ちる |
| TST-306 | 読み直しを通知に任せる | `reload` が印を立てず、`refetch` だけを呼ぶ | TST-103 の「呼んだ直後に loading」が落ちる |
| TST-307 | client を使い回す | テストが client を module の変数で共有する | 前のテストの結果が残り、TST-101 の「loading から」が落ちる |
| TST-308 | キャッシュを残す | `gcTime` を既定 (5 分) に戻す | TST-110 が落ちる (開き直しで前の一覧が先に出る) |

## 6. トレーサビリティ

| 確認 | 結果 |
|---|---|
| ADR との対応 | ADR-0031 決定 1 = Q1 / 決定 2 = Q2・Q3 / 決定 3 = Q4 / 決定 4 = Q5 / 決定 5 = Q6 / 決定 6 = Q7 / 決定 7 = 3 節 |
| 今のテストとの対応 | `use-__feature__.test.tsx` の 4 件 = TST-101〜104 (期待は変えず、wrapper を `TestProviders` に替える) / `*Screen.test.tsx` の 11 件 = TST-106 / `hooks/resource.test.ts` の「重なった要求は最後だけ」= TST-111 (ファイルは消す)。TST-109 は TanStack で足される別の性質 (同時に読むと要求は 1 つ) |
| 機械で確かめないもの | feature の取得が adapter を通しているか (Q1)。裏の再取得中に前の結果を出す見た目の良し悪し。PR のレビューで見る |
| 前提と未確認 | 実測は `@tanstack/query-core` 5.107.1 (既定の再試行の回数と時間、投げない失敗、再取得の失敗の状態、`gcTime` 0 での開き直し)。次は未実測で、実装のテストで確かめる: 印を使った `reload` で今のテスト 2 件がそのまま通ること、鍵の無効化の直後に GET が数えられること、重なった `reload` で最後の応答だけが残ること |

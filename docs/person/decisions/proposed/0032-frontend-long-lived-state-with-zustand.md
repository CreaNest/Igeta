---
id: adr-0032-frontend-long-lived-state-with-zustand
title: ADR-0032 frontend の、画面より長く生きる状態は zustand の store に置く。store は application に置き、見た目は読まない
type: adr
kind: adr
arc42: 9
status: proposed
canonical: true
owners: [eng]
created: 2026-11-09
proposed: 2026-11-09
awaiting: CEO
depends_on: [adr-0030-frontend-logic-out-of-ui]
relates_to: [adr-0031-frontend-fetch-with-tanstack-query]
---

# ADR-0032: frontend の、画面より長く生きる状態は zustand の store に置く。store は application に置き、見た目は読まない

> **TL;DR**: `templates/frontend/{admin,web}` に zustand 5 を入れる。持ち場は、サーバーに無く、1 つの画面より長く生きるか、複数の画面・feature で共有する状態だけ。置き場は図の順に当て、store は最後に残った物だけを受ける。
> - 今の雛形には、store へ移すのが妥当な状態が無い (候補 6 つを実物で確かめた)。入れるのは、依存・store を作る口・置き場 (`application/store/`)・lint・テストの初期化で、見本の store は足さない。feature の部品と Screen は store を読まない (ADR-0030 の決定 3 のまま)
> - ADR-0030 にだけ依る。ADR-0031 とは独立で、この ADR を見送っても 0030・0031 は成り立つ

```mermaid
flowchart TB
  Q1{"サーバーに正本がある?"} -->|はい| S1["取得の hook<br/>application の use〈Feature〉List"]
  Q1 -->|いいえ| Q2{"URL を開き直しても<br/>同じに見せたい?"}
  Q2 -->|はい| S2["URL<br/>path と検索部"]
  Q2 -->|いいえ| Q3{"その画面か入力欄を<br/>閉じたら消えてよい?"}
  Q3 -->|はい| S3["画面の hook・入力欄の hook<br/>application の use〈Feature〉Screen・Form (ADR-0030)"]
  Q3 -->|いいえ| S4["zustand の store ★<br/>application/store"]
```

図の読み方: 上から順に問いを当て、最初に「はい」になった所に置く。★ = この ADR が足す置き場。変わらない依存の受け渡し (`Api`) は状態ではないので、Context のまま。正本がブラウザにある状態 (接続の有無・画面幅など) は、store に写さず、購読する hook で読む。

## 関連

- **上流 (depends_on)**: ADR-0030 (`application/` の割り方、部品は hook を呼ばない決まり、lint の設定の書き方)
- **下流**: ai 側の検査仕様と解説 (索引が出す) / `templates/frontend/README.md` / `library/eslint-config`

## Status

2026-11-09 提案。CEO の追加の依頼 (zustand も入れる) を受け、持ち場・置き場・規則は開発部門が決めた。CEO の判断待ち。決めてほしいことが 1 つある (下の節)。

## Decision

| 決めた | (1) zustand の store に置くのは、サーバーに無く、1 つの画面より長く生きるか、複数の画面・feature で共有する状態だけ。置き場は図の順で決める。(2) store のファイルは feature の `application/store/` に 1 つの主語ごとに置き、業務の語を知らない物は `shared/application/store/` に置く (ファイル名は ADR-0033。見送るなら主語だけの名前)。(3) store は `shared/application/store/` にある作る口 1 つ (`createAppStore`) で作る。この口は素の store (React の外でも読める) を作り、全部の store を初期の状態に戻す一覧に載せる。zustand を import できるのは `application/store/` の下だけ。(4) 読むのは application の hook で、selector を付ける。feature の部品と Screen は読まない。画面をまたぐ表示は `app/` が読み、shared の部品へ props で渡す。他の feature へは `index.ts` から読む hook だけを見せる。(5) store に入れない物: サーバーのデータの写し、派生の値、打鍵ごとに変わる値と誤りの文、その画面や入力欄を閉じたら消えてよい値。画面をまたいで持ち越す下書きは置けるが、置くのは確定した値 (入力欄を離れた・次へ進んだ時点) だけで、打っている間の値は入力欄の hook が持つ。action は store に同居させ、同期で値を変えるだけにする。通信は store に書かず、取得と書き込みの hook に書く。(6) store の値は画面を閉じても残るので、store ごとに「いつ空に戻すか」を決めて書き、契機ごとにテストを持つ。テストの後は全部の store を初期に戻す。(7) (3)〜(5) のうち機械で止められる物を `@igeta/eslint-config` の `react` の設定に足す。(8) 雛形に入れるのは、依存 (5 系)・作る口とそのテスト・テストの初期化・README の「状態の置き場」の表と store の書き方の短い見本。見本の store のファイルは足さない。再読み込みをまたいで残す仕組み (`persist`) は、使う最初の store を足す PR で決め、そのとき今の localStorage の口 (`shared/infrastructure` の `session.ts`。ADR-0033 の後は `local-storage.ts`) を退かす |
|---|---|
| なぜ | 置き場が決まっていないと、画面をまたぐ状態が Context・module の変数・localStorage の直書きに散る。今の雛形の答えは、使い手のいない `session.ts` だけ。公開 repo 3 件の zustand の使い方を開いた: bulletproof-react は通知だけを 32 行の store に持つ。workout-cool は画面の手順・取得した結果・通信を 1 つの store (187 行) に持つ。cal.com は予約の画面の状態を 1 つの store (約 777 行) に持ち、URL と同期する。後ろの 2 件は、サーバーのデータと URL の状態まで store が抱えて大きくなる形。Igeta は取得・URL・画面の hook に先に振り分け、store を最後にして小さく保つ。部品に購読させない代価: store が変わると、読んでいる画面の hook が走り直し、Screen が描き直る。行は `memo` で止まる (ADR-0030 と同じ手当て。100 行・3 打鍵の実測で 0 回)。失うのは、末端の部品だけを描き直す zustand の利点で、更新が打鍵ごとに起きる状態を store に置かない (入力途中の値は入力欄の hook) ので、今は効かない |
| 捨てた | 規則だけ入れ、依存も口も入れない (最初の store を足す PR が全部を持ち込むので、初期化の漏れと import の散らばりを先に止められない) / Context で状態を配る (selector で絞れず、値が変わるたびに、その Context を読む所が全部描き直る) / module の変数と購読の手書き (store ごとに購読と初期化を書くことになる) / 部品が selector で購読する例外を作る (呼べる hook の許可リストに穴が空く。上の代価が今は小さい) / 通信を store の action に書く (workout-cool の形。取得の置き場が 2 つになる) / 1 つの大きな store と slices (zustand の手引きの勧め。feature を切り離せなくなり、他の feature へは公開面だけ、の決まりに反する) / テストの初期化を vitest の module の差し替えで行う (zustand の手引きの形。本番の「全部戻す」に使えず、差し替えの置き場が `src` の外になる) / 比較の関数を渡す作り方 (`zustand/traditional`。別の peer が要る。selector の作り方で足りる) |
| 効く所 | `templates/frontend/admin`・`web` の `shared/application/store/` の作る口 (新規)・`shared/test-support` の vitest の setup (全部の store を戻す 1 行)・`package.json`・README の木と「状態の置き場」の表、`library/eslint-config` の `react` の設定 (規則を 1 つ足す)。feature の 1 単位は store を import しないので、古い土台に新しい 1 単位を展開しても落ちない (破壊的変更ではない) |
| 見直し | store の更新による画面の描き直しが実測で問題になったとき (部品の購読の例外を決め直す) / `persist` を使う最初の store を足すとき (保存の名前・残す項目・版の決まりと、localStorage の口 `session.ts` (0033 の後は `local-storage.ts`) の退役) / 1 つの store が行数の上限 (150 行) に届いたとき (割り方を決める) / ログアウトなど、本番で全部の store を戻す契機が出たとき |

## 決めてほしいこと

- 見本の store を足すか (CEO 判断)。この ADR は「足さない」で書いた。足す場合の候補は 1 つで、成功の通知を全画面共通の store に移し、`app/` が 1 か所で出す形 (bulletproof-react と同じ使い方)。得る物: 通知が画面の移動をまたいで残り、feature ごとの通知の配線が消える。代価: 今の Screen のテストのうち通知を見る 2 件の期待が変わる (ADR-0030 の「今のテストが全部通る」と両立しない)、通知をいつ消すかの決まりが新しく要る、利用者に見える得は 2 画面以上の流れが出るまで無い

---
id: adr-0031-frontend-fetch-with-tanstack-query
title: ADR-0031 frontend の取得は TanStack Query を application の中だけで使い、画面へは今の 3 状態の形で返す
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
relates_to: [adr-0032-frontend-long-lived-state-with-zustand]
---

# ADR-0031: frontend の取得は TanStack Query を application の中だけで使い、画面へは今の 3 状態の形で返す

> **TL;DR**: `templates/frontend/{admin,web}` の手書きの取得の hook (`useResource`) を TanStack Query 5 に置き換え、同じ PR で退かす。画面が受け取る形 (`Resource`: loading・error・ready) と、書き込みの流れ (`useMutationFlow`: 確認 → 送信中 → 二重防止 → 通知) は変えない。
> - 既定は今の動きに合わせる: 再試行なし、タブに戻ったときの再取得なし、画面を閉じたらキャッシュを捨てる (開き直すと読み込み中から)。動きが変わるのは 1 点で、書き込みの後の読み直しで画面全体が読み込み中に戻らなくなる (前の一覧のまま、届いたら差し替わる)
> - ADR-0030 だけを承認し、この ADR を見送ることもできる

```mermaid
flowchart LR
  VM["画面の hook<br/>(ADR-0030)"] -->|Resource を受ける| L["feature の取得の hook △<br/>use〈Feature〉List"]
  L -->|鍵と取得の関数を渡す| AD["shared の adapter ★<br/>useQueryResource"]
  AD -->|useQuery で読む| T[("TanStack Query の<br/>キャッシュ")]
  M["feature の書き込みの hook △<br/>use〈Feature〉Mutation"] -->|終わったら鍵を無効にする| T
  PR["shared の QueryProvider ★"] -->|client を配る| T
  OLD["shared の useResource<br/>手書きの取得"] -.->|同じ PR で消す| AD
```

図の読み方: 実線は「使う」向きで、線の語がすること。★ = 足す、△ = 中身を変える。点線は置き換え。

## 関連

- **上流 (depends_on)**: ADR-0030 (取得と書き込みの hook の置き場 `application/`、`Resource` の型を `shared/domain` に置く決定、lint の設定)
- **下流**: ai 側の検査仕様 (索引が出す) / `templates/frontend/README.md`

## Status

2026-11-09 提案。ADR-0030 の評価 1 回目で、取得の置き換えは別の決定として切り出すことになった。状態の写し方と既定は、評価の実測 (既定の再試行・投げない失敗・再取得中の状態・画面の開き直し) を受けて開発部門が決めた。CEO の判断待ち。

## Decision

| 決めた | (1) 取得は `@tanstack/react-query` (5 系) を `application/` の中だけで使う。feature の取得の hook は `shared/application/` の adapter の hook (`useQueryResource`) を通し、画面へは今の `Resource` の形で返す。サーバーのデータの置き場はこのキャッシュだけで、ほかの store (ADR-0032) に写さない。(2) 状態の写し方: 初回の取得中 = loading、読めた = ready、裏の再取得中 = ready のまま (前の結果を出す。印は持たない)、失敗が確定 = error (前の結果が残っていても出さない)。`reload` を呼んだときだけ、終わるまで loading にする。(3) 既定: 再試行なし、タブに戻ったときの再取得なし、古さの猶予 0 (読み始めるたびに取り直す)、画面を閉じたら結果を捨てる (開き直すと今と同じく読み込み中から始まる)、通信できないときは止めずに失敗にする。本番とテストで同じ値。(4) endpoint は今のまま失敗を投げずに返す。adapter が、失敗の結果を専用の Error にして投げ直し、`Resource` の error (`status`・`error`) に戻す。(5) 鍵は feature ごとに 1 ファイルに置き、先頭を feature 名にする。書き込みの後は feature 名の接頭辞で無効にする。(6) Provider (`QueryProvider`) は `shared/application/` に置き、`app/` の Provider の積み重ねが積む。(7) 手書きの取得の hook (`useResource`) は同じ PR で消す。`useMutationFlow` は残す。ファイル名は ADR-0033 による (見送るなら今の形の名前) |
|---|---|
| なぜ | 手書きの取得 (重なった要求の捨て方・再取得) は TanStack Query が持つ機能で、admin と web に同じ写しが 2 つある。書き込みの後の読み直しを鍵の無効化で書けるので、再取得の関数を画面から書き込みの hook へ渡さなくてよくなる。同じ一覧を 2 か所で同時に読んでも要求は 1 回になる。既定のままにしない理由は実測: 既定の再試行だと失敗の確定まで 4 回・約 7 秒かかる (今は 1 回で error を出す)。失敗を投げずに返すと TanStack の状態は成功になる。再取得中を loading に写すと、タブに戻るたびに画面全体が読み込み中になる。既定のままキャッシュを残すと、雛形は経路を替えても Provider を外さないので、画面を開き直したときに読み込み中が出ず、前の一覧が先に出て操作もできてしまう |
| 捨てた | `useResource` を直して使い続ける (ADR-0030 の PR で deps の違反は直るので、見送っても lint は通る。写しが 2 つ残る) / 書き込みも `useMutation` に替える (確認 → 送信中 → 二重防止 → 通知 は画面の手順で、TanStack Query に無い。替える得が無い) / TanStack の既定のまま使う (上の実測) / 再取得中を loading に写す (同上) / 失敗を投げずに値として持つ (再取得の失敗で前の結果が失敗の値に置き換わり、TanStack の error の状態が使えない) / 裏の再取得中の印を `Resource` に足す (今は使う画面が無い) / 画面や部品が `useQuery` を直接呼ぶ (ADR-0030 の決定 1・3 に反する) |
| 効く所 | `templates/frontend/admin`・`web` の `shared/application` (adapter と Provider を足し、手書きの取得の hook を消す)・`shared/test-support` (テスト用の Provider)・`app/` の Provider の積み重ね・feature の取得と書き込みの hook・`package.json`、`templates/frontend/README.md` の木。土台が変わるので、Igeta の版の「破壊的変更」に移行の案内を書く |
| 見直し | 画面をまたいで結果を残したい案件が出たとき (キャッシュを捨てるまでの時間を伸ばし、開き直しで前の結果が先に出る動きを受け入れるか、印を足すかを決める) / 裏の再取得中の印が要る画面が 2 件出たとき (`Resource` に印を足す) / タブに戻ったときの再取得や再試行が要る案件が出たとき (既定を app で上書きする口を足す) / 無限スクロールや楽観の更新が要る feature が出たとき (adapter を通さない書き方の決まりを足す) |

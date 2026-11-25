---
id: adr-0035-frontend-feature-dependencies
title: ADR-0035 frontend の feature 間の依存は、dependency-cruiser の許可リスト 1 か所で縛る。shared に入れてはいけない物を決める
type: adr
kind: adr
arc42: 9
status: proposed
canonical: true
owners: [eng]
created: 2026-11-23
proposed: 2026-11-23
awaiting: CEO
depends_on: [adr-0030-frontend-logic-out-of-ui]
relates_to: [adr-0034-frontend-next-variant, adr-0014-templates-tree]
---

# ADR-0035: frontend の feature 間の依存は、dependency-cruiser の許可リスト 1 か所で縛る。shared に入れてはいけない物を決める

> **TL;DR**: feature から別の feature への import は既定で禁止にし、許す向きを `.dependency-cruiser.cjs` の表 `ALLOWED_FEATURE_DEPENDENCIES` 1 つに書く。雛形の表は空。admin・web・next の 3 変種に同じ形で入れる。
> - shared の基準に「入れてはいけない物」を 4 つ足す: 業務の語を知る画面と部品、feature の手順、2 つ目の使い手が居ない業務の物、業務の語を知る状態。迷ったら feature に置き、2 つ目の使い手が現れる PR で下ろす
> - feature の登録制は作らない (既定が禁止なので、表に無い feature は他を読めない)。ESLint の表にもしない (向きは dependency-cruiser が既に持つ)

```mermaid
flowchart LR
  APP["app/<br/>全部の口を読める"] -->|"画面を描く・部品を合成する"| A["feature A"]
  APP -->|"画面を描く"| B["feature B"]
  A -.->|"表に書いた向きだけ<br/>相手の口だけ"| B
  A -->|"値・形・文言・業務の語を知らない口"| SH["shared/<br/>葉 (何も知らない)"]
  B -->|"同上"| SH
  T[("ALLOWED_FEATURE_DEPENDENCIES<br/>.dependency-cruiser.cjs の表 1 つ")] -.->|"許す"| A
```

図の読み方: 実線は既定で許す向き。点線は表に行を書いたときだけ許す向き。shared からは矢印が出ない。feature をまたぐ合成 (ある画面に別の feature の部品を渡す) は app だけがする (今の雛形の決まりのまま)。

## 関連

- **上流 (depends_on)**: ADR-0030 (frontend の 4 層と dependency-cruiser の 12 本。この ADR は規則 8 を変える)
- **並ぶ物**: ADR-0034 (next の変種。口が `index.ts` と `server.ts` の 2 つになる) / ADR-0014 (足すときに古い物を退かせる。ここで退かせる物は規則 8 の今の文面)
- **下流**: ai 側の検査仕様 (索引が出す) / `templates/frontend/README.md` の「層の決まり」と「feature 間は 3 経路」

## Status

2026-11-23 提案。CEO の指摘 (先に試した構成の設計に対して「feature 間依存が気になる」「共通の置き場が無い」) を受け、Igeta の 3 変種に効く決まりとして開発部門が決めた。許可リストを持つことと、shared の「入れてはいけない物」は先に試した構成の設計から一般化した。書く場所 (dependency-cruiser) と登録制を作らないことは、この ADR で新しく決めた。CEO の判断待ち。決めてほしいことが 1 つある (下の節)。

## Decision

| 決めた | (1) feature から別の feature への import は既定で禁止。許す向きは `.dependency-cruiser.cjs` の先頭の表 `ALLOWED_FEATURE_DEPENDENCIES` (feature 名 → 読んでよい feature 名の配列) 1 つに書き、規則 8 (`other-features-through-index-only`) を「表にある向きだけ、相手の口だけ」に書き換える。口は `index.ts` (next は `server.ts` も)。雛形の表は空。(2) 表の行には、なぜその向きが要るかを 1 行のコメントで書く。A→B と B→A を両方書いた表は、設定を読むときに投げる (循環は規則 12 も落とす)。(3) 規則はテストのファイルにも掛ける (他の feature の中身を試験から読まない)。`app/` は今のまま全部の feature の口を読める。(4) feature の登録制は作らない。(5) shared に入れてはいけない物: (a) 業務の語を知る画面と部品 (状態の印に業務の語を当てた部品は feature に置く。業務の語を知らない印の部品は shared のまま)、(b) feature の手順 (取得・書き込み・Server Action・承認の流れ。shared は feature を import しないので、手順を置くと矢印が逆になる)、(c) 業務の語を知り、使い手が 1 つの物 (「いつか他でも使う」で上げない。2 つ目の使い手が現れる PR で下ろす)、(d) 業務の語を知る状態 (store は feature の `application/store/`。ADR-0032)。今の「業務の語を知らない物は、使い手が 1 つでも shared が既定」は変えない。(6) shared の中が 7 本を超えたら、層の下を概念のフォルダで分ける (今の置き場の検査のまま) |
|---|---|
| なぜ | 今の雛形は「他の feature へは口だけ」と「循環なし」を落とすが、どの feature がどれを読んでよいかは決めていない。1 本入ると、次の PR は表を見ずに同じ口へ足していく。先に試した構成では、セッションの読み取りのためだけに 4 つの feature がログインの feature を、管理者の判定のためだけに 2 つの feature が管理の feature を読んでいた。どれも shared に下ろせる物で、表が無いと誰も止めなかった。dependency-cruiser に書く理由: 層の向きの 12 本が既にここにあり (ADR-0030 は同じ理由で eslint-plugin-boundaries を捨てた)、動的な `import()` も見え、表を 1 つの object で書ける。ESLint の `no-restricted-imports` で書くと、feature ごとに掛ける file の glob が違う設定の object が要り、動的な `import()` を見ない。登録制を作らない理由: 先に試した構成で登録制が要ったのは、移行中の違反を warn で残しつつ新しい feature だけを error で止めるためで、雛形から始める app には移行の違反が無い。既定が禁止なら、表に無い feature は他の feature を読めない |
| 捨てた | ESLint の表に書く (先に試した構成の形。上の理由) / eslint-plugin-boundaries (ADR-0030 で捨てた) / feature の登録制 (上の理由) / 表を持たず、口だけを守る (今の形。上の理由) / 合成を全部 app へ上げ、表を常に空にする (先に試した構成で比べた案。部品に渡す値と関数が増え、page や app が殻でなくなる) / shared の基準を人のレビューだけにする (入れてよい物は今も書いてあり、入れてはいけない物が無いので、ごみ箱になる向きを止められない) |
| 効く所 | `templates/frontend/admin`・`web`・`next` の `.dependency-cruiser.cjs` (表と規則 8)、`templates/frontend/README.md` の「層の決まり」の 8 番と「feature 間は 3 経路」と、shared の基準の節。1 単位は他の feature を読まないので、古い土台に新しい 1 単位を展開しても落ちない。土台の `.dependency-cruiser.cjs` を写し直した app は、今ある feature 間の import を表に書くまで落ちる (Igeta の版の README に移行の案内を書く) |
| 見直し | 1 つの app で表の行が 5 を超えたとき (feature の切り方を見直す) / 試験の `vi.mock` の文字列で他の feature の中身を差し替える例が実物で出たとき (dependency-cruiser は文字列を見ないので、止め方を足す) / backend の module に同じ表が要る例が出たとき |

## 決めてほしいこと

- admin と web にも入れるか (CEO 判断)。この ADR は「3 変種に入れる」で書いた。得: 3 変種の `.dependency-cruiser.cjs` と README の規則 8 が同じ文面になる。代価: 実装の PR が 1 本増え (PR #54 の雛形 2 種の PR の後)、土台を写し直す既存の app に移行の手間が出る。next だけに入れる場合は、admin と web の規則 8 は今のまま

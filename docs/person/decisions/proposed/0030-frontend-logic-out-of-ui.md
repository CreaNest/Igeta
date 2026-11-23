---
id: adr-0030-frontend-logic-out-of-ui
title: ADR-0030 frontend の状態と手順は application の hook に置き、見た目のファイルが使える hook と import を ESLint で絞る
type: adr
kind: adr
arc42: 9
status: proposed
canonical: true
owners: [eng]
created: 2026-11-09
proposed: 2026-11-09
awaiting: CEO
depends_on: [adr-0014-templates-tree]
relates_to: [adr-0012-persistence-library]
---

# ADR-0030: frontend の状態と手順は application の hook に置き、見た目のファイルが使える hook と import を ESLint で絞る

> **TL;DR**: `templates/frontend/{admin,web}` の feature の見た目 (`presentation/`) から、状態 (`useState`)・検証の呼び出し・送信の分岐を抜く。画面ごとの hook と入力欄の hook を `application/` に足し、Screen はその hook を 1 本呼んで部品に props を渡すだけにする。
> - 機械で止める範囲: 見た目のファイルが `react` から import できる物と呼べる hook (許可リスト)、domain の関数の import、`await`、関数の中の、本体が `{}` の関数、一覧にした global (通信と DOM の 10 個)。`@igeta/eslint-config` の `react` の設定 (0.3.0) に置き、雛形の検査に lint を足す。止まらない書き方 (props だけの計算、部品の外の関数に書いた手順、一覧に無い global など) は人のレビューで見る (一覧は ai 側の検査仕様)
> - 4 層・公開面・domain の検証の純関数・dependency-cruiser の 12 本・Vite + React は変えない。取得の置き換え (TanStack Query) は ADR-0031、画面より長く生きる状態 (zustand) は ADR-0032、ファイルの名前は ADR-0033 に分けた (0033 を見送ると、名前は今の形のままで、足す hook は `application/query/`・`state/` のフォルダに割る)

```mermaid
flowchart LR
  subgraph P["presentation (見た目)"]
    S["screen の Screen △<br/>部品を並べるだけ"]
    C["components の Row・Form・Toolbar △ と Table ★<br/>props を描く"]
    RV["shared の ResourceView ★<br/>読み込み中・エラー・中身を出し分ける"]
  end
  subgraph A["application (状態と手順)"]
    VM["画面の hook ★<br/>use〈Feature〉Screen"]
    FM["入力欄の hook ★<br/>use〈Feature〉Form"]
    Q["取得と書き込みの hook △"]
  end
  S -->|1 本だけ呼ぶ| VM
  S -->|props を渡す| C
  S -->|Resource を渡す| RV
  VM -->|呼ぶ| FM
  VM -->|呼ぶ| Q
  FM -->|検証を呼ぶ| V["domain の検証<br/>純関数"]
  Q -->|API を呼ぶ| E["infrastructure の endpoint・mapper"]
```

図の読み方: 矢印は「import して使う」向きで、線の語がすること。★ = 足す、△ = 中身か置き場を変える、印なし = 変えない。components は Screen も hook も import しない。

## 関連

- **上流 (depends_on)**: ADR-0014 (templates の木と置き場の検査。`frontend` の第 2 階層の登録は admin だけ)。web の雛形とその登録は、先に入る別の PR (#49) が足す。この ADR は #49 が main に入ることを前提にする
- **下流**: ADR-0031 (取得の置き換え) / ADR-0032 (画面より長く生きる状態) / ADR-0033 (ファイルの名前) / ai 側の検査仕様と解説 (索引が出す) / `templates/frontend/README.md` / `library/eslint-config`

## Status

2026-11-09 提案。CEO の依頼 (UI にロジックを置かず、hook と validation.ts に責務で分ける。参考の repo を多く調べる) を受け、細目は開発部門が決めた。評価 1 回目の指摘 (機械で止まる範囲の書き方・feature の木・配り方) を反映し、取得の置き換えを ADR-0031 に分けた。評価 2 回目の指摘 (止まらない書き方の一覧・緩める設定の範囲・同梱した tgz の検査) を反映した。評価 3 回目の後、CEO の指摘 (ある案件で、ファイルの名前から層と関係が読めなかった) を受けた名前の決まりは、ADR-0033 に分けた。CEO の判断待ち。
2026-11-23: 「捨てた」の「Next.js に替える」は admin と web についてのまま。server 側の機能を使う app のための Next の変種は ADR-0034 (提案) が別に足す。dependency-cruiser の規則 8 は ADR-0035 (提案) が許可リストの形に変える。

## Decision

| 決めた | (1) Screen が呼ぶ hook は自分の画面の hook (`use<Feature>Screen`。`application/` に置く) 1 本だけ。絞り込みの文字・入力欄の開閉・表示する行・行ごとの表示用の値 (印の語と色・押せるか) は、この hook が作って返す。(2) 入力欄の値・誤り・送信は入力欄の hook (`use<Feature>Form`。`application/` に置く) が持ち、domain の検証 (npm を使わない純関数) を呼ぶ。値と誤りは、入力欄を閉じるとき (やめる・送れた) に空へ戻し、送信の失敗と検証の誤りでは残す。(3) components は hook を呼ばず (`useId` だけ可)、値と関数を props で受ける。入力欄の DOM の購読 (admin の `s-*`) は `shared/presentation` の部品 (`TextField`・`DateField`) に包む。(4) 見た目は domain を型でだけ import する。(5) 読み込み中・エラー・中身の出し分けは `shared/presentation/ui/state/` の `ResourceView` が持ち、`Resource` の型は `shared/domain` に置く。(6) (1)〜(5) のうち機械で止められる物を `@igeta/eslint-config` の `react` の設定 (0.3.0、別ファイル) に置き、雛形に `eslint.config.js` と `lint` を足し、雛形の検査 (`check-templates`) の画面の 2 変種に lint の手順を足す。(7) `@igeta/eslint-config` は npm に公開するまで、`npm pack` の tgz を雛形の土台に同梱して `file:` で入れる (検査と利用 repo で同じ入れ方)。ファイルの名前は ADR-0033 による (この ADR の決定は役割の名前で書いてあり、0033 を見送っても成り立つ)。0033 を見送る場合は、`application/` の hook を `query/` (取得・書き込み) と `state/` (画面・入力欄) のフォルダに割る。今の置き場の検査は `use-` を接頭辞に数えるので、直下に hook を 4 本並べると落ちる |
|---|---|
| なぜ | 今の雛形は層の向き (どのフォルダがどれを import するか) を 12 本で落とすが、ファイルの中は落とさない。実物の Screen は `useState` を 2 つ持ち、Form は検証の呼び出しと送信の分岐を持つ。公開 repo 3 件 (bulletproof-react・cal.com・workout-cool) を開くと、取得と書き込みは hook に出しているが、component は自分で hook を呼び、状態と送信の分岐も持っていた。部品から hook を無くして画面の hook を 1 本にするのは、どの repo もしていない Igeta 独自の決まりで、得る物は 2 つ: 見た目のファイルを Provider なしで描ける、状態と手順のテストが hook に集まる。代価も 2 つ: 入力欄の値と誤りの寿命を hook が管理する (今は Form が消えれば消える。閉じるときに空へ戻す手順が要る)、入力の 1 打鍵ごとに画面の hook が走り直す (行の値を `useMemo`、Row を `memo` にして止める。100 行・3 打鍵での行の描き直しは、今 0 回・手当てなし 300 回・手当てあり 0 回の実測) |
| 捨てた | FSD の 6 層に組み替える (backend の 4 層の鏡と 2 軸になり、expand と検査の path が全部動く) / 層の名前を `hooks/`・`ui/`・`api/` に替える (同上。依頼の「hooks」は `application/`、「validation.ts」は `domain/` の検証の純関数として既にある) / 部品が `shared/presentation` の DOM 用の hook を直接呼ぶのを許す (許す hook の名前が増え続ける。部品に包めば admin と web の feature が同じ形になる) / react-hook-form (admin の `s-*` 入力欄は `register` の前提 (素の input) と合わない。web では使えるが、admin と web を同じ形に保つ。入力欄が少ない雛形は手書きの hook で足りる) / zod を frontend の domain に入れる (domain は npm を使わない、という既存の検査 5 番に例外が要る。項目ごとに誤りを集める検証は `shared/domain/field-parse` の純関数で既に書けている) / eslint-plugin-boundaries (向きは dependency-cruiser が既に落とす) / 自作の ESLint 規則 (標準の規則と eslint-plugin-react-hooks で書ける) / npm 公開を待つ (時期は ADR-0012 で未決) / Next.js に替える (backend が別の service で、server 側の機能を使わない) / 人のレビューだけに任せる |
| 効く所 | `templates/frontend/admin`・`web` の feature 1 単位 (画面と入力欄の hook を足す) と `shared/domain`・`shared/presentation/ui`・`shared/application`、`templates/frontend/README.md` の木と書き方の決まり、`library/eslint-config` (0.3.0 の `react` の設定)、`src/checks/templatesSteps.ts`。土台が変わるので Igeta の版を上げ (0.7.0)、README の「破壊的変更」に移行の案内を書く |
| 見直し | 画面の hook を行数の上限 (150 行) で割ることになった feature が 2 件出たとき (画面を割るか hook を割るかの決まりを足す) / 人のレビューに残した書き方が実物で 2 件見つかったとき (止める規則を足す) / `@igeta/eslint-config` を npm に公開したとき (tgz の同梱をやめる) / web だけで入力欄の多い画面が出たとき (react-hook-form を見直す) / OpenAPI から作る契約の package を入れるとき (infrastructure の dto が替わる。層は変えない) |

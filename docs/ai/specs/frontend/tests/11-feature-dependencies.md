---
id: test-frontend-feature-dependencies
title: テスト仕様 — frontend の feature 間の依存の許可リストと、shared に入れてはいけない物 (規則 D1〜D6・設定案)
type: design
kind: test-spec
context: frontend
arc42: 10
id_prefix: TST
status: draft
canonical: true
owners: [eng]
created: 2026-11-23
depends_on: [adr-0035-frontend-feature-dependencies]
relates_to: [test-frontend-next-variant-tree, test-frontend-next-variant-checks, test-frontend-logic-out-of-ui, test-frontend-zustand-store]
---

# テスト仕様 — frontend の feature 間の依存の許可リストと、shared に入れてはいけない物

> **TL;DR**: ADR-0035 を、規則 D1〜D6・dependency-cruiser の設定案・shared の基準の表・テストで固定する。feature 間の import は既定で禁止、許す向きは `.dependency-cruiser.cjs` の表 1 つ。雛形の表は空。
> - admin・web・next の 3 変種で同じ文面にする。next だけが口を 2 つ (`index.ts`・`server.ts`) 持つ
> - shared の「入れてはいけない物」4 つは人が見る。機械で止まるのは「shared は feature と app を知らない」(規則 9) から外れる物だけ

## 関連

| 区分 | 文書 | 対応 ID |
|---|---|---|
| 上流 (depends_on) | [ADR-0035](../../../../person/decisions/proposed/0035-frontend-feature-dependencies.md) 決定 1〜6 | ADR-0035 |
| 関連 | [09 Next の変種の木](./09-next-variant-tree.md) (X8) / [10 Next の変種の検査](./10-next-variant-checks.md) (5 節の PR 5) / [01 feature の木](./01-logic-out-of-ui.md) / [05 store](./05-zustand-store.md) (Z2) | X・P・Z |
| 下流 | `templates/frontend/{admin,web,next}/.dependency-cruiser.cjs`・`templates/frontend/README.md` | TST-* |

## 0. 規則

| # | 規則 | 止める物 |
|---|---|---|
| D1 | `src/features/<a>/` から `src/features/<b>/` (a ≠ b) への import は、表 `ALLOWED_FEATURE_DEPENDENCIES` に `a: [..., 'b']` があり、行き先が b の口 (`index.ts`、next は `server.ts` も) のときだけ許す | dependency-cruiser の規則 8 (書き換え) |
| D2 | 表の行の横に、なぜその向きが要るかを 1 行のコメントで書く | 人 |
| D3 | 表に a→b と b→a を両方書かない。表のキーと値は、実在する feature のフォルダ名だけ | 設定を読むとき投げる (2 節の関数) |
| D4 | D1 はテストのファイルにも掛ける。`app/` は全 feature の口を読める (今のまま) | dependency-cruiser |
| D5 | shared に入れてはいけない物は 3 節の 4 つ。迷ったら feature に置き、2 つ目の使い手が現れる PR で下ろす | 人。規則 9 (shared は feature と app を知らない) が一部を止める |
| D6 | feature の登録制は作らない。表に無い feature は他の feature を読めない (既定が禁止) | D1 |

## 1. 設定案 (`.dependency-cruiser.cjs` の先頭)

```js
// feature → 読んでよい feature。行ごとに理由を 1 行書く。雛形は空。
const ALLOWED_FEATURE_DEPENDENCIES = {
  // 'order-review': ['order-lines'], // 確認の画面が一覧の表示の部品を出すため
};
```

- 規則 8 は表から作る 3 種の `forbidden` にする (`$1` だけでは許す組を書けない)。(a) 表の key でない feature を from にし、他の feature への import を全部禁じる一般の規則 1 本 (`to: ^src/features/(?!$1/)`)。(b) 表の key ごとに 1 本: その feature から、値の feature 以外の feature への import を禁じる。(c) from に `app/` も含め、行き先の feature の口 (`/index\.ts$`、next は `/(index|server)\.ts$`) でない物を禁じる「相手の口だけ」の規則 1 本。評価が dependency-cruiser 16.10.4 で動かし、5 通り (表にある a→b の口は通る、a→b の深い import・b→a・表に無い c→b・page から loader は落ちる) が意図どおりになった
- 表から許す組を作る関数と D3 の確かめは、同じ `.dependency-cruiser.cjs` の中に 15 行ほどで書く (別の file にすると設定が 2 か所になる)
- 規則 8 の今の名前 (`other-features-through-index-only`) は `features-through-allowed-ports-only` に変える。README の 12 本の 8 番の文面も同じ PR で直す
- 動的な `import('@/features/…')` も dependency-cruiser は数える。`vi.mock('@/features/…')` の文字列は数えない (人が見る。ADR-0035 の見直しの条件)

## 2. 表を読むときの確かめ

| 場面 | 振る舞い |
|---|---|
| 空の表 | 規則 8 は「他の feature を一切読まない」 |
| `a: ['b']` と `b: ['a']` | 投げる (`ALLOWED_FEATURE_DEPENDENCIES に a⇄b の両向き`) |
| `a: ['a']` | 投げる (自分は書かない) |
| 実在しない feature 名 | 投げる (`src/features/` のフォルダを読んで照らす) |

## 3. shared の基準

入れてよい物 (今の README のまま): 2 つ以上の feature か、feature と app が使う値・形・文言。業務の語を知らない口と部品 (使い手が 1 つでも shared が既定)。

| # | 入れてはいけない物 | 例 (一般化) | 置き場 |
|---|---|---|---|
| (a) | 業務の語を知る画面と部品 | 注文の状態の語を当てた印の部品 (語を引数で受ける `status-badge` は shared のまま) | その feature の `presentation/components/` |
| (b) | feature の手順 | 取得・書き込み・Server Action・承認の流れ | その feature の `application/` |
| (c) | 業務の語を知り、使い手が 1 つの物 | 1 つの feature だけが使う表示名の表 | その feature の `domain/` か `application/` |
| (d) | 業務の語を知る状態 | 下書きの store | その feature の `application/store/` (ADR-0032) |

- 先回りで上げない: 2 つ目の使い手が現れる PR で shared に下ろし、同じ PR で元の置き場から消す (2 つの置き場を残さない)
- shared の層の下が 7 本を超えたら、概念のフォルダで分ける (今の置き場の検査のまま)

## 4. テストケース一覧

| ID | 層 | 対象 | 前提 (Given) | 操作 (When) | 期待結果 (Then) | 対応 |
|---|---|---|---|---|---|---|
| TST-101 | 結合 | 空の表 | 展開した feature `a`・`b` | `a` の hook が `@/features/b` を import して `depcruise` | 落ちる | D1・D6 |
| TST-102 | 結合 | 表に行 | `a: ['b']` | 同じ import | 通る。`@/features/b/domain/b-model` を import すると落ちる (口でない) | D1 |
| TST-103 | 結合 | next の口 | `a: ['b']`、next | `a` の screen が `@/features/b/server` を import | 通る | D1 |
| TST-104 | 単体 | 表の確かめ | 2 節の 4 場面 | 設定を読む | 2 節のとおり | D3 |
| TST-105 | 結合 | 雛形 | 展開と登録の後の admin・web・next | `check-templates` | 規則 8 の違反 0 | D1 |

## 5. 否定テスト (必須)

| ID | 観点 | ケース | 期待結果 |
|---|---|---|---|
| TST-301 | 逆向き | `a: ['b']` で、`b` が `@/features/a` を import | 落ちる |
| TST-302 | 試験から中身 | `a` の spec が `@/features/b/application/use-b-list` を import | 落ちる (D4) |
| TST-303 | 動的な import | `a` が `await import('@/features/b')` (表に無い) | 落ちる |
| TST-304 | 文字列の差し替え | `a` の spec が `vi.mock('@/features/b/infrastructure/b-endpoint')` | 機械は通す。人が見る |
| TST-305 | shared に手順 | `shared/application/` に、ある feature の書き込みの流れを置く | 規則 9 は通す (feature を import しなければ)。人が見る (D5 の (b)) |

## 6. トレーサビリティ

| 確認 | 結果 |
|---|---|
| ADR との対応 | 決定 1 = D1・1 節 / 決定 2 = D2・D3・2 節 / 決定 3 = D4 / 決定 4 = D6 / 決定 5・6 = D5・3 節 |
| 実装 | 検査仕様 10 の 5 節の PR 5 (admin・web)。next は PR 7 で同じ設定を持って入る |
| 前提と未確認 | 作り手は動かしていない。1 節の 3 種の規則の形は評価が dependency-cruiser 16.10.4 で動かした。2 節の表の確かめの関数は未実測。先に試した構成で数えた依存 (セッションのための 4 本・管理者の判定のための 2 本) はその構成の数で、Igeta では数えていない |

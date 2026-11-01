---
id: test-glossary
title: テスト仕様 — 用語集の英語識別子とコードの突き合わせ (GlossaryCheck)
type: design
kind: test-spec
context: shared
arc42: 10
id_prefix: TST
status: draft
canonical: true
owners: [eng]
created: 2026-11-01
depends_on: [adr-0020-glossary-identifiers]
relates_to: [test-init-scaffold]
---

# テスト仕様 — 用語集の英語識別子とコードの突き合わせ (GlossaryCheck)

> **TL;DR**: ADR-0020 の決定 1・3・5・6・7 を、規則 GL1〜GL11 とテスト TST-101〜120 で固定する。図は使わず、用語集の識別子とソースの名前を正規表現で直接突き合わせる。
> - 範囲の既定は `igeta expand` の展開先。設定は `.igeta.json` の `glossary` (`source`・`domain`・`exclude`・`suffixes`)
> - 指摘は Igeta 1.0.0 より前は警告、1.0.0 から違反。init 直後 (用語集の行 0・コード 0) は何も出さない

## 関連

| 区分 | 文書 | 対応 ID |
|---|---|---|
| 上流 (depends_on) | [ADR-0020](../../../../person/decisions/accepted/2026/0020-glossary-identifiers.md) 決定 1・3・5・6・7 | ADR-0020 |
| 下流 | `src/checks/GlossaryCheck.ts`・`src/checks/glossary/`・`src/core/{Glossary,GlossaryConfig,SourceNames}.ts` と各 `*.test.ts` | TST-* |

## 0. 規則

| # | 規則 |
|---|---|
| GL1 | 新しい構成の repo だけ。`person/design/shared/` の直下の `kind: glossary` の文書が 0 本・2 本以上なら指摘し、GL2〜GL8 を当てない。init が 1 本置く |
| GL2 | 「用語」で始まる見出し (番号を除く。題の「用語集」は除く) の節 (下の小見出しを含む) にある、最初の列が `用語` の表を全部読み、行を合わせて検査する。表ごとに `用語`・`英語識別子`・`まとまり`・`定義`・`混同しやすい語` の 5 列が揃わなければ、見出しの行に欠けた列名を出す。最初の列が `用語` でない表 (使い分け・決めてほしいこと) は読まない。英語識別子とまとまりを持つ表が 1 つも無ければ GL3〜GL8 を当てない |
| GL3 | 英語識別子のセル (バッククォートを 1 組外す) が PascalCase・camelCase・`—` のどれか。空・2 つ以上・snake_case・日本語・`<…>` は指摘 |
| GL4 | まとまりのセルが `—` か、`ai/specs/<c>/`・`person/design/<c>/` のフォルダ名 (`shared`・`tasks` を除く) |
| GL5 | (用語, まとまり) が重複しない。`—` 以外の (識別子, まとまり) が別の用語で重複しない |
| GL6 | PascalCase の識別子 I は、`source ∪ domain` の export の宣言 (TS の `class`・`interface`・`type`・`enum`、Rust の `pub` の `struct`・`enum`・`trait`・`type`) に無ければ指摘。コメントの行 (`//`・`/*`・`*` で始まる) は読まない。まとまり c の行は、まとまり c のファイルだけを数える |
| GL7 | camelCase の識別子 I は、I・`toSnake(toKebab(I))`・`toKebab(I)` のどれかが範囲のファイル (加えて `.sql`) に語として (前後が英数字・`_`・`$`・`-` でない) 出なければ指摘。コメントの行とまとまりは GL6 と同じ |
| GL8 | `domain` から `exclude` を除いた範囲の export の宣言 N は、ファイルのまとまりか `—` の行の PascalCase の I で、`N == I` か `N == I + S` (S は `suffixes`) なら足りる。無ければ宣言の行を指摘 |
| GL9 | `kind: domain-model` の文書に H2 `用語の対応`、`kind: context-contract` の文書に H2 `用語` (番号付きも) が残れば指摘 |
| GL10 | GL1〜GL9 の指摘は、Igeta の版が 1.0.0 より前なら警告、以降なら違反。指摘があって版が読めなければ検査不能 1 件 |
| GL11 | (a) 識別子の行が 0 で `domain` の export も 0 なら何も出さない (b) 識別子の行があるのに範囲のファイルが 0 なら GL6・GL7 を当てず警告 1 件 (c) `domain` が既定のまま 0 件で `source` が 1 件以上なら警告 1 件 (d) `domain: []` は GL8 を当てない。(b)(c) は全版で警告。`glossary` の形の誤りは検査不能 1 件 |

ファイルのまとまりは path の `modules/<m>/` の `<m>` で、`_` を `-` に戻して読む (Rust の mod は expand が snake にする)。`modules/` を含まないファイルは、まとまり `—` の行とだけ照合する。
読む拡張子は `.ts`・`.tsx`・`.rs` (GL7 は加えて `.sql`。`.sql` は `--` で始まる行もコメントとして読まない)。node_modules・dist・点で始まるフォルダ、テストのファイル (`DEFAULT_TEST_GLOBS`)、`test-support/` の下と `*.test-support.*` は読まない (テストの補助にしかない型で GL6 を満たさない)。

## 1. テストケース一覧

| ID | 規則 | 入力 (架空) | 期待 |
|---|---|---|---|
| TST-101 | GL6〜GL8・既定の範囲 | 一時ディレクトリに hono・nestjs・rust を 1 つずつ別の root に、frontend を hono の root に本当に展開 (`--app shop --context stock-item --aggregate location --feature location`)。用語集は `Location` (stock-item)・`name`・`status`、`ai/specs/stock-item/` を置く | 3 つの root とも指摘 0。展開された path が設計の一覧と同じ |
| TST-103 | GL7 | `reservedAt` が TS の property / rust の項目 `reserved_at` / `.sql` の列にだけ | 指摘 0 / 0 / 0 |
| TST-104 | GL6 | まとまり `—` の `Room` が billing の module にだけ / まとまり stock-item の `Location` が rust の `stock_item/` に | 指摘 0 / 0 |
| TST-105 | GL8 | `exclude` を `[]` にした TST-101 の木 | hono・nestjs は指摘 0 (`Repository`・`AlreadyClosedError` は既定の `suffixes`)。rust は `TransitionError`・`DomainError` の 2 件 |
| TST-106 | GL1・GL11 | init 直後。版 0.6.0 と 1.0.0 | 違反 0・警告 0 (両方) |
| TST-107 | GL1 | 旧い構成 / docs 無し | 何も読まない |
| TST-108 | GL11 | `glossary.domain: []`、domain に用語集に無い export | 指摘 0・警告 0 |
| TST-117 | 回帰 | docs-check を通す「警告 0」の木 (`DocsCheck.test.ts` の `makeV4Root`・`RoleBoundaryCheck.test.ts` の nonDocPaths の木・init の TST-101) | 用語集を足した木で緑 |
| TST-118 | GL11 | 版 1.0.0 で init した直後の repo の docs-check | 違反 0 |
| TST-119 | 既定の範囲 | `apps/shop/frontend/admin/src/x.ts`・`apps/shop/backend/src/modules/a/domain/b.ts`・`apps/shop/mobile/ios/x.swift`・`apps/shop/src/x.ts` | source / source と domain / どちらにも当たらない / 当たらない |

## 2. 否定テスト (必須)

| ID | 規則 | 入力 (架空) | 期待 |
|---|---|---|---|
| TST-102 | GL8 | TST-101 の hono の木の `domain/location.ts` に `export type LocationCancellationFee` | 指摘 1 |
| TST-109 | GL1・GL2 | 用語集が無い / 2 本 / 旧い 3 列 | 指摘 1 / 1 / 1 (GL6〜GL8 は当てない) |
| TST-110 | GL3・GL4・GL5 | 識別子の悪い形 5 つ / まとまり `bookng` / 用語の重複と識別子の重複 | 指摘 5 / 1 / 2 |
| TST-111 | GL6 | `Booking` の export 無し / 別の module にだけ / `// export class Booking` だけ / `const Booking =` だけ / `BookingModel` だけ / `test-support/` の下にだけ | 指摘 1 ずつ |
| TST-112 | GL7 | `reservedAt` がどこにも無い / `reservedAtUtc` と `'reservedAtX'` にだけ / `.sql` の `--`・`/* */` の行にだけ | 指摘 1 / 1 / 1 |
| TST-113 | GL8 | `PaymentMethod` (Payment の行無し) / `Reservations` (Reservation の行だけ) / `suffixes` に `Fee` を足して `ReservationFee` | 指摘 1 / 1 / 0 |
| TST-120 | GL2〜GL5 | `## 2. 用語` の下の `### 2.1` に 5 列の表、`## 2b. 用語 (請求)` に snake の識別子の行、同じ節に 4 列の `用語` の表と使い分けの表 | 指摘 2 (識別子の形・4 列の表の見出し)。小見出しと使い分けの表は指摘しない |
| TST-114 | GL9 | domain-model に `## 6. 用語の対応`、contract に `## 3. 用語` | 指摘 2 |
| TST-115 | GL10 | 版 0.6.0 / 1.0.0 / 読めない | 警告だけ / 違反だけ / 検査不能 1 |
| TST-116 | GL11 | 識別子の行があり範囲 0 件 / domain 既定で 0 件・source あり / `source: "apps"`・`suffixes: [1]` | 警告 1 / 警告 1 / 検査不能 1 ずつ |

## 3. すり抜け (機械で見ないもの)

| # | 書き方 | 結果 |
|---|---|---|
| A1 | 識別子を全部 `—` にする | GL8 でドメインの export が全部出る。`domain: []` の repo は抜ける (`.igeta.json` は人の承認のパス) |
| A2 | 短い語幹 `Re` を足す | `Re` の宣言が無ければ GL6 で落ちる。GL8 は完全一致か `suffixes` だけ |
| A3 | 業務の型を ports/・errors/ に置く / `exclude` を広げる | 抜ける (置き場所はレビュー、設定は人の承認) |
| A4 | 1 つのまとまりの型をまとまり `—` で書く | 抜ける (まとまりの付け方は人が見る) |
| A5 | 用語の表をコードフェンスに入れる | 表として読まない → GL2 で落ちる |
| A6 | 同義語を別の用語で同じ識別子に付ける | GL5 で落ちる |
| A7 | 型を既定の範囲の外 (`packages/shared/src/`・`apps/<app>/src/` の直下・`apps/<app>/mobile/`) に置く | GL6 で落ちる。逆向きは抜ける (範囲は `.igeta.json` で足す) |
| A8 | 退いた節の見出しを言い換えて残す | 抜ける |
| A9 | 用語集を 2 本に分ける / まとまりのフォルダに置く | GL1 で落ちる / RoleBoundaryCheck と GL1 で落ちる |
| A10 | camelCase の識別子がソースに実在しない | GL7 で落ちる。別の語の一部やコメントの行にだけあっても落ちる。文字列の中の同名には当たるので抜ける |
| A11 | 用語集にある型をコードから消した / 名前を変えた | GL6 で落ちる。名前を変えた側は GL8 でも出る |
| A12 | 宣言をコメントで残す (`// export class Booking`) | GL6 で落ちる |
| A13 | 用語集に無い派生の業務の型 (`ReservationCancellationFee`) | GL8 で落ちる。`suffixes` に足せば抜ける (設定は人の承認) |
| A14 | camelCase の普通の語 (`name`・`status`) を識別子にする | GL7 は必ず通る (載せる語の判断は人が見る) |
| A15 | テストの補助 (`test-support/`) にだけ型を置く | 読まないので GL6 で落ちる。テストの補助ではない場所に置いた見せかけの型は抜ける |
| A16 | 正規表現が拾わない書き方: `export { X as Y }`・複数行の宣言・属性と同じ行の `pub struct`・`pub unsafe trait`・`pub union`・テンプレート文字列の中の宣言・`/*` の内側で `*` の付かない行・行末のコメントにある camelCase の語 | 宣言の形は GL6 で落ち (見つからない)、GL8 からは抜ける。コメントとテンプレート文字列の中の語は出現に数えるので GL6・GL7 を抜ける (限界。構文木は作らない) |

## 4. トレーサビリティ

| 確認 | 結果 |
|---|---|
| ADR との対応 | ADR-0020 決定 1 = GL1 / 決定 3 = GL2〜GL5・GL7 / 決定 5 = GL9 / 決定 6 = GL6〜GL8・GL11 / 決定 7 = GL10・GL11 |
| テストの置き場 | `src/checks/GlossaryCheck.*.test.ts` (TST-101〜116・TST-118・TST-120)・`src/core/Glossary.test.ts` (GL2 の表の読み方)・`src/core/SourceNames.test.ts` (TST-119)・`src/checks/{DocsCheck,RoleBoundaryCheck}.test.ts`・`src/cli/commands/InitCommand.test.ts` (TST-117。用語集は `src/checks/glossaryDoc.test-support.ts`) |
| 機械で見ないもの | 載せる語の選び方・図のラベル・文字列の中の識別子・`glossary` の範囲を狭める設定。PR レビューで見る |

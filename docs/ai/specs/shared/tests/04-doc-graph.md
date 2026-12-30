---
id: test-doc-graph
title: テスト仕様 — 文書のつながり (依存の向き・索引・まとまりの境界)
type: design
kind: test-spec
context: shared
arc42: 10
id_prefix: TST
status: draft
canonical: true
owners: [eng]
created: 2026-10-02
depends_on: [adr-0002-role-boundary-invariants, adr-0004-folder-internal-structure-and-growth]
relates_to: [adr-0008-human-approval-scope, test-person-form]
---

# テスト仕様 — 文書のつながり (依存の向き・索引・まとまりの境界)

> **TL;DR**: 新しい構成で、文書同士の参照と生成索引が守る決まりの詳細設計。人の文書は AI の文書を指さない、
> AI の作り方は人の決まりに届く、承認済みの ADR は人の決まりの行から引かれている、人のフォルダの生成物は人の文書だけ
> から作る、まとまりをまたぐ参照は約束と地図だけ、の 5 つを `docs-check` と `context-boundary-check` で確かめる

## 関連

| 区分 | 文書 | 対応 ID |
|---|---|---|
| 上流 (depends_on) | ADR-0002 (条件 3・4・11・13・15) / ADR-0004 (決定 3) | — |
| 下流 | `src/checks/{DocGraphCheck,RoleBoundaryCheck,ContextBoundaryCheck}.ts`・`src/core/ContextGraph.ts`・`src/core/LineClassifier.ts`・`src/generators/{ContextFilesModule,ContextSizeModule}.ts` とそのテスト | TST-* |

## 0. 規則

**役割** = docs/ からのパスの第 1 階層 (`person`・`ai`・`client`)。docs/ 直下の生成索引 2 本と `nonDocPaths` は役割を持たない。
**決まりの行**の定義は [テスト仕様 — 人の文書の型](./03-person-form.md) の §0。**本文の行** = 生成区間・コードフェンス・HTML コメントの外の行。
**適用範囲**: G1〜G10・G12・G13 と B1〜B6 は新しい構成の repo だけに当てる。旧い構成の repo の検査と生成物は、いままでと 1 バイトも変えない。変えるのは、旧い構成の警告の 1 文だけ (0.5.0 の文: 「旧い構成です。3 フォルダの構成へ移してください (移行コマンド `igeta docs-migrate` は次の版で入ります)」 → 移行コマンドが入ったので 「旧い構成です。`igeta docs-migrate` を実行する」)。違反の文は、文頭に `[direction]` (G1)・`[reach]` (G3)・`[adr]` (G4) を付ける。G11 は旧い構成にも当てるが、LF で BOM の無い旧い構成の repo では生成物と結果は変わらない。G14 は旧い構成にも当てる。結果が変わるのは、境界を読み違えていた文書だけ。G15 は新しい構成の検査の決まり。

| # | 規則 |
|---|---|
| G1 | 向き: `person` が指してよいのは `person` だけ。`ai` は `person`・`ai`。`client` は 3 つとも。破れば違反 (参照元の行) |
| G2 | G1 の参照は次の 4 種 ((b)〜(d) は本文の行だけを見る): (a) frontmatter の参照の項目 (`depends_on`・`relates_to`・`supersedes`・`superseded_by`・`canonical_for`) (b) リンクと画像 `[…](…)`・`![…](…)` (c) 参照の形のリンクの定義 `[名前]: 行き先` (脚注の定義 `[^名前]:` は除く) (d) 修飾 ID (`<doc-id>/接頭辞-nnn`) の doc-id。(b)・(c) は、解決した先が `docs/ai`・`docs/client` そのものか、その下なら、ファイルが無くても、フォルダでも当たる。裸の ID は `template-check --require-human-review` が修飾を求めるので (d) に帰着する。(a) の値は、行末のコメント (空白と `#` から後ろ) を除いて読む。字下げした `- x` の行は、直前の項目の値が同じ行に書いてあっても、その項目の配列に足す。行末のコメントと継続行は、索引を作るときの読み方と同じ規則にそろえる。直前の項目が (a) の 5 項目でなければ、参照に数えない。(d) は、直前が英数字・`/`・`-` でないものを数える (斜体・太字・インラインコードの中も数える。パスの一部になっているもの (直前が `/`) は数えない)。次は数えない: 行をまたぐ行き先 / 引用やリストの中の参照の定義 / 同じ repo を指す絶対 URL / 字下げの無い frontmatter の配列 / HTML の `a`・`img` |
| G3 | 届く: `ai/specs/**` の文書 (README.md を除く) は、`depends_on` を 1 回以上たどると `person/` の文書に届く。解決できない id と `external:` はたどらない。届かなければ違反 |
| G4 | ADR の引用: status が `accepted`・`amended` の ADR (id が `adr-NNNN-…`) の番号を、`person/requirements/**` か `person/design/**` の決まりの行 (状態が `廃` の行を除く) のどれかが `ADR-NNNN` の形 (大文字。直前が英数字でなく、直後が数字でない) で持つ。無ければ違反 (ADR の 1 行目)。列の数が見出しと合わない行も、決まりの行として数える (列のずれは 03 の P3 が違反にする。G6 も同じ) |
| G5 | ADR の索引は `docs/person/decisions/README.md` の `adr-index` 区間に出す。ADR があるのに README.md が無ければ違反。`docs-graph` が `decisions/README.md` を新しく作るときは、ADR が 1 本も無くても `adr-index` の区間を置く (何回回しても同じ結果になる)。手で書いた README.md に区間が無いときは、ADR の本数によらず、印を足すよう求めて止まる (いままでと同じ) |
| G6 | 仮・未決の一覧: 決定台帳の `tentative-index` 区間に、`person/` の決まりの行で状態が `仮`・`未決` のものを並べる。列は `対象 ID` (修飾 ID)・`状態`・`場所` (`[パス:行](台帳からの相対パス#L行)`)・`決まり` (2 番目のセル)。順は、docs/ からのパスの文字コード順、同じ文書の中は行の順。`ai/`・`client/` からは集めない。0 件なら `_該当なし_`。列の数が見出しと合わない行の状態は、最後のセルの値で決める (ずれた行は 03 の P3 が違反にするので、直るまで一覧に出ないことがある)。`場所` のパスは repo の直下から書き、frontmatter の id が無い文書の修飾 ID はファイル名 (拡張子なし) にする。決定台帳の手書きの表 (DEC・OPEN) と「仮置き」の検査は変えない (OPEN の表は、まだどの文書の行にもなっていない論点に使う) |
| G7 | 索引の行に読み手の表示と凡例を出さない (フォルダが示す)。`docs/person/`・`docs/ai/`・`docs/client/` と、`init` が置く 3 フォルダ (`docs/person/requirements/`・`docs/person/design/`・`docs/person/design/shared/`) の README.md を作るときの目的の行は、決まった文 (下の表)。ほかのフォルダは「(要記入)」で作り、既に在る README.md の目的の行は書き換えない。docs/README.md の入口の 3 行は生成区間の外にあり、`docs-graph` は書き換えない |
| G8 | G1・G3・G4 は検査 (`docs-check`) のときだけ違反にする。索引を書くとき (`docs-graph`) は警告に留め、索引を書く (違反があっても索引は再生成できる) |
| G9 | 置き場所: `.igeta.json` の `nonDocPaths` に当たるパスは置き場所の判定から外す。docs/ 直下にある、3 フォルダ・生成索引 2 本・`nonDocPaths` 以外のもの (文書でないファイルとフォルダを含む) は違反。中身が全部 `nonDocPaths` に当たるフォルダは違反にしない。frontmatter に Igeta の kind (置き場所の表にある kind) を書いた文書が `nonDocPaths` の下にあれば違反。点で始まる名前と `node_modules` は見ない。中身が無いフォルダは違反。`.igeta.json` を読めない・`nonDocPaths` が 3 フォルダに当たるときは、その違反だけを返す。`docs/person` と `docs/ai` のどちらかが無い repo では、docs/ 直下の違反の文に、新しい構成と判定した原因のフォルダを書く (判定・件数・終了コードは変えない) |
| G10 | 未決の節: `ai/` の文書の見出しで、次の A・B に当たるものを未決の節とみなし、見出しの行ごとに 1 件の違反にする (ADR-0002 条件 11)。判定の前に、見出しの文から強調の記号 (`*`・`_`・backtick)・末尾の `#`・頭の番号 (`3.`・`3.1`・`3)`・`(a)`・`§3` など) を外す。英字は大文字と小文字を区別しない。A: `未決` (直後が `済` のものを除く)・`未確定`・`要確認`・`宿題`・`TBD`・`TODO` は、見出しのどこにあっても未決の節。`TBD`・`TODO` は、直前が英字でなく、複数形の `s` を許し、直後が英字でないものだけ。B: `保留` は節の題の形の時だけ。B1 は、題の全体が `保留`・`保留中` で、後ろに括弧書きか `:` で始まる補足が付いてもよい形。ただし、括弧か `:` の中身が英小文字・数字・`_` だけの識別子 1 つ (backtick で囲んでもよい) の時は、状態の名前なのでみなさない。括弧と `:` は半角と全角の両方。B2 は、`保留` (`保留中`・`保留にした`・`保留している` も) + `の` (無くてもよい) + `事項`・`項目`・`論点`・`課題`・`一覧`・`リスト`・`点`・`件` で終わる題。前に別の語が付いてもよく、後ろに括弧書きが付いてもよい |
| G11 | 文書は、先頭の BOM を外し CRLF を LF と同じに読む (新しい構成でも旧い構成でも)。索引を差し込む時は、その file の元の改行と BOM を保ち、改行と BOM の違いだけでは古いとしない。新しく作る file は LF。文書の側は、生成区間の外を変えない |
| G12 | `person`・`ai`・`client` の下の文書で、frontmatter が在るのに書き方のために索引に載らないもの (`---` の前後の空白・終わりの `---` の後ろに改行が無い・`id` が無い・空・書き方が違う・1 つの文字列でない) は、`docs-check` と `docs-graph` が path と原因を警告に 1 件ずつ出す。違反にせず、終了コードと生成物は変えない。README.md・生成物・`nonDocPaths` の下は対象外。frontmatter を全く読めない文書は、置き場所の検査が違反にするので出さない |
| G13 | 新しい構成の `docs/dependencies.md` の先頭の案内は、文書体系の手引きの実在するパス (Igeta 自身は `templates/…`、利用 repo は `node_modules/igeta/templates/…`) と `npx igeta docs-graph` を書く。どちらのパスかは検査する repo の中身だけで決め、`node_modules` の有無では変えない。旧い構成の案内と、生成の印の文字列は変えない |
| G14 | コードフェンスの境界は CommonMark のとおりに読む。開きは、半角の空白 0〜3 個の後の 3 つ以上の backtick か `~`。backtick の開きの info に backtick は書けない。閉じは、同じ記号が開きと同じ数以上で、後ろに空白しか無い行。閉じなければ、文書かリストの項目の終わりまで。リストの項目の中では、項目の中身の字下げを引いて数える。タブは空白 4 個分なので、項目の外では開きにならない。見出しの字下げも半角の空白 0〜3 個。行の分類 (`src/core/LineClassifier.ts`) と、それを使う検査 (未決の節・人の文書の型・雛形の節・用語の節・地図のリンクなど) に当てる。本文のリンクから参照を集める所 (`DocGraphCheck`) と図の取り出し (08 の D5)・整合レポートの曖昧語 (`AnalyzeModule`)・`docs-migrate` のリンク (07 の M12) も同じ部品を使う。引用の中のフェンスは本文の行、HTML コメントの中のフェンスはコードフェンスと読む。指紋の計算と、由来の本文を切り出す読み方は変えない (境界を変えると、既に記録した指紋が合わなくなるため) |
| G15 | 置き場所と未決の節の検査 (`RoleBoundaryCheck`) の違反は、file のパスの順、同じ file の中は行の順に並べる。ほかの検査の並びは決めない |

| 見出し | 判定 |
|---|---|
| `未決事項` | 未決の節 (A) |
| `3. 未決 (OPEN)` | 未決の節 (A) |
| `2. 未決 (OPEN)` | 未決の節 (A) |
| `仮・未決の一覧` | 未決の節 (A) |
| `3. 仮・未決の一覧 (自動生成)` | 未決の節 (A) |
| `3. 未決` | 未決の節 (A) |
| `2. 機能ブリーフと未決の関門` | 未決の節 (A。今と同じ) |
| `未確定の論点` | 未決の節 (A) |
| `由来と未確定事項` | 未決の節 (A) |
| `要確認` | 未決の節 (A) |
| `宿題` | 未決の節 (A) |
| `TBD` | 未決の節 (A) |
| `4. TBD 一覧` | 未決の節 (A) |
| `TODO リスト` | 未決の節 (A) |
| `todos` | 未決の節 (A) |
| `保留` | 未決の節 (B1) |
| `未決済の注文の扱い` | みなさない |
| `保留 (on_hold)` | みなさない |

| フォルダ | README.md の目的の行 (G7) |
|---|---|
| `docs/person/` | 人が確定させる文書。確定の前に人が全部読んで承認する (要件・設計・決定) |
| `docs/ai/` | AI が書き、評価する AI が確定させる文書 (作り方の仕様と、作業の手引き)。人の承認は要らない (`humanPaths` で足したパスを除く) |
| `docs/client/` | 顧客と合意して渡す文書 (提出物の章と提案書)。渡す前に人が全部読む |
| `docs/person/requirements/` | 要件の文書。`01-requirements.md` から始め、150 行を超えたらまとまりごとの文書へ分ける |
| `docs/person/design/` | 設計のうち、人が確定させる文書。全体共通は `shared/`、まとまりごとの文書はまとまりの名前のフォルダに置く |
| `docs/person/design/shared/` | 全体共通の設計の文書。入口は地図 (`00-map.md`) |

| # | まとまりの境界の規則 (`context-boundary-check`・`context-files`・`context-size`) |
|---|---|
| B1 | まとまりは、置き場所の型のまとまりの階層から導く。階層が無い場所 (`person/requirements/**`・`ai/specs/tasks/*.md`) は frontmatter の `context` (無記入は `shared`)。kind が無い・置き場所に合わない文書も frontmatter の `context` を使う (置き場所の検査が、別に違反にする) |
| B2 | `person/decisions/**`・`ai/handbook/**`・`client/**` は、参照元としても参照先としても検査に掛けない |
| B3 | まとまり A の文書が別のまとまり B の文書を参照したら違反 (A・B とも `shared` 以外)。通すのは、参照先が B の約束 (`contract.md`) のときと、地図から地図のとき |
| B4 | `shared` の文書が特定のまとまりの文書を参照したら違反。通すのは、参照元の kind が map・function-list・permission-matrix・domain-overview・aggregate-map のとき (コードに固定) |
| B5 | 参照の種類はいままでと同じ (`depends_on`・本文のリンク・修飾 ID)。`depends_on` の値は G2 の (a) と同じ規則で読む。frontmatter の他の項目 (`relates_to` など) は、境界の検査の対象にしない。`sharedKinds` の設定は読まず、書いてあれば警告を 1 件出す。「未割り当て」の警告は出さない |
| B6 | `context-files <c>` が返すのは、`person/requirements/**`・`person/design/shared/**`・`person/design/<c>/**`・`ai/specs/shared/**`・`ai/specs/<c>/**` と、自分のまとまりの文書が参照する隣の `contract.md` (README.md を除く。パスの文字コード順)。`--with-shared` は結果を変えない。`<c>` のフォルダがどこにも無ければ検査不能。`context-size` は同じ範囲を数える |

## 1. テストケース一覧

| ID | 層 | 対象 | 前提 (Given) | 操作 (When) | 期待結果 (Then) | 対応 |
|---|---|---|---|---|---|---|
| TST-101 | 結合 | 向き | `ai` → `person`・`ai`、`client` → 3 つとも、`person` → `person` の参照 (4 種とも)。`person` の文書のコードフェンスと生成区間の中に `docs/ai/` へのリンク | `docs-check` | 違反 0 件。パスの一部に見える書き方 (修飾 ID の直前が `/`) は、修飾 ID に数えない | G1・G2 |
| TST-102 | 結合 | 届く | `ai/specs/` の文書が、別の `ai/specs/` の文書を経て `person/` に届く。`depends_on` に `external:x` が混ざる。`depends_on` の行末にコメント (`#メモ`) がある | `docs-check` | 違反 0 件 | G3 |
| TST-103 | 結合 | ADR | `accepted` の ADR を要件の決まりの行が `ADR-0003` と引く / `proposed`・`superseded` の ADR はどこからも引かれない | `docs-check` | 違反 0 件 | G4 |
| TST-104 | 結合 | 索引 | ADR 2 本・状態が `仮` と `未決` の行を持つ人の文書 2 本 | `docs-graph` | `decisions/README.md` に ADR の表。決定台帳に 2 行が、パスの順で、修飾 ID・状態・場所・決まりを持つ。仮・未決が 0 件のときは `_該当なし_` | G5・G6 |
| TST-105 | 結合 | 索引 | 新しい構成の docs (3 フォルダに README.md が無い) | `docs-graph` | 索引に `_(読み手:` の文字が無い。3 フォルダの README.md の目的の行が G7 の文 | G7 |
| TST-106 | 結合 | 書ける | `person` → `ai` のリンクと、届かない `ai/specs/` の文書がある docs | `docs-graph` | 警告を出して索引を書く (終了コード 0)。続けて `docs-check` は違反 | G8 |
| TST-107 | 結合 | 旧い構成 | 旧い構成の docs (`sharedKinds` の設定つき) | `docs-graph`・`docs-check`・`context-boundary-check`・`context-files` | 生成物と結果が、いままでと 1 バイトも変わらない (旧い構成の警告の 1 文を除く。その 1 文は、適用範囲に書いた文と 1 字も違わない) | 適用範囲 |
| TST-108 | 結合 | 置き場所 | `nonDocPaths: ["docs/demos/**"]` と `docs/demos/a.gif` | `docs-check` | 違反 0 件 | G9 |
| TST-109 | 結合 | 境界 | A の文書が B の `contract.md` を参照 / A の地図が B の地図を参照 / `shared` の機能一覧が A の文書を参照 / ADR と手引きが A・B を参照 / `context: A` と書いた要件の文書が A の文書を参照 | `context-boundary-check` | 違反 0 件。「未割り当て」の警告が出ない | B1〜B5 |
| TST-110 | 結合 | 読む範囲 | まとまり A・B と全体共通を持つ docs | `context-files A` (`--with-shared` の有無) / `context-size A` | どちらも B6 の範囲だけをパスの順で返す (B の文書・ADR・手引き・提出物・README.md を含まない)。`context-size` は同じ範囲の合計 | B6 |
| TST-111 | 結合 | 索引 | 新しい構成で、`person/decisions/` に決定台帳だけがあり、ADR も README.md も無い | `docs-graph` を 3 回続けて回し、続けて ADR を 1 本足して 1 回回す | 3 回とも終了コード 0。2 回目と 3 回目で生成物が変わらず、`decisions/README.md` は `adr-index` の区間を持つ。ADR を足した後は、印を手で足さなくても区間の表に載る | G5 |
| TST-112 | 結合 | 未決の節 | `ai/specs/` の文書に `## 未決済の注文の扱い` と `### 保留 (on_hold)` など、G10 でみなさない形の見出しがある | `docs-check` | 違反 0 件 | G10 |
| TST-113 | 結合 | 改行と BOM | 新しい構成と旧い構成の docs。LF・CRLF・BOM・BOM+CRLF の 4 通りに、索引でない文書だけ / docs/ の Markdown 全部を変える | `docs-check`・`docs-graph` | 違反と警告は LF と同じ。索引は LF の時と同じ内容で、元の改行と BOM を保つ。索引でない文書と生成区間の外は変わらず、2 回目の `docs-graph` では全部の file が変わらない。索引が無い repo で新しく作る README は LF | G11 |
| TST-114 | 結合 | 索引から落ちる文書 | 新しい構成の docs に、frontmatter はあるが `---` の書き方や `id` のために索引に載らない文書。対象外 (README.md・生成物・`nonDocPaths`・`node_modules`・frontmatter を全く読めない文書) と旧い構成も置く | `docs-check`・`docs-graph` | 対象ごとに `[index]` で始まる path と原因つきの警告が 1 件。違反・終了コード・生成物は変わらず、対象外には出ない。CRLF と BOM でも同じ原因 | G12 |
| TST-115 | 単体・結合 | 参照の読み違い | frontmatter に、5 項目でない項目の配列と、`depends_on` のコメント・継続行・1 つの値の書き方がある | `scanFrontmatterReferences` / `docs-check` / `context-boundary-check` | 5 項目だけを参照に数え、新しい構成ではどの書き方の `depends_on` も向きと境界の検査に載る。`external:` と旧い構成の読み方は変わらない | G2・B5 |
| TST-116 | 単体 | 置き場所 | docs/ 直下に文書・文書でないファイル・中身の在るフォルダ・中身の無いフォルダがあり、3 フォルダの有無が複数通り | `docs-check` | `docs/person` と `docs/ai` のどちらかが無い時だけ、4 件の違反の文に原因のフォルダが入る。`docs/common` の違反の文は変わらず、両方ある時と件数は同じ | G9 |
| TST-117 | 結合 | 依存グラフの案内 | 新しい構成 (利用 repo・Igeta 自身・古い案内の生成物) と旧い構成 | `docs-graph`・`docs-check` | 新しい構成は実在する手引きと `npx igeta docs-graph` を書く。古い 2 行だけの生成物は `依存グラフが out of date` の違反 1 件で、`docs-graph` の後は違反 0 件。旧い構成の案内は変わらない | G13 |
| TST-118 | 結合 | README.md の目的の行 | init 直後の repo。3 つの README.md が手書きの目的の行と「(要記入)」を持つ既存の repo。表に無いフォルダ (`docs/ai/specs/shared`) と、旧い構成の同じ名前のフォルダ (`docs/design/shared`) がある repo | `init`・`docs-graph`・`docs-check` | init 直後は全部の README.md に「(要記入)」が無く、3 フォルダの目的の行が G7 の表の文で、終了コード 0。既存の README.md の目的の行は書き換えない。表に無いフォルダと旧い構成は「(要記入)」で作る | G7 |
| TST-119 | 結合 | 索引の収束 | 新しい構成を `docs-graph` で収束させた木。`decisions/README.md` に adr-index と dir-index の区間がある | `docs-check`。ADR を 1 本足して `docs-graph`・`docs-check` | 違反も警告も無い。ADR を足しても ADR 索引とディレクトリ索引が共存し、年の README.md にも出る | G5 |
| TST-120 | 結合 | ADR が 0 本 | ADR を持たない新しい構成 | `docs-graph`・`docs-check` | `decisions/README.md` を求めず、`docs/adr/` を作らず、違反 0 件 | G5 |
| TST-121 | 結合 | 旧い構成の ADR 索引 | 旧い構成の `docs/adr/` に ADR がある木。README.md が無い木、語彙の外の status、番号の重複 | `docs-graph`・`docs-check` | `docs/adr/README.md` にファイル名のリンクで出し、`docs/person/` は作らない。README.md が無い時の文・status の語彙・番号の重複はいままでどおり違反 | 適用範囲 |
| TST-122 | 結合 | 置き場所の表どおり | kind・`context`・生成索引を表どおりに置いた 3 区分の木。`tasks`・`shared` の固定のフォルダと、まとまりの下位フォルダを持つ | `docs-check` | 正しい構成では違反も警告も無い。`tasks` の文書は contract.md という名前でも通り、context-contract を `tasks`・`shared` に置くと違反。`shared` の固定の文書は約束にならず、README.md は kind が無くてよい | audience-directories/REQ-102・audience-directories/REQ-103 |
| TST-123 | 結合 | 構成の判定 | `person`・`ai`・`client` のうち 1 つだけがある docs に、直下の文書 | `docs-check` | 1 つだけでも新しい構成として検査し、直下の文書を違反にする | 適用範囲・ADR-0005 決定 1 |
| TST-124 | 結合 | `context` を問わない場所と、まとまりの下位フォルダ | 要件・決定・実装タスク・提出物に `context` を書いた文書。まとまりの下位フォルダへ分けた手引き・実装タスク | `docs-check` | まとまりのフォルダを持たない場所の `context` は問わない。下位フォルダは、フォルダ名と `context` が一致すれば通り、食い違えば違反 | B1・audience-directories/REQ-103 |
| TST-125 | 結合 | 数えないフォルダ | `docs/.cache/` と `docs/node_modules/` に Markdown | `docs-check` | 文書として数えず違反 0 件 | G9 |
| TST-126 | 結合 | 未決の節でない物 | 見出しでない行・コードフェンス・HTML コメント・語の一部に未決の語。`person`・`client` の見出し。frontmatter のコメント | `docs-check` | どれも未決の節とみなさず違反 0 件 | G10 |
| TST-127 | 結合 | 旧い構成の警告 | 旧い構成の docs に、新しい構成なら違反になる文書がある | 違反化前の版で `docs-check` (2 回) | 違反 0 件で警告 1 件。2 回走らせても 1 件。新しい構成では出ない。警告の文は移行コマンドを促す文 | 適用範囲・audience-directories/REQ-106 |
| TST-128 | 結合 | 旧い構成のまとまりの境界 | 旧い構成に、まとまりをまたぐ参照・約束・地図・共有 kind・未割り当ての文書がある | `context-boundary-check` | 通す参照 (共有 kind・約束・地図・未割り当て同士) は違反にしない。内部への直接参照・depends_on・関連節・修飾 ID は違反。未割り当ては警告になる | 適用範囲 |
| TST-129 | 結合 | 列の数がずれた行 | 要件の決まりの表に、列が多い行・少ない行・3 番目が `仮` で最後が `備考` の行。対照に列の数が合う `仮` の行 | `docs-graph` | 状態は最後のセルで決める。最後が `仮`・`未決` のずれた行は一覧に出て、決まりは 2 番目のセル。最後が `備考` の行は出ない。列の数が合う `仮` の行は出る | G6 |
| TST-130 | 単体 | コードフェンスの境界 | 開きと閉じの記号・info・字下げ・リスト・引用・HTML コメントを変えた行 | `classifyLines` と、節・見出しを拾う検査 | 境界を CommonMark のとおりに読む。引用の中のフェンスは本文、HTML コメントの中のフェンスはコードフェンス | G14 |
| TST-131 | 単体 | 指紋の計算 | 境界の読み方が変わる 4 形の本文 | 版 2・3 の指紋を計算 | 変更前の実装で計算した値と等しい | G14 |
| TST-132 | 結合 | 違反の並び | 複数の file と行に違反がある docs | `docs-check` | file のパスの順、同じ file の中は行の順 | G15 |
| TST-133 | 単体 | コードフェンスの部品 | 閉じ方・空の中身・リスト・引用・CR を変えた行 | `codeFencesOf` | 開き・終端・info・closed・中身を CommonMark のとおりに返す | G14 |
| TST-134 | 結合 | 本文リンクのフェンス境界 | tab・info・four・list の 4 形と HTML コメント・AUTOGEN 区間を持つ docs | `docs-check` | フェンスの中と AUTOGEN 区間の切れたリンクは違反にせず、フェンスでない所と HTML コメントの中は違反にする | G14 |
| TST-135 | 単体 | 整合レポートのフェンス境界 | frontmatter の後に tab・info・four・list の 4 形と引用を持つ文書 | `AnalyzeModule` | フェンスの中の曖昧語は出ず、フェンスでない所と引用の中は正しい行番号で出る | G14 |

## 2. 否定テスト (必須)

| ID | 観点 (手口・境界) | ケース | 期待結果 |
|---|---|---|---|
| TST-301 | 人が AI を指す | `person` の文書が `ai` の文書を、`depends_on` / `relates_to` / 本文のリンク / 参照の形の定義 / 修飾 ID で指す (5 通り)。frontmatter の行末にコメントがある (`depends_on: [x]  #メモ`・配列の 1 行ずつの形) / 値のある `depends_on: [x]` の次の行に、字下げした `- y` を続ける / 修飾 ID を斜体・太字・インラインコードで囲む | どれも違反 |
| TST-302 | フォルダを指す | `person` の文書のリンク先が `docs/ai` (フォルダ) / `docs/ai/specs/` / 無いファイル `docs/ai/x.md` / `docs/client/` | 違反 |
| TST-303 | AI が顧客を指す | `ai` の文書が `client` の文書を指す | 違反 |
| TST-304 | 届かない | `ai/specs/` の文書の `depends_on` が空 / `ai` の文書だけを回る / 解決できない id だけ / `external:` だけ | 違反 |
| TST-305 | ADR を引かない | `accepted` の ADR が、どこからも引かれない / `ai` の文書からだけ / `廃` の行からだけ / 「関連」の表や地の文からだけ / `ADR-0003・0006` の `0006` / 小文字の `adr-0003` | 違反 |
| TST-306 | AI の行を混ぜる | `ai` の文書に、状態が `仮` の表の行がある | 決定台帳の一覧に出ない。`ai/` だけを変えても `person/`・`client/` の下は 1 バイトも変わらない |
| TST-307 | 索引が無い | ADR があるのに `decisions/README.md` が無い / 区間の印が無い | 違反 |
| TST-308 | 置き場所の外 | docs/ 直下に `notes.txt`・`assets/` がある (`nonDocPaths` に無い) / `nonDocPaths` の下に kind を書いた文書 / `nonDocPaths` が `docs/person/**` に当たる | どれも違反 (3 つ目は設定の違反) |
| TST-309 | 境界を越える | A の文書が B の業務フローを指す / `shared` の非機能が A の文書を指す / A の文書が B の約束でない `ai/specs/B/` の文書を指す | 違反 |
| TST-310 | 設定で逃がす | `sharedKinds` に kind を足して TST-309 を通そうとする | 違反のまま。警告が 1 件出る |
| TST-311 | 無いまとまり | `context-files nothing` | 検査不能 |
| TST-312 | 未決の節 | `ai/` の文書の見出しに、G10 でみなす形を複数書く | 見出しごとに 1 件の違反 |
| TST-313 | 古い ADR 索引 (G5) | ADR の題名を直して再生成しない | 違反 |
| TST-314 | ADR の番号の重複 (test-decision-status の DS2) と、語彙の外の status (文書体系の手引きの frontmatter の決まり) | 年のフォルダをまたいで同じ番号の ADR。新しい構成の ADR に語彙の外の status | 違反 |
| TST-315 | 置き場所違い (audience-directories/REQ-103) | 違う kind の場所。区分の取り違え。置き場所の型の外のフォルダ。利用 repo に置かない kind。kind が無い・空・表に無い | 違反 |
| TST-316 | フォルダ名のまとまりと `context` の食い違い (audience-directories/REQ-103) | まとまりのフォルダで `context` が違う・無記入。`shared` のフォルダで別のまとまりを名乗る | 違反 |
| TST-317 | `docs/common/` が残る (ADR-0005 決定 1) | 新しい構成に `docs/common/`。旧い構成に `docs/common/` だけが残る (違反化前後の版) | 違反 1 件。中の文書は 1 本ずつ数えない。旧い構成の警告・違反とは別に出る |
| TST-318 | 旧い構成を違反にする版 (audience-directories/REQ-106・ADR-0005 決定 1) | 旧い構成を、移行を促す指摘が違反になる版以上の Igeta で検査する | 警告でなく違反 1 件 |
| TST-319 | 検査できない | docs/ が無い。旧い構成で Igeta の版を読めない。`sharedKinds` が配列でない | 検査不能 (警告にも違反にも倒さない) |

## 3. トレーサビリティ

| 確認 | 結果 |
|---|---|
| ADR との対応 | ADR-0002 条件 3 = G1・G2 / 条件 4 = G3 / 条件 11 (一覧) = G6 / 条件 11 (未決の節) = G10 / 条件 13 = G4 / 条件 15 = G9。ADR-0004 決定 3 の 1〜6 = B1〜B6。ADR-0008 決定 4 = G6・TST-306。audience-directories/REQ-106 = 適用範囲・TST-107 |
| いまの実装との差 | 0.5.0 で実装済み。次の版に回したもの: frontmatter の読みと参照の読みの一本化 (索引・参照・つながりの 3 か所にあり、`id` の行末のコメントが G6 の対象 ID に混ざる) |
| 機械で確かめないもの | G4 が見るのは番号が引かれていることだけ (行の中身が ADR の決定と合っているかは人が承認のときに見る) / コードスパンの中のパス・HTML の `<a href>`・`<…>` の自動リンクで `ai/` を指す書き方 / 修飾しない言葉で `ai/` の文書を名指しする書き方 |

## 4. テストデータ (任意)

一時フォルダに新しい構成の docs を作る (既存の `DocGraphCheck.v4.test.ts` の作り方)。個人情報は無い。

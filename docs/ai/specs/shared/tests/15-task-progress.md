---
id: test-task-progress
title: テスト仕様 — tasks の文書の進み具合と Issue の行の検査 (TaskProgressCheck・タスク行の読み方)
type: design
kind: test-spec
context: shared
arc42: 10
id_prefix: TST
status: draft
canonical: true
owners: [eng]
created: 2026-11-01
depends_on: [adr-0019-task-progress-in-github-issues]
relates_to: [test-review-sheet]
---

# テスト仕様 — tasks の文書の進み具合と Issue の行の検査 (TaskProgressCheck・タスク行の読み方)

> **TL;DR**: ADR-0019 の決定 3・4・8 と移行の節を、規則 TP1〜TP7 と TL1〜TL2、テスト TST-101〜113 で固定する。
> - 指摘は Igeta 1.0.0 より前は警告、1.0.0 から違反。`未起票` が承認の後まで残るかは見ない
> - タスク行の読み方 (新旧の行形式) は `core/TaskLine.ts` の 1 か所で、analyze・review-sheet --diff・docs-check が使う

## 関連

| 区分 | 文書 | 対応 ID |
|---|---|---|
| 上流 (depends_on) | [ADR-0019](../../../../person/decisions/accepted/2026/0019-task-progress-in-github-issues.md) 決定 3・4・8、移行 | ADR-0019 |
| 下流 | `src/checks/TaskProgressCheck.ts`・`src/core/TaskLine.ts`・`src/core/LineClassifier.ts` (`bodyTextOf`) と各 `*.test.ts` | TST-* |

## 0. 規則

| # | 規則 |
|---|---|
| TP1 | 対象は、新しい構成の repo の `docs/ai/specs/tasks/` の下にある `kind: tasks` の文書だけ。旧い構成・他の kind・他のフォルダは読まない |
| TP2 | 箇条書きの行頭のチェックボックス (`- [x]`・`- [ ]`。`*`・`+`・インデント・引用の中も) を指摘する。タスク行に限らない |
| TP3 | 「状況」の行 (行頭・箇条書き・太字・見出しの `状況:`、表のセルの `状況:` と `状況` の列) を指摘する |
| TP4 | `**Issue**:` の行 (引用の中も数える) が 1 本も無ければ指摘する |
| TP5 | `**Issue**:` の値は `<url>`・裸の url・`[ラベル](url)`・`未起票` のどれかで、後ろに空白で区切ったラベルを付けてよい。url は `https://github.com/<owner>/<repo>/issues/<番号>` で、番号の後ろに `#…`・`/`・`?…` が付いてもよい。他は指摘する |
| TP6 | コードフェンス・HTML コメント・AUTOGEN の中は読まない。行の途中で開くコメントの前と、閉じて開き直す間は読む |
| TP7 | 指摘は、Igeta の版が 1.0.0 より前なら警告、以降なら違反。版が読めなければ検査不能 |
| TL1 | タスク行は `- T001 [P] [FN-001] 説明 (path)` と、旧い `- [ ] T001 …`・`- [x] T001 …` を同じに読む |
| TL2 | コードフェンスと HTML コメントの外で、チェックボックスの行と `- T` + 番号で始まる行は全部タスク行の候補で、読めなければ解析の失敗に数える (黙って消える行を作らない)。行末の括弧の中を `,`・`、`・`・`・空白で区切り、区切った語が全部 `/` か `.` を含めば path として読む。波括弧の中は区切らない。したがって `(src/a b.ts)` も path として読む (語が `src/a` と `b.ts` に分かれ、どちらも条件を満たす) |

## 1. テストケース一覧

| ID | 規則 | 入力 (架空) | 期待 |
|---|---|---|---|
| TST-101 | TP4・TP5 | `**Issue**: <url>` と `- T001 [FN-001] 実装する (src/a.ts)` | 指摘 0 |
| TST-102 | TP5 | 裸の url・`[#12](url)`・`<url> (PBI-11)`・`未起票`・番号の後ろに `#issue-987654` か `/` が付いた url | 指摘 0 |
| TST-104 | TP4 | `**Issue**:` が無い / 引用・箇条書き・引用の中の箇条書き (`> - **Issue**:`) にだけある | 指摘 1 / 指摘 0 |
| TST-107 | TP6 | フェンスの中・複数行コメントの中・単行コメントの中の `- [x]` と `状況:` | 指摘 0 |
| TST-109 | TP1 | `kind: guide` の文書・旧い構成の `design/tasks/`・`ai/specs/tasks/` の外の `kind: tasks` | 指摘 0 |
| TST-111 | TL1 | 旧い `- [ ] T001`・`- [x] T002` と新しい `- T003` | 3 本ともタスクとして読む (analyze・review-sheet --diff) |

## 2. 否定テスト (必須)

| ID | 規則 | 入力 (架空) | 期待 |
|---|---|---|---|
| TST-103 | TP5 | `<PBI の Issue の URL>`・pull の url | 指摘 2 |
| TST-105 | TP2 | `- [x] T001`・`* [X] 対象:`・インデントした `+ [x] RED`・`> - [ ] 例`・`- [ ] T002` | 5 行とも指摘 |
| TST-106 | TP3 | `**状況**: 済`・`- 状況: 済`・`状況：途中`・`## 状況: 済`・`\| 状況: 済 \|`・`\| T \| 状況 \|` | 6 行とも指摘 |
| TST-108 | TP6 | `- [x] T001 済` の後ろで HTML コメントが開く行と、開いていたコメントを閉じた直後に `- [x] T009` が続き、また開く行 / 1 行の中でコメントが閉じてまた開く行の後に、フェンス・`- [x] T001`・`状況: 済` が続く並び | 2 行とも指摘 / 後ろの 2 行を指摘 (コメントの状態は classifyLines と同じ) |
| TST-110 | TP7 | 版 0.6.0 / 1.0.0 / 版が読めない | 警告だけ / 違反だけ / 検査不能 |
| TST-112 | TL2 | `- T001 [FN-001] path が無い`・`- [ ] 行形式に合わない` | 解析の失敗 2 件 |
| TST-113 | TL2 | `- T004 の後に T007 を進める`・`- T001 と T002 は同じファイルを触る (並列にしない)` / HTML コメントの中の `- T001 … (完了後も番号を再利用しない)` / `(src/a.ts, src/b.ts)`・`` (`src/a.ts`・`src/checks/{A,B}Check.ts`) `` で終わるタスク行 | 解析の失敗 2 件 (タスクにしない) / タスクにも失敗にも数えない / path として読む |

## 3. トレーサビリティ

| 確認 | 結果 |
|---|---|
| ADR との対応 | ADR-0019 決定 3 = TP4・TP5 / 決定 4 = TP2・TL1・TL2 / 決定 8 = TP1・TP3・TP6・TP7 / 移行の節 = TP7・TL1 |
| テストの置き場 | `src/checks/TaskProgressCheck.test.ts` (TST-101〜110)・`src/core/TaskLine.test.ts` (TST-111〜113)・`src/core/LineClassifier.test.ts` (TST-108 の本文の切り出し)・`src/generators/{AnalyzeModule,DiffTraceModule}.test.ts` (TST-111〜113 を通した確かめ) |
| 機械で確かめないもの | `\| T001 \| 済 \|` のように「状況」の語を使わない進み具合の表 / `未起票` が承認の後まで残ること (ADR-0019 決定 8)。どちらも PR レビューで見る |

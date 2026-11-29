---
id: folder-placement
title: どの文書をどこに置くか — 木の図と、その理由
type: explanation
kind: explanation
status: active
canonical: false
owners: [eng]
created: 2026-10-01
depends_on: [audience-directories]
relates_to: [reader-granularity, context-boundaries]
---

# どの文書をどこに置くか — 木の図と、その理由

> **TL;DR**: 要件定義書 02 §7 (kind 52 種の置き場所) を木の形に描いた図と、なぜこう分けるかの説明。決めの正本は
> 要件定義書 02 §7 と ADR-0004・0009・0010・0021・0022 で、本書はその読み方の手引き。第 1 階層は確定させる人 (`person`/`ai`/`client`)、
> その下はまとまり (`context`) ごとのフォルダ、日付のある記録だけ年で分ける

## 関連

| 区分 | 文書 | 対応 ID |
|---|---|---|
| 上流 (depends_on) | [要件定義書 02](../../../person/requirements/02-audience-directories.md) §7 (kind の置き場所) | — |
| 下流 | (生成索引が出す) | — |

## 1. 木の図

```text
AGENTS.md                                  AI の入口 (person/ を上流、ai/ を持ち場として指す)
docs/
├── README.md / dependencies.md            生成索引
├── person/                                人が確定前に全部読んで承認する
│   ├── prd/                               PRD00-overview.md (製品全体) と PRDnn-<slug>.md (PRD 1 本 = まとまり 1 つ)
│   ├── epics/<PRDnn-slug>/                PRDnn-Enn_<名前>/ に Epic (PRDnn-Enn.md) と Feature (PRDnn-Enn-Fnn_<名前>.md)
│   ├── requirements/                      要件 (01-requirements.md + 追加の要件)
│   ├── design/
│   │   ├── shared/                        全体共通: 地図・機能一覧・方針と費用・品質・権限・データの扱い・用語・まとまりの地図 ほか
│   │   │   └── {flows,screens}/           どのまとまりにも属さない業務・画面
│   │   └── <まとまり>/                    {flows,screens}/ (名前は PRD の slug)
│   └── decisions/                         01-decisions.md (決定台帳) と {proposed,accepted/<year>,rejected/<year>,retired/<year>}/ (ADR)
├── ai/                                    AI が書き、評価する AI が確定させる
│   ├── specs/                             shared/・<まとまり>/ (contract.md・api・tables・domain…)・tasks/
│   └── handbook/                          how-to/・explanation/・runbooks/ (作業の手引き。決まりは書かない)
└── client/                                顧客と合意する: delivery/<提出物名>/・proposals/<year>/

GitHub (docs/ の外)                        task の進み具合: 1 PBI = 1 Issue、状態は Projects
```

## 2. なぜ「確定させる人」で分けるのか

**3 つの理由**。基本設計書は人が作って合意するもの。だから `person/` は人が読めることが絶対の条件で、人が読みにくい構成は許さない。
`ai/` は、合意した基本設計書を開発のために分解したもので、人は読まなくてよい。ただし、人が決める範囲は先に固定する。
詳細設計を全部 AI が決めてよいという構造にはしない。`client/` は、顧客が決める・書く・読むものを残す場所で、
1 冊にまとめた設計書のような従来の形のもの (PDF で渡す) を置く。
世間の文書の分け方 (文書の寿命や読み手の必要で分ける) と違うのは、「人が合意した設計 → AI が分解する」という派生の構造を、第 1 階層に置いているため。

**承認の既定と例外**。置き場所は承認の既定を決める。`person/`・`client/`、保護と CI と検査の設定 (`.github/**`・CODEOWNERS・`.igeta.json` ほか)、
AI への指示 (`AGENTS.md`・`CLAUDE.md`・`.claude/**`) の変更は人の承認が要る。`ai/` の下でも、repo が `.igeta.json` の `humanPaths` に足したパスは
人の承認になる。`humanPaths` は足すことだけができる (ADR-0008 決定 1)。減らせないことを保証しているのは CODEOWNERS ではない
(CODEOWNERS は最後に当たる行が勝つので、後の行で持ち主を外せる)。固定の表と `humanPaths` だけで判定して CODEOWNERS を読まない
`approval-scope` と、決定 1 のパスに持ち主がいることを見る検査 (テスト仕様 06 の I14) が保証する。

AI は `person/` も読む。人の決まりは AI にとっての上流で、AI はそれに従って `ai/` に作り方を書く。

## 3. なぜまとまりのフォルダにするのか

人も AI も、1 回の作業で読むのは「1 つのまとまり + 全体共通」に絞れる。フォルダがまとまりの単位になっていれば、
そのフォルダを開くだけで読むものが全部そろう。まとまりの中のフォルダが 15 本を超えるのは、まとまりが大きすぎる
合図で、下位フォルダを足すのではなく、まとまりを分ける。

## 4. なぜ ADR と提案書だけ年で分けるのか

ADR と提案書は、書いた日に意味がある記録で、後から動かさない。年で分ければ、置き場所が書いた時点で決まり、
リンクが切れない。いまの決まりは設計の文書の行にあり (ADR の番号を引く)、古い ADR を読み返す必要は無いので、
年のフォルダは何本あっても読む量は増えない。手順書や解説を年で分けても探す手がかりにならないので、年は使わない。

## 5. Igeta の手引きを写さない理由

文書体系ガイド・人の審査の手引き・由来の手順の 3 本は、Igeta の版ごとに決まっている。利用 repo に写すと、写しが版と
ずれ、承認の要らない側で書き換えられる。利用 repo では写さず、版に固定した手引きを `AGENTS.md` と docs/README.md から
指す。実装順序の手引きは、着手順をプロジェクトが埋めるので、利用 repo の `ai/handbook/how-to/` に置く。

## 6. なぜ task の進み具合は docs/ の外に置くのか

進み具合は承認する決まりではなく、作業のたびに変わる状態で、文書に書くと実物 (merge した PR・閉じた Issue) とずれる。
そこで 1 PBI を GitHub Issue 1 件にし、状態は GitHub Projects が持つ (ADR-0019)。`ai/specs/tasks/` の文書は作業の中身だけを書き (タスク行にチェックボックスを置かない)、
先頭で Issue を指す。Issue は kind ではないので、置き場所の表の 52 種には数えない。起票と状態の更新は AI が行ってよく、
人の承認は PR の merge と `person/` の文書で取る。§2 の分け方 (承認の要否で置き場所を決める) と同じ考えで、状態は承認の外にある。

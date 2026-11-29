---
id: document-taxonomy
title: 文書体系 — 設計書の種類・置き場所・型
type: guide
kind: document-taxonomy
status: active
canonical: true
owners: [eng]
created: 2026-09-16
depends_on: []
relates_to: [implementation-order, docs-index]
---

# 文書体系 — 設計書の種類・置き場所・型

> **When to use**: 設計書を書く前に読む。docs/ の第 1 階層は、確定させる人で 3 つ (`person`・`ai`・`client`)。`templates/docs/` は `docs/` と同じ階層なので、置きたい場所と同じパスの雛形をコピーし、`__context__` (まとまり)・`__year__` (年)・`__deliverable__` (提出物) を実際の名前に替える。置き場所と型は検査が見る。製品から PRD・Epic・Feature・PBI・Issue までの関係と、書く順・書く人・雛形は §9 にまとめてある。

## 関連

| 区分 | 文書 | 対応 ID |
|---|---|---|
| 上流 | [Igeta の設計思想](https://github.com/SakakitaniJunya/Igeta/blob/main/README.md#設計思想) | — |
| 下流 | `templates/docs/**` / 全設計書 | 全接頭辞 |
| 参考 | [設計書テンプレが参照した外部標準](https://github.com/SakakitaniJunya/Igeta/blob/main/docs/ai/handbook/explanation/01-design-doc-standards.md) (MADR / spec-kit / EARS / Diátaxis / arc42 / C4 / OpenAPI) | — |

## 1. 3 つのフォルダ — 確定させる人で分ける

| フォルダ | 置くもの | 確定させる人 | 人が開くとき |
|---|---|---|---|
| `docs/person/` | 人の承認なしに変えてはいけない決まりと、その決定の記録 | 人 | 確定前に全部読む |
| `docs/ai/specs/` | 作り方の詳細 (詳細設計・実装タスク) | 評価する AI | 読む必要はない |
| `docs/ai/handbook/` | 作業の手引き (手順書・解説・障害の手順)。決まりは書かない | 評価する AI | その作業をするときに開く |
| `docs/client/` | 顧客に渡して合意するもの | 人と顧客 | 渡す前に全部読む |

**置き場所を決める問い (1 つだけ)**: 「AI がこれを勝手に変えたら、事業・お金・顧客との約束・使う人の体験・法令のどれかが変わるか」。変わるなら `person/`、変わらないなら `ai/`。人の決めた値は `person/` の行 (PRD を持つ repo では PRD の項目) に 1 回だけ書き、`ai/` の文書はその ID を引いて従う (値を書き写さない)。

```text
AGENTS.md                         AI の入口。person/ を上流、ai/ を持ち場として指す
.github/CODEOWNERS                person/・client/ などの変更を承認する人
docs/
├── README.md / dependencies.md   生成索引 (手で書かない)。各フォルダの README.md も生成索引
├── person/                       人が確定前に全部読んで承認する
│   ├── prd/                      PRD00-overview.md (製品全体) と PRDnn-<slug>.md (PRD 1 本 = まとまり 1 つ)
│   ├── epics/<PRDnn-slug>/       PRDnn-Enn_<名前>/ に Epic の PRDnn-Enn.md と Feature の PRDnn-Enn-Fnn_<名前>.md
│   ├── requirements/             01-requirements.md (150 行を超えたら NN-<まとまり>.md へ分ける)
│   ├── design/
│   │   ├── shared/               全体共通。00-map.md と NN-<kind>.md (固定番号。11 がまとまりの地図)
│   │   └── <まとまり>/            {flows,screens}/NN-<名前>.md
│   └── decisions/                01-decisions.md (決定台帳) と {proposed,accepted/<年>,rejected/<年>,retired/<年>}/NNNN-<slug>.md (ADR。状態でフォルダを分ける)
├── ai/                           AI が書き、評価する AI が確定させる
│   ├── specs/
│   │   ├── shared/               全体共通。NN-<kind>.md (固定番号)
│   │   ├── <まとまり>/            contract.md と {api,tables,domain,sequences,state-machines,modules,jobs,tests}/NN-<名前>.md
│   │   └── tasks/                NN-<機能>.md
│   └── handbook/                 how-to/・explanation/・runbooks/ の NN-<slug>.md
└── client/                       顧客と合意する
    ├── delivery/<提出物名>/       章 NN-<章>.md・deliverable.json・由来の付属ファイル
    └── proposals/<年>/           NN-<slug>.md
```

## 2. kind の置き場所 (正本は Igeta の要件定義書 02 §7)

REQ-102 の正本は Igeta の要件定義書 02 §7。この節はその転記 (正本・この節・`src/core/Role.ts` の表は `TaxonomyGuideSync.test.ts` が突き合わせる)。`<c>` はまとまりの名前 (`shared` を含む)。`<p>` は PRD の名前 (`PRD01-bookshelf`) で、`PRDnn-` を外した slug がまとまり (`PRD00-overview` は `shared`)。`<e>` は Epic の名前 (`PRD01-E01_本を記録する`)。`NN` は 2 桁の番号。
型の検査: ○ = 状態の列・決まりの表・行数 (100 行。requirements は 150 行) を検査する。図 = 図だけを検査。— = 検査しない。図が要る kind と図種は、この列と別に要件定義書 02 §8 が決める (この手引きの §4)。

| 確定させる人 | kind | 置き場所 | 型の検査 |
|---|---|---|---|
| person | map / context-relations | `person/design/shared/00-map.md` / `person/design/shared/11-context-relations.md` | 図 |
| person | prd-overview / prd / epic / feature | `person/prd/PRD00-overview.md` / `person/prd/<p>.md` / `person/epics/<p>/<e>/PRDNN-ENN.md` / `person/epics/<p>/<e>/PRDNN-ENN-FNN_*.md` | 図 / 図 / 図 / — |
| person | requirements | `person/requirements/01-requirements.md`・`person/requirements/NN-slug.md` | ○ |
| person | function-list / solution-strategy / nonfunctional / permission-matrix / data-management / as-is-overview / risks-tech-debt / operations / migration-plan | `person/design/shared/NN-*.md` (固定番号)。100 行を超えたら `person/design/<c>/NN-<kind>.md` にも置ける | ○ |
| person | business-flow / screen-spec | `person/design/<c>/{flows,screens}/NN-slug.md` | ○ / ○ |
| person | feature-brief / context-map | `person/design/<c>/features/NN-slug.md` / `person/design/<c>/00-map.md` (退役。新しく作らない。1.0.0 で消す。ADR-0021) | — / 図 |
| person | glossary | `person/design/shared/NN-glossary.md` | — |
| person | adr / decision-log | `person/decisions/{proposed/NNNN-slug.md,accepted/<year>/NNNN-slug.md,rejected/<year>/NNNN-slug.md,retired/<year>/NNNN-slug.md}` (状態でフォルダを分ける。旧い `person/decisions/<year>/NNNN-slug.md` は移行するまで許し、docs-check が警告にする) / `person/decisions/01-decisions.md` | — |
| ai | crosscutting / code-definitions / messages / i18n / infra-design / secrets-management / external-integration / test-plan / domain-overview / aggregate-map | `ai/specs/shared/NN-*.md` (固定番号) | — |
| ai | context-contract | `ai/specs/<c>/contract.md` | — |
| ai | api-spec / table-spec / domain-model / sequence-spec / state-machine / module-spec / job / test-spec | `ai/specs/<c>/{api,tables,domain,sequences,state-machines,modules,jobs,tests}/NN-slug.md` | — |
| ai | tasks | `ai/specs/tasks/NN-slug.md` (作業の中身だけを書き、先頭に PBI の GitHub Issue の URL を書く。進み具合は書かない。ADR-0019) | — |
| ai | guide / explanation / runbook / implementation-order | `ai/handbook/{how-to,explanation,runbooks}/NN-slug.md` (implementation-order は `how-to/02-implementation-order.md`) | — |
| ai | document-taxonomy / human-review / provenance-workflow | 利用 repo には置かない。`AGENTS.md` と docs/README.md から、版に固定した Igeta の手引きを指す | — |
| client | delivery-chapter / proposal | `client/delivery/<提出物名>/` / `client/proposals/<year>/NN-slug.md` | — |

計 52 kind (person 23・ai 27・client 2) で、`ARC42_BY_KIND` の全件。`tutorial` (予約済み) は 52 の外で、登録するときは `ai/handbook/` に置く。

| 決まり | 内容 |
|---|---|
| 置ける場所 | 上の表のパスと、生成索引 (docs/ 直下の 2 本、各フォルダの README.md) だけ |
| 15 本の対象外 | `person/decisions/{proposed,accepted/<year>,rejected/<year>,retired/<year>,<year>}/`・`client/proposals/<year>/`・`client/delivery/<提出物名>/` |
| `person/design/<c>/` と `ai/specs/<c>/` の下が 15 本を超えた | まとまりを分ける合図。下位フォルダは足さない |
| `person/design/shared/` の固定の文書が 100 行を超えた | 行を、属するまとまりの `person/design/<c>/NN-<kind>.md` へ移す (行の移動の扱いは ADR-0006 決定 7) |
| `person/requirements/01-requirements.md` が 150 行を超えた | まとまりごとに `person/requirements/NN-<c>.md` へ分ける (同上) |
| `ai/specs/tasks/`・`ai/handbook/` の 3 フォルダが 15 本を超えた | まとまりの下位フォルダ (`shared` を含む) へ全部移す。`shared` が 15 本を超えたら違反のまま |
| docs/ の外に置く物 | task の進み具合は GitHub Issue (1 PBI = 1 件) と Projects (状態) に置く。kind ではなく、上の 52 に数えない。起票と状態の更新は AI が行ってよい (ADR-0019) |

## 3. 名前の付け方

| 何 | 決まり |
|---|---|
| 固定番号 | `person/design/shared/` は 00 が地図、01〜10 が `NN-<kind>.md` (01 機能一覧・02 解決戦略・03 非機能要件・04 権限マトリクス・05 データの扱い・06 現行構成・07 リスク・08 運用・09 移行・10 用語集)。`ai/specs/shared/` は 01〜10 (06・07 は雛形の無い secrets-management・external-integration の番号) |
| まとまり | フォルダ名が `context` (kebab-case)。frontmatter の `context` と同じ名前。無記入は `shared`。主題 (デプロイなど) には使わない。PRD とまとまりは 1 対 1 で、まとまりの名前は PRD の slug (`PRD01-bookshelf` なら `bookshelf`。`PRD00-overview` は `shared`) |
| PRD・Epic・Feature | 番号は `PRD01-E02-F03` (各段 2 桁。付け直さず、再利用しない)。採番は親 (PRD は PRD00-overview、Epic は PRD、Feature は Epic)。番号と名前はファイル名・フォルダ名、所属はパス、作る順は Epic の図が持つ。PRD の Epic 一覧と Epic の Feature 一覧は手で書かず、生成索引が出す。番号付きの名前は `person/prd/`・`person/epics/` に限る |
| PRD の中の ID | PRDnn は CAP・UC・UI・ENT・USR・CON・KPI・RK・TBD、PRD00 は CON・KPI・RK・TBD を、持ち主の表の行頭に 3 桁で振る (`CAP-001`)。番号は付け直さず、消した番号を使い直さない。外からは `<PRD の id>/CAP-001` と書く (PRDnn の id は `prd01-bookshelf` の形、PRD00 は `prd-overview`)。範囲 (`CON-002〜009`) で書かず 1 つずつ書く。枝番 (`CAP-W-01`) は書かない (異常系は Feature の受入条件が持つ)。持ち主の表より前の表の行頭に、同じ ID を置かない。人やシステムの名前には ID を添えない。ID を持つ値を指すときは修飾 ID、節を指すときは「PRD00 の<節名>」、同じ文書の中は「§n のとおり」と書く。接頭辞の一覧はこの行が持つ |
| 年 | ADR・提案書は書いた年 (西暦 4 桁) のフォルダ。手順書・解説は年で分けない |
| 提出物 | `client/delivery/<提出物名>/` に `deliverable.json` と章を置く。名前は提出物ごと |
| 連番 | ファイル名先頭の `NN-` は同じフォルダの中の読む順。検査は連番を種類の判定に使わない。ADR は 4 桁 |
| 索引 | 各フォルダの `README.md` と `docs/dependencies.md` は `igeta docs-graph` が作る。手で書かない |
| frontmatter | `id` は文書の間で一意の kebab-case (連番を除いたファイル名と揃える)。PRD・Epic・Feature の id はファイル名の番号を小文字にした形 (`prd01-bookshelf`・`prd01-e01`・`prd01-e01-f01`) で、PRD00 は `prd-overview`。`status` は、要件・設計・地図・機能ブリーフ・PRD・Epic・Feature が draft・review・fixed・superseded、ADR が proposed・accepted・amended・superseded・rejected、提案書が draft・submitted・accepted・rejected。fixed の要件・機能ブリーフは `OPEN-nnn` を参照できない (未決の関門)。`depends_on` は上流の id (最上流の要件は、ヒアリング記録を `external:<名前>` で書く)。`context` は、まとまりのフォルダ (`<c>/`) の下の文書で必須で、フォルダ名と同じ名前 (`shared/` の下は無記入か `shared`)。食い違えば違反 |
| 行数 | `line_limit` は雛形の値。読み切れない量になったら、地図は図を削って詳細への入口を増やし、機能ブリーフは機能を分割する |

## 4. person の文書の型

確定する前に人が全部読む文書は、次の順に書く。作り方の詳細と `ai/` の ID は書かない。

1. **結論**: `> **TL;DR**:` から 3 行まで。ID は書かない
2. **図**: 図が要る 20 kind は、kind ごとに許す図種の Mermaid を TL;DR の次の節に 1 枚以上 (正本は要件 02 §8。adr・feature・feature-brief は要らない)
3. **決まりの表**: 行頭が自分の ID の行は、最後の列が `状態`。値は `決定`・`仮` (AI が置いた値。人の承認待ち)・`未決`・`廃` (使わなくなった ID。消さず、番号を再利用しない)
4. **決めてほしいこと**: `| 問い | 対象 ID | 選択肢 | 決まらないと止まること |`
5. **関連**: 上流は文書。下流の欄は `(生成索引が出す)` と書き、`ai/`・`client/` の文書を指さない

`person/`・`client/` の文書には HTML コメントを書かない。書き手に要る指示は、この手引きの §7 にある。生成器が管理する区間 (`AUTOGEN` の dir-index・adr-index・tentative-index) だけは、コメントの形のまま置く。型の検査が ○ でない kind (地図・PRD・Epic・Feature・用語集・機能ブリーフ・ADR・決定台帳) は、表の「型の検査」の区分どおり。地図・まとまりの地図・PRD・Epic・機能ブリーフ・用語集は「決めてほしいこと」を任意の節として持ち、Feature は「確認事項」、ADR と決定台帳はそれぞれの形のまま。

**表示で崩れない書き方** (person の文書は HTML や PDF にしても読めるように書く): (1) 生の HTML (タグ・`<br>`・`<details>`・HTML コメント) を書かない。表のセルは 1 セル 1 文 (Feature の受入条件の結果 (Then) の列だけは、And と「〜しない」を「。」で区切って複数の文を書いてよい)。山かっこの中は日本語で始める。(2) 図は 1 枚で読める量にし、図から文書へ飛ぶ作り (`click`・図の中のリンク) にしない。(3) リンクの文字だけで行き先が分かるように書き (「こちら」にしない)、行き先はファイルの相対パスにする。(4) 文書の中で見出しを重ねない。書いた後で見出しの文字 (番号を含む) を変えない (由来の `<doc-id>#<見出し>`・export の見出しの id・omitSections が見出しの文字で照らす)。

**見出しの「(任意)」**: 雛形の見出しの末尾の「(任意)」は、その版で必須でない節の印。書く文書の見出しには初めから付けず、雛形の見出しから「(任意)」を除いた文字で書く (Igeta の版が上がって雛形の「(任意)」が外れても、必須の節の検査は見出しの先頭の一致で見るので、書いた文書は直さなくてよい)。すでに「(任意)」付きで書いた見出しは、そのまま残す。

## 5. kind の内容・ID 接頭辞・arc42 の章・上限

背骨は arc42 の 12 章。章はフォルダではなく frontmatter `arc42:` が持つ。`ai/` の上限は雛形の `line_limit` で、無い kind は目安 (200 行)。

| kind | 何を書くか | arc42 | ID | 上限 |
|---|---|---|---|---|
| `map` | 何を作るか・誰が使うか・主要フロー (図)・やらないこと・詳細への入口 | — | — | 150 |
| `context-relations` | まとまりの地図 (下流 → 上流の矢印) と、既定から外れる矢印だけの表 | — | — | 100 |
| `prd-overview` | 製品全体の PRD (PRD00)。依存図・入口・概要 (先頭に製品名)・開発範囲・スコープ外・対象デバイス方針・目標と指標・スケジュール (共通の決まり・制約・リスク・TBD は任意) | §1 | CON / KPI / RK / TBD | 150 |
| `prd` | まとまりの PRD。範囲の図・概要・困りごと・目的と指標・ユーザー・機能要件と主なユースケース・UI/UX・エンティティ・制約・リスク・新しい語の候補・参照資料・品質チェック (FAQ・TBD は任意)。PRD 1 本 = まとまり 1 つ | §1 | CAP / UC / UI / ENT / USR / CON / KPI / RK / TBD | 300 |
| `epic` | 作る順の図 (Feature の依存) と受け入れの記録 | §1 | — | 100 |
| `feature` | 誰のどの困りごと 1 文・決まり (R1..)・受入条件 (決まり × 正常・異常・境界、S1..)・確認事項 (Q-01..)。進み具合は書かない (受け入れは Epic の表) | §1 | — | 100 |
| `context-map` | (退役。context-relations と Epic へ) まとまり 1 つの概要・含む機能・隣のまとまりの約束への入口 | — | — | 150 |
| `requirements` | 業務要件・機能要件 (EARS)・制約・前提・スコープ外。全設計書の上流 | §1 | REQ | 150 |
| `function-list` | 機能の一覧と、要件・画面との対応 | §1 | FN | 100 |
| `solution-strategy` | 技術選定・分割方針・費用の上限・使う外部サービス・組織的な決定 (任意)・構成の図 (部品と置き場所) | §4 | SS | 100 |
| `nonfunctional` | 性能・可用性・セキュリティ・監視の閾値・対応する言語など、人が決める水準 | §10 | NFR | 100 |
| `permission-matrix` | ロール・ロール × 機能・データ範囲 | §8 | PRM | 100 |
| `data-management` | 持つデータの区分・個人情報・保持期間・越境・削除の求め・環境ごとの扱い | §8 | DM | 100 |
| `as-is-overview` | 稼働中の構成の図 (部品と置き場所) と外部システム | §3 | ARC | 100 |
| `risks-tech-debt` | リスクと技術的負債 (台帳の正本は課題管理) | §11 | RSK | 100 |
| `operations` | 運用の方針 (連絡・定期作業・復旧の目標) | §7 | OPS | 100 |
| `migration-plan` | 移行とリリースの段階・リリースしてよい条件・切戻しの条件 | §7 | MIG | 100 |
| `business-flow` | 業務の流れ (図)・アクター・例外・時間軸 | §6 | BF | 100 |
| `screen-spec` | 画面の一覧・遷移 (図)・空とエラーの見え方・権限による表示 | §5 | SCR | 100 |
| `feature-brief` | (退役。Epic と Feature へ) 機能 1 つの WHAT/WHY・ストーリー・対象外・関わる REQ ID | §1 | — | 150 |
| `glossary` | 名前になる語と英語識別子 (プロダクトに 1 つ) | §12 | — | — |
| `adr` | 重要な決定と根拠 (MADR)。append-only | §9 | — | — |
| `decision-log` | 決めたこと (DEC) と未決のこと (OPEN) の台帳 | — | DEC / OPEN | — |
| `crosscutting` | 認証・エラー形式・ログ・冪等性・テナント隔離・レイヤの依存の向き・品質目標の達成手段など、全構成要素に効く方式 | §8 | XC | 200 |
| `code-definitions` | 区分値の格納値と対応。表示名は glossary | §8 | CD | 200 |
| `messages` | エラー文言・通知の文言カタログ。宛先・タイミングは business-flow | §8 | MSG | 200 |
| `i18n` | 文言カタログ・ロケール依存の振る舞い・翻訳の流れ。対応する言語は nonfunctional | §8 | I18N | 200 |
| `infra-design` | 配置・ネットワーク・権限境界の図、設定値、Secret、環境分離、バックアップと監視の設定、稼働中の資源 | §7 | INF | 200 |
| `secrets-management` | 鍵・認証情報の保管と入れ替えの手順 (雛形なし) | §8 | — | 200 |
| `external-integration` | 外部サービスとの接続の技術仕様 (雛形なし) | §3 | — | 200 |
| `test-plan` | テストの種類・環境・合格基準・品質ゲート・品質目標の測り方 | §10 | TSP | 200 |
| `domain-overview` | コンテキストマップ・図の規約 | §5 | — | 200 |
| `aggregate-map` | 集約の境界と責務 | §5 | — | 200 |
| `context-contract` | 他のまとまりに見せてよいもの (API・イベント・データ) だけ | — | — | 150 |
| `api-spec` | API の一覧・認証・エラー・冪等性・外部 IF | §5 | API | 200 |
| `table-spec` | テーブル・列 (生成)・制約・インデックス | §5 | TBL | 200 |
| `domain-model` | クラス図 (実装と照合)・クラスとファイルの対応 | §5 | class 名 | 200 |
| `sequence-spec` | ユースケースごとのシーケンスと失敗時の扱い | §6 | SEQ | 200 |
| `state-machine` | 集約の状態遷移表 | §6 | STM | 200 |
| `module-spec` | module の公開面・依存・差し替え可能な port | §5 | MOD | 200 |
| `job` | バッチ・定期ジョブの冪等性・失敗時の通知と再実行 | §6 | JOB | 200 |
| `test-spec` | 機能ごとのテストケース | §10 | TST | 200 |
| `tasks` | 機能ごとの実装タスク分解 (spec-kit の行形式) | — | T (`T001`) | 100 |
| `guide` | how-to。手順を 100 行以内で | — | — | 100 |
| `explanation` | 決定の材料になる調査・背景 | — | — | 200 |
| `runbook` | 障害・運用シナリオごとの手順。1 手順 1 コマンド | — | RUN | 100 |
| `implementation-order` | 実装順序と各ステップの DoD。着手順の表だけプロジェクトで埋める | — | — | 100 |
| `document-taxonomy` / `human-review` / `provenance-workflow` | Igeta の手引き 3 本 (この文書など)。利用 repo には写さない | — | — | — |
| `delivery-chapter` | 顧客に提出する章 1 本 | — | — | — |
| `proposal` | 顧客に出す提案書。accepted → ADR へ | — | — | 200 |

## 6. 依存の向き

`depends_on` は上流 → 下流。上流を直したら、下流を全部見直す。`ai` は `person` に従い (`ai` → `person`)、`client` は `person`・`ai` に従う。`person` は `ai`・`client` を指さない。`ai/specs/` の文書は、`depends_on` を辿ると `person/` に届く。

```mermaid
flowchart TB
  subgraph person["person/ — 人が決める"]
    REQ["requirements"] --> FN["function-list"] & NFR["nonfunctional"] & DM["data-management"] & BF["business-flow"]
    FN --> PRM["permission-matrix"] & SCR["screen-spec"]
    NFR & REQ --> SS["solution-strategy"]
    NFR & DM --> OPS["operations"] --> MIG["migration-plan"]
    DM --> MIG
    BF --> SCR
  end
  subgraph ai["ai/ — 人の決めに従って作る"]
    XC["crosscutting"]
    INF["infra-design"]
    API["api-spec"] --> SEQ["sequence-spec"]
    DOM["domain-model"] --> TBL["table-spec"] & STM["state-machine"] & SEQ
    TSP["test-plan"] --> TST["test-spec"]
  end
  NFR & PRM & DM --> XC
  SS & NFR & DM & OPS --> INF
  FN & SCR & PRM --> API
  REQ & BF --> DOM
  NFR & FN & DM & MIG --> TSP
  BF --> STM
  person --> client["client/ — 顧客に出す章・提案書"]
```

図に無い `glossary` / `as-is-overview` / `adr` / `decision-log` / `map` / `guide` / `explanation` / `runbook` は、特定の上流を持たない独立の文書。`map`・`decision-log` は人の入口で、`depends_on` ではなく本文リンク (地図から要件定義への「詳細への入口」) と ID 参照 (`DEC-nnn`・`OPEN-nnn`) でつながる。検査 (`igeta template-check --require-human-review`) はこのリンクと参照の有無を見る。詳しくは人間レビュー層の手引き (`03-human-review.md`)。

## 7. 書き方の指示 (person・client の雛形から移した)

| kind | 指示 |
|---|---|
| `map` | ここだけ読めば「何を作り、誰が使い、どう動くか」が分かるようにする。要件の全文・受入条件・実装の詳細は書かず、「詳細への入口」からリンクする。「何を作るか」は 2〜3 文 (業務課題と解き方だけ。技術選定は書かない)。主要フローの図は 1 枚で、分岐は 2〜3 個まで (それ以上は入口へ逃がす)。「やらないこと」は、言わないと入ってくるものを名指しする。`requirements` の全文書を「詳細への入口」に列挙する (検査が見る)。PRD を持つ repo では、何を作るか・誰が使うか・やらないことは PRD00 の節を文で指す (リンクにしない) |
| `context-relations` | 製品に 1 枚。冒頭の図は `flowchart TB` で、ノード ID はまとまりの slug、矢印は下流 → 上流。跨ぎの既定 (ADR-0025) から外れる矢印だけを点線にし、表に 1 行ずつ「外す既定・代わりの決め・理由」を書く。既定どおりの矢印は表に書かない。図の向きとノード ID は検査が読む約束なので崩さない |
| `prd-overview` | 製品全体の値 (製品名と概要・開発範囲・スコープ外・対象デバイス・共通の決まり・指標・スケジュール) とまとまりを跨ぐ未決の持ち主。全体の依存図は機械が作る (手で直さない)。PRD の一覧は書かない (生成索引が出す)。横断の Epic は PRD00 に提げる |
| `prd` | 誰のどの困りごとを解くかを人の言葉で書く。人が決める値と未決はこの PRD に 1 回だけ書き、他の節・基本設計・ai の文書は ID で指す (各節の持ち主は雛形の案内文)。必須の節で書くことが無ければ「該当なし」。範囲の図に Epic の名前を描かず、用語の定義の表と Epic の一覧は置かない (用語集と生成索引が持つ)。「新しい語の候補」の表は、合意 (PR の merge) で用語集へ移し、行を消す。登場人物と会社は架空の名前にする。ID の書き方と PRD の呼び方は §3。冒頭の図は範囲の flowchart。UC の図 (sequenceDiagram) は §6-2 に置き、利用者・外部システムと本システムの間だけを描く (本システムの中の部品は ai の sequence-spec が描く) |
| `epic` | 冒頭の「作る順」の図だけで Feature の順を決める: `flowchart TB`、ノード ID は Feature の番号の `-` を `_` に、ラベルはファイル名の名前の写し、矢印は先に作る → 後に作る、他の PRD の Feature は `[[ ]]`。Feature の一覧の表は書かない。「受け入れ」節は、全 PBI の Issue が閉じた後に担当 AI が行を足す PR を出し、人が動くものを触って merge する (ADR-0028)。補足資料は、Epic の本文に収まらない図表・計算式・判定表だけ |
| `feature` | 誰のどの困りごとを 1 文で。決まりは表の上に R1. から 1 文ずつ書き、受入条件は 1 シナリオ 1 行で、決まり 1 つに正常・異常・境界をそろえる (目安: Feature 1 つに決まり 2、決まり 1 つにシナリオ 3)。And は結果の列の中で「。」で区切り、起きてはいけないことは結果の列に「〜しない」で書く。まとまりを跨ぐ決め事 (本が消えてもメモは残る、など) もここに出す。関連の表に受ける CAP を `<PRD の id>/CAP-nnn` で書く。確認事項は Q-01 からで、受入条件の読み方の問いだけ。進み具合の列と図は置かない。`requires`・`depends_on` は手で書かない (Epic の図から機械が作る) |
| `context-map` | (退役。新しく作らない) 全体の地図の次に読む。要件の全文・受入条件・隣のまとまりの内部実装は書かない。含む機能には、関わる `feature-brief` のリンクを全部列挙する (検査が見る)。隣のまとまりへは `context-contract` (約束の 1 枚) だけを列挙し、内部の文書へ直接リンクしない |
| `requirements` | PRD を持つ repo では AI が PRD から作り、手で直さない。REQ で追跡する社内の文書で、行は出典の列に PRD の修飾 ID を書く。客先へは、この文書と PRD から AI が `client/delivery/` の章を書いて由来を付けて渡す (この文書そのものは提出物の章にならない。章には既定で REQ・PRD の番号を載せない)。上流・下流を各 1 行以上 (「なし (最上流)」は可)。業務要件は「誰が何のために」(システム要件ではなく業務の目的)。機能要件は EARS で、「<トリガ>のとき、システムは<応答>しなければならない」に固定する (パターン: Ubiquitous 常時 / Event 事象 / State 状態 / Unwanted 異常 / Optional 機能任意)。「〜できる」「〜を考慮する」は検証できないので書かない。制約は法令・既存システム・予算・納期。前提は「崩れたら設計をやり直す」ものだけで、崩れたときのコストを添える。スコープ外は「いつ判断するか」まで書く |
| `function-list` | 機能の粒度は画面の 1 操作 = 1 機能。「対応 REQ」が空の行を作らない (空 = 要件の漏れ)。要件 → 機能と機能 → 要件の両方向で確かめる |
| `solution-strategy` | 1 行 1 決定、理由は 1 行。比較表は ADR に書く。ここに無い構造を実装で増やさない (増やすなら本書と ADR を先に直す)。費用は月額の上限を実数で書く。無料枠に頼るなら、枠を超えたときの額も書く |
| `nonfunctional` | 数値で書く (「高速」「使いやすい」は書かない)。測り方は `test-plan` に書く。閾値は「誰に・何分以内に知らせるか」まで決める |
| `permission-matrix` | 記号は R 参照・C 作成・U 更新・D 削除・— 不可。空欄を残さない。権限は操作だけでなくデータ範囲 (自テナント・自分の予約) とセットで決める。他の文書は本書の ID を引き、同じ権限を再掲しない |
| `data-management` | 区分ごとに、個人情報か・保持期間・越境・削除の求めへの対応・環境ごとの扱いを 1 行で決める。期間と国は数値と名前で書く (「適切に」は書かない) |
| `as-is-overview` | いま動いているものだけを書く (計画中は `solution-strategy`)。C4 の L1 と L2 は別の図にする (L1 は利用者と外部システムだけ)。外部システムは通信相手を全部列挙する |
| `risks-tech-debt` | 確率と影響は 高・中・低 の 3 段階。早期兆候は、顕在化する前に観測できるもの (無ければ「無し」)。負債は意図して先送りしたものだけ (知らずに積んだものは欠陥なので直す)。「対応しない」と決めたものは受容として書く。期日・担当・進捗は課題管理ツールが正で、本書に写さない |
| `operations` | 方針を書く。手順は稼働後に `ai/handbook/runbooks/` へ切り出す。監視は「閾値 → 通知先」まで決める |
| `migration-plan` | 切戻しの条件を、数値で先に決める。データ移行は件数の一致ではなく、業務が回ることで確かめる |
| `business-flow` | 例外系を正常系より先に決める (「起きたらどうする」が決まっていない例外は設計されていない)。システム外の人手の作業も図に含める。図はアクター単位のレーンで、システムの境界を `subgraph` で示す。PRD を持つ repo では、利用者・外部システムと本システムのやり取りの順は PRD の UC (`<PRD の id>/UC-nnn`) を指し、図に描き直さない。この文書の図は人と人の受け渡し・人手の作業・業務上の例外の扱い |
| `screen-spec` | 全画面に空とエラーの見え方を決める (ローディングの形はコードが決める)。ロールごとの可否は `permission-matrix` の ID を引き、画面固有の表示制御だけ書く |
| `feature-brief` | (退役。新しく作らない) 正本 (要件・設計) は変えない。WHAT/WHY とユーザーストーリーだけを書き、要件文と受入条件は書かない (二重になる)。優先度は P1 (無いと成立しない)・P2 (無いと不便)・P3 (無くても回る)。「単独で試せる」は、そのストーリーだけを実装して確かめられるか。関わる REQ は `<doc-id>/REQ-nnn` の形で列挙するだけ |
| `glossary` | プロダクトに 1 つ置き、まとまりが複数でもファイルを分けず「まとまり」の列で分ける。載せるのは名前になる語の 3 種だけ: コードの型・表・列になる語 / 画面に出る語 / 相手と意味がぶれる語。PRD・設計書・コードは本書の語と英語識別子だけを使う。英語識別子は 1 行に 1 つをバッククォートで囲み、型は PascalCase、属性 (項目・列) は camelCase、名前にならない語は `—`。略語は先頭だけ大文字 (`HttpServer`)。ほかの名前は書かずに導く: 変数は先頭を小文字、Firestore のコレクション名は型の kebab の複数形 (`StockItem` → `stock-items`)、doc の項目名は TS が camelCase・rust が snake (`reserved_at`)、SQL の表名・列名は snake。複数形は語尾 `s` で、不規則な形 (`categories`) は `igeta expand --aggregates` に渡し、本書には書かない。まとまりの列は `—` (全体共通) か、`ai/specs/<c>` と `apps/<app>/backend/src/modules/<c>` の `<c>` と同じ slug。混同しやすい語の列は、別の正しい語を書き、使わせない語は末尾に `使わない: 語・語` と並べる。例: `` \| 予約 \| `Reservation` \| booking \| 利用者が枠を押さえたこと \| 仮押さえ \| ``・`` \| 予約日時 \| `reservedAt` \| booking \| 予約が確定した時刻 \| 利用日時 \| ``・`` \| 施設 \| — \| — \| 会議室がある建物 \| 拠点。使わない: 館・建屋 \| `` |
| `adr` | 重要・高コストな決定を、複数案から基準に沿って 1 つ選んだものだけ。Status に日付・決めた人・決定 ID を書き、変えるときは旧い内容を履歴に残す。Decision は「決めた / なぜ / 捨てた / 効く所 / 見直し」の 5 行の表だけ (表の見出し行が「決めた」)。収まらなければ決定を割る (ADR-0026)。捨てた案は採用案より長くしない。見直しは観測できる条件で。関連は箇条書きでもよい。旧い 9 節の ADR は書き直さない |
| `decision-log` | 決定は 1 決定 1 行で、日付・決めた人・原文の引用・決定・影響する文書を空欄にしない。未決は 1 論点 1 行で、論点と「仮置き値」を空欄にしない。決定の中身 (背景・検討) は ADR か要件に書く。他の文書が「CEO が決定」などと書くなら `DEC-nnn` を、「仮置き」と書くなら `OPEN-nnn` を、ここに実在させる (検査が見る)。「仮置き」の一覧は `igeta docs-graph --write` が生成する |
| `delivery-chapter` | `igeta export` が束ねる章 1 本。`deliverable.json` の `chapters` の順に束ね、本文 (`#` 見出しの次から) がそのまま PDF になる。社内 ID (`DEC-`・`REQ-` など) を本文に残すと `forbid` が見つけて export を止める。```` ```mermaid ```` は図として描画される。節を書いたら `igeta provenance-capture` で付属ファイルに由来を記録する (`04-provenance-workflow.md`) |
| `proposal` | 背景と課題は相手の言葉で書く (こちらの都合を課題にしない)。調査結果は一次情報だけで、出典の URL と確認日を添える (「〜らしい」は書かない)。推奨案は相手の判断基準 (費用・期間・リスク) で説明する。崩れたら金額・期間が変わる前提を明示する |

### 退役した kind からの移行

`docs-migrate` は段を足さない (どれも機械で決められない)。退役した 2 kind は Igeta 1.0.0 まで検査が通り、1.0.0 で消える。

| 旧 | 新 | 手順 |
|---|---|---|
| feature-brief (`person/design/<c>/features/`) | Epic のフォルダ + Feature | まとまりごとに Epic を切り、1 ストーリー = 1 Feature にする。Given/When/Then は受入条件の前提・操作・結果の列に (But は結果の列に「〜しない」で)、関わる REQ は関連へ |
| context-map (`person/design/<c>/00-map.md`) | context-relations | 隣接の矢印を 1 枚の地図 (`person/design/shared/11-context-relations.md`) へ下流 → 上流で集める。含む機能は Epic へ |

arc42 の章ごとの意味と外部標準は、[設計書テンプレが参照した外部標準](https://github.com/SakakitaniJunya/Igeta/blob/main/docs/ai/handbook/explanation/01-design-doc-standards.md) にある。

## 8. Igeta の手引きの置き場所

この手引きと、人間レビュー層の手引き (`03-human-review.md`)・由来の手順 (`04-provenance-workflow.md`) は、Igeta の版ごとに決まる説明書なので、利用 repo の `docs/` に写さない。`AGENTS.md` と `docs/README.md` から、インストールした版のものを指す: `node_modules/igeta/templates/docs/ai/handbook/how-to/`。実装順序の手引き (`02-implementation-order.md`) は、プロジェクトが着手順を埋める文書なので、利用 repo の `docs/ai/handbook/how-to/` に置く。

## 9. 製品・PRD・Epic・Feature・PBI の関係と書く順

製品の困りごとから GitHub Issue までは、親子の木になる。決めの正本は ADR-0021 (人の 3 層と AI の 5 層。PRD を持つ repo の値の持ち主と人の関与は ADR-0038 (提案中) で改める)・ADR-0022 (PRD とまとまり)・ADR-0023 (番号と値の持ち主)・ADR-0027 (PBI と Issue)・ADR-0028 (Epic の受け入れ)。この節はその読み方で、決まりを足さない。

```mermaid
flowchart TB
  legend["読み方: 実線は 親 → 子 (子の番号は親が振る)。点線は 名前の対応。<br/>ラベルは 親 : 子 の数。N は上限 99 (各段 2 桁)。? は決めていない"]
  product["製品"] -->|"親 1 : 子 1"| overview["PRD00-overview"]
  overview -->|"親 1 : 子 N"| prd["PRDnn-slug"]
  overview -.-|"1 : 1"| shared(["まとまり shared"])
  prd -.-|"1 : 1"| context(["まとまり slug"])
  overview -->|"親 1 : 子 N (横断の Epic)"| epic["Epic PRDnn-Enn"]
  prd -->|"親 1 : 子 N"| epic
  epic -->|"親 1 : 子 N"| feature["Feature PRDnn-Enn-Fnn"]
  feature -->|"親 1 : 子 ?"| pbi["PBI PRDnn-Enn-Fnn/PBI-nn"]
  pbi -->|"1 : 1"| issue["GitHub Issue"]
```

子が 0 個の親を許すかは決めていない。Feature 1 つに PBI がいくつあってよいかも決めていない (番号の形 `PRD01-E01-F01/PBI-01` は複数を書けるが、ADR-0023 は数を書いていない)。

| 親 | 子 | 多重度 | 何が持つか | 根拠 |
|---|---|---|---|---|
| 製品 | PRD00-overview | 1 : 1 | 固定の名前 `person/prd/PRD00-overview.md` | ADR-0021 |
| PRD00-overview | PRDnn | 1 : N | 番号は PRD00 が振る。名前はファイル名 | ADR-0023 |
| PRDnn | まとまり | 1 : 1 | まとまりの名前は PRD の slug (`PRD01-bookshelf` → `bookshelf`)。PRD00 は `shared` | ADR-0022 |
| PRD (PRD00 を含む) | Epic | 1 : N | 番号は PRD が振り、所属はパス `person/epics/<p>/`。横断の Epic は PRD00 に提げる | ADR-0022・ADR-0023 |
| Epic | Feature | 1 : N | 番号は Epic が振り、Epic と同じフォルダに置く | ADR-0023 |
| Feature | PBI | 決めていない | 番号 (`/PBI-nn`) は plan が振る。中身は tasks 文書の節 | ADR-0023・ADR-0027 |
| PBI | GitHub Issue | 1 : 1 | 題の鍵 `PRD01-E01-F01/PBI-01`。状態は Projects | ADR-0019・ADR-0027 |

親子ではない関係が 3 つある。作る順は Epic の図が持ち、他の PRD の Feature を先に置ける (ADR-0023・ADR-0024)。要件定義書の REQ と機能一覧の FN は退役しない。PRD を持つ repo では、REQ・FN は AI が承認済みの PRD から作り、値を写さず出典に PRD の修飾 ID (`<PRD の id>/CAP-001`) を書く。Feature は受ける CAP を関連の表で指す。用語集は製品に 1 つで、PRD の「新しい語の候補」は合意で用語集へ移る。

| 順 | 書くもの | 置き場所 | 雛形 (`templates/docs/` の下) | 書く人 → 確定させる人 | 根拠 |
|---|---|---|---|---|---|
| 1 | 製品全体の PRD | `person/prd/PRD00-overview.md` | `person/prd/PRD00-overview.md` | 人か AI (AI が根拠なく置く値は本文に書かず、TBD 一覧の未確定の内容に「仮: …」と書く) → 人 (PR の merge) | ADR-0021 |
| 2 | まとまりごとの PRD | `person/prd/PRDnn-<slug>.md` | `person/prd/__prd__.md` | 同上 | ADR-0022 |
| 3 | Epic と作る順の図 | `person/epics/<p>/PRDnn-Enn_<名前>/PRDnn-Enn.md` | `person/epics/__prd__/__epic__/__epic-id__.md` | AI が下書き → 人 (PR の merge) | ADR-0023・ADR-0024 |
| 4 | Feature (受入条件・確認事項) | 同じフォルダの `PRDnn-Enn-Fnn_<名前>.md` | `person/epics/__prd__/__epic__/__feature-id__.md` | AI → 人が承認し、確認事項と TBD に答える | ADR-0021 |
| 5 | 要件定義書・機能一覧・基本設計 (person の kind)、spec・plan (Feature を PBI に分ける) | `person/requirements/`・`person/design/` と `ai/` の各 kind (§2)。plan の置き場所は後の ADR で決める | 各 kind の雛形 | AI が承認済みの PRD から作る (PRD に節の無い値は状態 `仮`) → person の kind は評価する AI が PRD と照らした後に人が読んで承認 (PR の merge で `仮` を `決定` に)、ai の kind は評価する AI | ADR-0021 |
| 6 | tasks (PBI ごとの節と `**Issue**:` の行) | `ai/specs/tasks/NN-slug.md` | `ai/specs/tasks/__feature__.md` | AI → 人 (計画の PR の merge) | ADR-0027 |
| 7 | PBI の Issue (本文は tasks 文書へのリンクだけ) | docs/ の外 (GitHub Issue と Projects) | — | AI が計画の merge の後に起票し、状態を更新する | ADR-0019・ADR-0027 |
| 8 | Epic の「受け入れ」節の行 | 3 の Epic の文書 | 3 と同じ | 全 PBI の Issue が閉じたら AI が PR を出す → 人が動くものを触って merge | ADR-0028 |

人の関与は、PRD の承認・Feature の承認・確認事項と TBD への回答・基本設計の承認・Epic の受け入れ (ADR-0021 の「3 回」を ADR-0038 (提案中) で改める)。PRD と基本設計は PR を分け、PRD を先に merge する。PRD00 の PRD 一覧と全体の依存図、PRD の Epic 一覧、Epic の Feature 一覧、Feature の `requires`・`depends_on` は手で書かず、生成索引と機械が出す (ADR-0023・ADR-0024)。作法の skill は、1〜2 が `create-prd-overview` (型は上の雛形 2 本)、5〜7 が `plan-by-feature`。

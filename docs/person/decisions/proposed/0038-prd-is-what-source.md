---
id: adr-0038-prd-is-what-source
title: ADR-0038 PRD が What の正本 — 人の決める値と未決は PRD に 1 回だけ書き、基本設計は PRD を指す
type: adr
kind: adr
arc42: 9
status: proposed
canonical: true
owners: [eng, product]
created: 2026-11-29
proposed: 2026-11-29
awaiting: CEO
depends_on: [adr-0022-context-is-prd-slug, adr-0023-numbering-and-value-owners]
relates_to: [adr-0021-document-layers-person-ai, adr-0010-value-ownership, adr-0002-role-boundary-invariants, adr-0005-enforcement-rollout-and-canonical-sync, adr-0011-person-diagram-first]
---

# ADR-0038: PRD が What の正本 — 人の決める値と未決は PRD に 1 回だけ書き、基本設計は PRD を指す

> **TL;DR**: PRD を持つ repo では、PRD に節のある値と製品の未決の持ち主は PRD。要件定義書と基本設計は AI が PRD から作って PRD の ID を指し、人が読んで承認する。
> - fixed の PRD は TBD を持てず、確定の文書は PRD の TBD を指せない
> - PRD の行数は図を除いて数え、上限を超えたら警告。主なユースケースは PRD の UC と sequenceDiagram が持つ
> - ADR-0021・ADR-0010・ADR-0002・ADR-0005・ADR-0011 の一部を改める。5 本の本文は変えない

## 関連

- **上流 (depends_on)**: ADR-0022 (PRD とまとまり) / ADR-0023 (番号と値の持ち主)
- **改める (relates_to)**: ADR-0021 の決めた (map・requirements・function-list の役割、PRD と REQ・FN の向き) となぜ (人の関与の回数) / ADR-0010 決定 1 の頭と決定 4 (PRD を持つ repo では移す先が PRD) / ADR-0002 条件 11 (仮と未決の集まる所) と条件 16 の追加、条件 7 (「他の kind は雛形の行数上限」で強さは違反) の prd・prd-overview の分 / ADR-0005 の決定の表 (新しい構成では条件 8 のほかは即違反) に条件 7 の prd・prd-overview の分を足す / ADR-0011 決定 5 (person の図は俯瞰、部品間のシーケンスは ai) に、prd の 2 枚目以降に UC の sequenceDiagram (利用者・外部システムと本システム 1 本の間) を置く例を足す。冒頭の図は範囲の flowchart のままで、許す図種の表 (要件 02 §8) は変えない
- **変えない**: ADR-0001 (person は人が承認する) / ADR-0008 (AI が person に書いた値は人の承認まで仮)
- 本文を書き換える改訂は承認後の本文の変更として docs-check で落ちる (Issue #59)。置換は残す決定まで失効させる (ADR-0020 と同じ判断)
- **下流**: PRD の雛形 2 本・Epic と Feature の雛形・地図と要件定義書の雛形・sequence-spec の雛形・提出物の雛形・文書体系の手引き §3・§4・§5・§7・§9・人間レビューの手引き・提出物の解説・skill 4 本・DocTemplateCheck・ProvenanceCheck

## Status

2026-11-29 提案。承認者の決定 (PRD が正本、要件定義書は AI が PRD から作り手で直さない、基本設計は人も読んで承認する、未決は PRD の TBD 一覧に置く) を受け、細目を決めた。行数の扱い (Decision (6)) とユースケース (Decision (7)) は、PRD の行数の上限と、時系列の図によるユースケースの不在への指摘を受けて足した。客先へ渡す形は提出物の章へ書き写す段で実現する (Decision (2))。HTML で表示する仕組みは別の ADR に置く。

## Decision

| 決めた | PRD を持つ repo では、(1) PRD (prd-overview・prd) に節のある値の持ち主は PRD で、PRD の項目に ID を振り (接頭辞と書き方は文書体系の手引き §3)、外からは `<PRD の id>/<ID>` で指す。(2) 要件定義書は AI が PRD から作り、手で直さない。要件定義書は REQ で追跡する repo の中の文書で、提出物そのものではない。客先と合意する中身の出どころは PRD で、客先へは AI が PRD と要件定義書から提出物の章を書き、由来を付けて渡す。章には既定で REQ・PRD の番号を載せない (提出物の雛形の forbid)。REQ・FN の番号、TraceCheck、提出物の作り方は変えない。(3) 基本設計 (person の requirements・design の kind) は AI が PRD から作り、値を写さず PRD の ID を出典に書く。PRD に節の無い値の持ち主は ADR-0010 の表のまま。基本設計は人が読んで承認し、評価する AI は人が読む前に PRD と照らす。(4) 製品の中身の未決は PRD の TBD 一覧に置き、決定台帳の OPEN に書かない。status が fixed の PRD は TBD を持てず、fixed・accepted の文書は PRD の TBD を指せない (ADR-0002 の条件 16。人間レビュー層の検査 `--require-human-review` で見る)。「仮置き」は PRD の TBD を指してもよく、由来の検査は TBD を持つ正本の行を未決に数える。(5) PRD の新しい節はこの版で任意、Igeta 1.0.0 で必須にする (ADR-0005)。(6) prd・prd-overview の行数は、図 (閉じていて図種が読める Mermaid の塊。開きと閉じの行を含む) を除いて数え、雛形の上限 (300・150) を超えたら警告にする。違反にせず、Igeta の版でも違反に上げない (ADR-0002 条件 7 と ADR-0005 の例外)。図 1 枚の量は 40 行の警告 (ADR-0011 決定 3) が見る。(7) PRDnn は主なユースケースを UC-nnn で持ち、他のアクターが関わる UC だけ sequenceDiagram を描く。冒頭の図は範囲の flowchart のままで、UC の図は 2 枚目以降に置く (許す図種は冒頭の図に当て、2 枚目以降の図種は見ない今の検査のまま。要件 02 §8 と Role.ts は変えない)。図は利用者・外部システムと本システム 1 本の間だけで、本システムの中の部品は ai の sequence-spec、人と人の受け渡しは business-flow が描き、どちらも UC を指す |
|---|---|
| なぜ | 人が同じ値と同じ未決を何か所でも読み書きするとずれる。利用 repo では同じ未決が 6 文書に写っていた。PRD だけ読めば決めたことと未決が分かり、基本設計は PRD で読んだ値を読み直さずに承認できる。行数: PRD は大きい版の約 24 節を受けるので、図まで数えた上限では中規模のアプリで超える。上限の値に外の根拠が無く、実測の無い値は違反にしない (ADR-0002 の却下した選択肢)。ユースケース: 受入条件の表は 1 シナリオ 1 行で、利用者・外部システムとのやり取りの順が読めない |
| 捨てた | PRD を薄く保ち値を基本設計の kind に散らす / 基本設計を評価する AI だけで通す (ADR-0001・0008 と食い違う) / 未決を決定台帳の OPEN に集めて PRD から指す (PRD だけでは未決が分からない) / 3 本の ADR の本文を書き換える / 3 本を置換して退かせる / PRDnn の上限を上げるだけ (図が増えると同じことが起きる) / 図を数えない扱いを全 kind に広げる (○ の kind は図で上限を緩めない決まり。テスト仕様 08) / ユースケースの図を Feature ごとに置く (feature は図が要らない kind で、UC は Feature を跨ぐ) / 基本設計だけに任せる (PRD だけ読んでもやり取りの順が分からない) / prd の許す図種に sequenceDiagram を足す (冒頭を sequenceDiagram にした PRD も通り、範囲の図を強いる力が弱まる) / TBD を指す行の状態と PRD の ID の範囲書きを今すぐ機械で止める (当たる行がまだ無い。評価する AI が人の読む前に見る) |
| 効く所 | 雛形 (prd・prd-overview の節・id_prefixes・line_limit 300 と 150、epic・feature・map・requirements・sequence-spec、提出物の forbid)・手引き・提出物の解説・skill 4 本・DocTemplateCheck (TBD の関門・仮置き・ID 0 件の PRD・PRD の行数の警告)・ProvenanceCheck (TBD を未決に数える) |
| 見直し | PRDnn の行数の警告 (図を除いて 300 行超) が 2 件出たとき (まとまりを分けたか、分けない理由を見る) / 図が 40 行の警告を出す PRD が 2 件出たとき (図に本文を逃がしていないか) / PRD に節のある値を、PRD の ID も TBD も持たずに書いた基本設計の行が評価で 2 件以上見つかったとき / 人の読む量の測定 (ADR-0002 条件 8) で PRD と Epic を数えると決めたとき / TBD を指すのに状態が決定の行、または PRD の ID の範囲書きが評価で 2 件以上見つかったとき (機械の検査を足すか見る) |

## 承認の履歴

> `igeta decision-accept|reject|supersede|amend` だけが行を足す。手で書かない (docs-check が落とす)。

| 日付 | 事象 | 前→後 | 決めた人 | 根拠 | 根拠 commit | 本文指紋 | メモ |
|---|---|---|---|---|---|---|---|

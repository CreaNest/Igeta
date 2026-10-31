---
depends_on:
  - docs/person/prd/00-prd-overview.md
  - docs/person/prd/01-questions.md
  - docs/person/prd/FN_1_店舗マップ_MVP_PRD.md
  - docs/person/prd/FN_3_ネット販売一覧_MVP_PRD.md
  - docs/ai/architecture.md
sync_hash:
  docs/person/prd/00-prd-overview.md: 6d94b41facda69e7a4793e32cde7aad288d780a5a24182cbee2db022eb88787f
  docs/person/prd/01-questions.md: ce66b6d9c23b3693f292de0a4e3d14f0c2d7489e108c3de423e885ada60e374e
  docs/person/prd/FN_1_店舗マップ_MVP_PRD.md: 278869fcf14ac4b7329d922ef7d1cde3e139746695581931772e8573770f65dd
  docs/person/prd/FN_3_ネット販売一覧_MVP_PRD.md: d957fa6ee4d993c6f6c269721d0b5e984f3a59705de30898102199861aec4d0f
  docs/ai/architecture.md: 0e5e10083494287e8c880cf15efcc6e8d0a1bff0c35959480601e5050cd18f8d
---

# 対向システム一覧 — ユニフォームマップ (FN_1〜FN_4)

状態: 起案 (人の合意前)

| 項目 | 内容 |
|---|---|
| 元 PRD | `docs/person/prd/00-prd-overview.md`、`docs/person/prd/FN_1_店舗マップ_MVP_PRD.md`、`docs/person/prd/FN_3_ネット販売一覧_MVP_PRD.md` |
| 対象フェーズ | MVP |
| 作成日 | 2026-10-31 |

## 対向システム一覧

FN_2・FN_4 の §8 は「外部連携: なし」。

| ID | 対向システム | 連携方向 | 連携内容 | 方式 | 認証 | 頻度・タイミング | 根拠 (PRD の節) | 備考 |
|---|---|---|---|---|---|---|---|---|
| IF-01 | OpenStreetMap (地図タイル) | 受信 | 店舗マップの地図の背景のタイル | API (ブラウザが HTTP でタイルを取得する。Leaflet) | `TBD` | SCR-FN1-01 の地図を表示・移動するたび | 概要 §2・§6、FN_1 §4・§8・§9 | 帰属表示を地図の右下に出す。タイルが取れなくても、ピンとリストは出す |
| IF-02 | 外部の販売サイト | なし (来訪者がリンクで移るだけ。データの送受信は無い) | ユニフォームの販売ページへのリンク | リンク (新しいタブ。`rel="noopener noreferrer nofollow"`) | なし | 「販売ページを開く」を押したとき (SCR-FN3-01、SCR-FN1-02 のネット販売欄) | 概要 §1.4・§2・§6、FN_3 §4・§8 | 価格・販売状況は取り込まず、運営管理者が登録した値を出す。Q-05 で自動収集に変わると受信の連携になる。次フェーズの BAT-01 は販売ページへアクセスする |

## 接続情報

| ID | 接続先 | 秘密情報の置き場所 |
|---|---|---|
| IF-01 | `TBD` (タイルの提供元と URL) | なし |
| IF-02 | 通販リンク (ENT-005) ごとの URL | なし |

## ネットワーク構成

- IF-01・IF-02 とも、来訪者のブラウザがインターネットへ直接つなぐ。MVP の API サーバーから外部への通信は無い (`docs/ai/architecture.md` §1・§2)
- 閉域・プロキシの有無: `TBD`

## 確認事項

| No | 対象 ID | 内容 | 確認先 | 状態 |
|---|---|---|---|---|
| 1 | IF-01 | タイルの提供元 (OpenStreetMap の公式タイルサーバーか、別の配信元か)、その利用条件と認証 | 開発チーム | 未確認 |
| 2 | IF-02 | 掲載する販売サイトの規約 (直リンク・価格の転載の可否) (`TBD-FN3-03`) | 発注者 | 受領待ち |
| 3 | IF-02 | 通販情報を販売サイトから自動収集するか (Q-05)。自動収集なら、方式・認証・頻度をこの一覧に足す | 発注者 | 回答待ち |
| 4 | — | 閉域・プロキシなど、ネットワークの経路の制約 | 開発チーム | 未確認 |

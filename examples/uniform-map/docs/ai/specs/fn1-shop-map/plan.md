---
meta:
  depends_on:
    - docs/person/prd/FN_1_店舗マップ_MVP_PRD.md
    - docs/ai/architecture.md
  sync_hash:
    docs/person/prd/FN_1_店舗マップ_MVP_PRD.md: sha256:278869fcf14ac4b7329d922ef7d1cde3e139746695581931772e8573770f65dd
    docs/ai/architecture.md: sha256:0e5e10083494287e8c880cf15efcc6e8d0a1bff0c35959480601e5050cd18f8d
---

# FN_1 店舗マップ 実装計画

[spec.md](./spec.md) を、PRD の Feature 単位の PBI に分けて実装する。タスクは [tasks.md](./tasks.md) を目次に、`tasks/pbi-XX-*.md` に書く。

## 1. 方針

- 業務ルール (検索・並び順・平均評価・取扱ユニフォームの並び) は `server/domain/` に置き、Vitest で単体テストする (architecture.md §3)
- API は Hono で、architecture.md §2 の 4 本 (`/api/shops`・`/api/shops/:id`・`/api/prefectures`・`/api/teams`) だけを作る
- 画面の検証はキーワードの 50 文字だけ。URL の範囲外の値は API が「条件なし」と扱い、画面は選択肢に無い値を「すべて」と出す
- E2E は別担当が書く `e2e/features/fn1-shop-map.feature` の Scenario を使う。各 PBI でステップ定義を書き、対応する Scenario の `@wip` を外す
- データはサーバーのメモリ (`server/store.ts`)。E2E は `/api/__test__/*` で店舗とレビューを入れ直す
- 平均評価は FN_2 のレビューから求める。FN_1 はレビューの評価と公開状態だけを読み、レビューの投稿・通報は FN_2 に任せる

## 2. ファイル構成

architecture.md §1 の構成のうち、FN_1 が作る・触るもの。

| 置き場所 | 中身 | PBI |
| :-- | :-- | :-- |
| `shared/types.ts` | 都道府県・チーム・ユニフォーム・店舗の要約・店舗詳細・評価の型 | PBI-00 |
| `server/seed/` | 47 都道府県 (コード・名称・地方・代表地点の緯度経度)、チーム、ユニフォーム、サンプルの店舗 | PBI-00 |
| `server/store.ts` | 都道府県・チーム・ユニフォーム・店舗・レビュー (評価・公開状態) を持つ | PBI-00 |
| `server/app.ts`・`server/main.ts` | Hono の組み立てと起動 | PBI-00 |
| `server/routes/testing.ts` | `E2E=1` のときだけのデータの初期化・投入 | PBI-00 |
| `server/domain/rating.ts` | 平均評価 | PBI-00 |
| `server/domain/shops.ts` | 一覧の並び順 (PBI-11)、検索 (PBI-21)、URL の範囲外の値 (PBI-22)、取扱ユニフォームの並び (PBI-31) | PBI-11・21・22・31 |
| `server/routes/shops.ts` | `/api/shops` (PBI-11・21・22)、`/api/shops/:id` (PBI-31)、`/api/prefectures`・`/api/teams` (PBI-21) | PBI-11・21・22・31 |
| `src/App.tsx`・`src/api.ts`・`src/format.ts` | 経路・ヘッダー、API の呼び出し、評価と住所の表示の形 | PBI-00 |
| `src/features/shop-map/` | SCR-FN1-01 (地図・リスト・検索条件・URL) | PBI-00 (見出しだけ)・11・21・22 |
| `src/features/shop-detail/` | SCR-FN1-02 | PBI-31 |
| `tests/unit/` | `server/domain/` と `server/seed/`・`src/format.ts` の単体テスト | 各 PBI |
| `e2e/steps/fn1-shop-map/` | ステップ定義。共通 (PBI-00) と Feature ごとのファイルに分け、並行作業でぶつからないようにする | 各 PBI |

## 3. API

| メソッド・パス | 応答 | 異常時 | PBI |
| :-- | :-- | :-- | :-- |
| GET `/api/shops` | 200 `{ shops, total }`。全店舗を都道府県コード順・店舗名順に並べ、各店舗に平均評価と公開中のレビュー件数を付ける | 0 件は 200 で `shops` が空、`total` が 0 | PBI-11 |
| GET `/api/shops?q=&pref=&team=` | 200 `{ shops, total }`。3 条件の AND | `pref` が 1〜47 の外、`team` が存在しないときは、その条件なしで 200 | PBI-21・22 |
| GET `/api/shops/:id` | 200。店舗詳細 (取扱チーム名、取扱ユニフォームを並べたもの、平均評価・件数) | 存在しない ID は 404 | PBI-31 |
| GET `/api/prefectures` | 200。47 件、コード順 | — | PBI-21 |
| GET `/api/teams` | 200。全チーム (リーグ付き) | — | PBI-21 |

`/api/shops` はキーワードの文字数を検証しない (画面だけで検証する。architecture.md §3)。

## 4. 異常系とバリデーションの設計

| 条件 | 判定する場所 | 結果 | 要件 |
| :-- | :-- | :-- | :-- |
| 店舗の取得が失敗 (通信の失敗・5xx) | 画面 | 「店舗情報を取得できませんでした。時間をおいて再度お試しください」と「再読み込み」。ピンとリストを出さない | FR-W-01 |
| 店舗が 1 件も無い (検索条件なし、`total` が 0) | 画面 | 「登録されている店舗はありません」。ピンを出さない | FR-W-02 |
| 検索の結果が 0 件 (検索条件あり、`total` が 0) | 画面 | 「条件に合う店舗が見つかりません」。ピンを出さず、地図の範囲を変えない | FR-W-03 |
| キーワードが前後の空白を除いて 51 文字以上 | 画面 | 「キーワードは50文字以内で入力してください」。API を呼ばず、URL も変えない | FR-W-04 |
| `pref` が 1〜47 の整数でない | API (`server/domain/shops.ts`)、画面の選択肢 | 都道府県の条件なし。選択は「すべての都道府県」 | FR-W-05 |
| `team` が存在しないチーム ID | API (`server/domain/shops.ts`)、画面の選択肢 | チームの条件なし。選択は「すべてのチーム」 | FR-W-06 |
| 地図タイルの取得が失敗 | 画面 (Leaflet) | ピンとリストは出したまま | FR-W-07 |
| 店舗詳細が 404 | 画面 | 「店舗が見つかりません」と「マップに戻る」だけ | FR-W-08 |
| 店舗詳細の取得が失敗 (通信の失敗・5xx) | 画面 | 「店舗情報を取得できませんでした。時間をおいて再度お試しください」 | FR-W-09 |

「登録されている店舗はありません」と「条件に合う店舗が見つかりません」は、検索条件 (前後の空白を除いたキーワード・都道府県・チーム) が全て無いかで分ける。検索条件があり、かつ店舗が 1 件も登録されていないときにどちらを出すかは spec.md §9 の U-10 で、決まるまで RED に入れない。

## 5. 実装フェーズ (PBI)

| 順 | PBI | Feature | 依存 | 対応 E2E シナリオ |
| :-- | :-- | :-- | :-- | :-- |
| 1 | [PBI-00](./tasks/pbi-00-foundation.md) 基盤 | — | なし | — |
| 2 | [PBI-31](./tasks/pbi-31-shop-detail.md) 店舗の基本情報と取扱ユニフォームを見る | 3.1 | PBI-00 | 3.1.1.1〜3.1.3.3 |
| 3 | [PBI-11](./tasks/pbi-11-map-and-list.md) 全国の店舗を地図とリストで見る | 1.1 | PBI-00、PBI-31 | 1.1.1.1〜1.1.2.3 |
| 4 | [PBI-21](./tasks/pbi-21-search.md) 都道府県・チーム・キーワードで絞り込む | 2.1 | PBI-11 | 2.1.1.1〜2.1.2.3 |
| 5 | [PBI-22](./tasks/pbi-22-url-share.md) 検索条件を URL で共有する | 2.2 | PBI-21 | 2.2.1.1〜2.2.1.3 |

- PBI-31 を PBI-11 より先にする。Scenario 1.1.2.2 (「詳細を見る」で店舗詳細が出る) の確認に店舗詳細の画面が要るため。Scenario 3.1.3.3 (「マップに戻る」) は、PBI-00 で置く店舗マップの見出しで確かめられる
- PBI-21 は PBI-11 の地図・リストの上に検索条件を足す。PBI-22 は PBI-21 の検索条件を URL とつなぐ
- PBI-90 (横断の仕上げ) は置かない。幅 375px (FR-29) は画面ごとに PBI-11・PBI-31 で確かめられ、全 Feature がそろわないと検証できない要件が無いため

## 6. 検証

| 段階 | コマンド | 期待結果 |
| :-- | :-- | :-- |
| 単体テスト | `npm test` | 全て PASS |
| 型チェック | `npm run typecheck` | エラー 0 件 |
| E2E | `npm run e2e` | `@wip` を外した Scenario が全て PASS |
| 打鍵 | [test-manual.md](./test-manual.md) | 各 PBI に割り当てた TM の項目の期待結果どおり |

## 7. 未確定事項

PRD の Q-01 (キーワードの上限 50 文字) は仮の値で実装する。値が変わったら FR-14・FR-W-04 と PBI-21 のタスクを直す。spec.md §9 の U-01〜U-10 は PRD に定めが無いため、決まるまでタスクの RED に入れない。特に U-01 (Scenario 2.1.1.2 と一致規則の食い違い) は、PBI-21 の E2E を有効にする前に PRD で決める必要がある。

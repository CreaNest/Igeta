---
meta:
  depends_on:
    - docs/person/prd/FN_3_ネット販売一覧_MVP_PRD.md
    - docs/ai/architecture.md
  sync_hash:
    docs/person/prd/FN_3_ネット販売一覧_MVP_PRD.md: d957fa6ee4d993c6f6c269721d0b5e984f3a59705de30898102199861aec4d0f
    docs/ai/architecture.md: 0e5e10083494287e8c880cf15efcc6e8d0a1bff0c35959480601e5050cd18f8d
---

# PBI-00: 基盤

**PRD**: §7 エンティティ、§10 用語定義 (経過日数)、4) EPIC 補足資料
**対応 FR**: なし (FR-02・FR-10・FR-13 が使う前提)
**対応 E2E シナリオ**: なし (全 Scenario の Given が使う投入)
**依存**: FN_1 の基盤 (チーム・ユニフォーム・店舗の store、`server/clock.ts`、`/api/__test__` のルート)
**DoD**: 配下タスクが全て PASS ＋ 既存の E2E が壊れていない ＋ この PBI 単独で PR を出せる

複数の Feature が共有するものだけを置く。一覧の抽出・絞り込み・要確認の判定は各 Feature の PBI に置く。

## T001 通販リンクの型と store・seed

ファイル: `shared/types.ts`・`server/store.ts`・`server/seed/sample.ts`

- [x] RED (E2E で確かめる。store と seed の単体テストは無い)
  - 販売中 3 件・販売終了 1 件を入れる → 一覧は販売中の 3 件 (Scenario 1.1.1.1)。販売終了は store に残る
  - 通販リンクのユニフォーム → チーム名・シーズン・種別の見出しが出る (Scenario 1.1.1.2)
- [ ] RED (残り): 取扱店舗の無い通販リンクで「取扱店舗:」が出ないこと (E2E に無い。打鍵テスト No.5)、seed の取扱店舗・ユニフォームが全て store に実在することの単体テスト
- [x] GREEN
  1. `ListingRecord` (`server/store.ts`) に PRD §7 の項目 (通販リンク ID・ユニフォーム ID・販売サイト名・URL・価格・取扱店舗 ID (任意、`null`)・最終確認日・状態・登録日時) を持たせる。状態の値は `active` / `ended` (`shared/types.ts` の `ListingStatus`)。最終確認日は日本時間の日付 `YYYY-MM-DD`
  2. store は `listings` の Map に持ち、`listingView` でユニフォーム・リーグ・取扱店舗・要確認を引いた `ListingView` にする。追加は FN_4 も使う
  3. `server/seed/sample.ts` の `loadSample` で架空の通販リンクを入れる。販売終了、取扱店舗の有無、最終確認日 0〜59 日前を含む
  4. 排他は不要 (単一プロセスのメモリ)
- [x] REFACTOR
  - `npm test` が全て PASS、`npm run typecheck` がエラー 0

## T002 日本時間の日付

ファイル: `server/clock.ts`・`tests/unit/listings.test.ts`

- [x] RED
  - UTC 2026-10-31T15:00:00Z → 日本時間の今日は 2026-11-01
  - 最終確認日 2026-10-01、今日 2026-11-01 → 経過日数 31
- [ ] RED (残り): UTC 2026-10-31T14:59:59Z → 2026-10-31、経過日数 0・30、年またぎ (2026-12-01 → 2027-01-01 で 31) の単体テスト
- [x] GREEN
  1. `jstDate` は現在時刻を UTC+9 にずらした日付を返す。サーバーのタイムゾーンに依らない
  2. `daysBetween` は 2 つの日付の日数の差を取る。時刻は使わない
  3. `addDays` は日付に日数を足す (E2E の投入とサンプルデータで使う)
  4. 現在時刻は呼び出し側が `Clock.now()` から渡す
- [x] REFACTOR
  - `npm test` が全て PASS、`npm run typecheck` がエラー 0

## T003 金額と日付の表示書式 (画面)

ファイル: `src/format.ts`

- [x] RED (E2E で確かめる)
  - 価格 12980 → `¥12,980（税込）` (Scenario 1.1.1.2・1.2.2.1)
  - 最終確認日 → `最終確認日: YYYY/MM/DD` (Scenario 1.1.1.2)
- [ ] RED (残り): 価格 0・980・1000000、日付 `2026-01-05` → `2026/01/05` の単体テスト (`tests/unit/format.test.ts` は無い)
- [x] GREEN
  1. `formatPrice` は価格を `ja-JP` で 3 桁区切りにし、前に `¥`、後ろに全角の `（税込）` を付ける
  2. `formatDate` は `YYYY-MM-DD` をそのまま `YYYY/MM/DD` にする。ISO 日時なら日本時間の日付にしてから整える (FN_2 の投稿日と共有)
- [x] REFACTOR
  - `npm run typecheck` がエラー 0、`npm run build` が成功

## T004 E2E の通販リンクの投入

ファイル: `server/routes/testing.ts`・`e2e/steps/data.steps.ts`・`e2e/steps/fixtures.ts`

- [x] RED
  - `E2E=1` で `POST /api/__test__/listings` (ユニフォームの見出し・販売サイト名・URL・価格・取扱店舗名・`checkedDaysAgo`・`status`・`createdMinutesAgo`) → 201、以後の一覧に出る
  - 最終確認を「今日」「30日前」「31日前」で指定 → 時計の今日 (日本時間) から引いた日付で入る (Scenario 2.1.1.1〜2.1.1.3)
  - 登録を「3日前」「2日前」「1日前」で指定 → その順で入る (Scenario 1.2.3.1)
  - `E2E` が無い起動 → `/api/__test__/*` は生えず 404
- [x] GREEN
  1. `server/routes/testing.ts` に `POST /api/__test__/listings` を置く。ユニフォームと取扱店舗は名前で引く。`E2E=1` のときだけ `server/app.ts` が組み込む
  2. 日付は `jstDate`・`addDays` で時計の今日から計算する
  3. `e2e/steps/data.steps.ts` に Given「次の通販リンクが登録されている:」「販売中の通販リンクが{int}件登録されている」を書く
  4. 各 Scenario の前に `e2e/steps/fixtures.ts` の自動 fixture が `POST /api/__test__/reset` でデータと時計を空に戻す
- [x] REFACTOR
  - `npm test` が全て PASS、`npm run typecheck` がエラー 0、`npm run e2e` が全て PASS

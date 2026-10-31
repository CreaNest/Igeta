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

ファイル: `shared/types.ts`・`server/store.ts`・`server/seed/listings.ts`・`tests/unit/store-listings.test.ts`

- [ ] RED
  - 起動直後の store → seed の通販リンクを全件 (販売中・販売終了の両方) 返す
  - 販売終了の通販リンク → store に残る (削除しない)
  - 取扱店舗 ID が無い通販リンク → 取扱店舗は「無し」として読める
  - 通販リンクのユニフォーム ID → store のユニフォーム・チームを引ける (チーム名・リーグ・シーズン・種別)
  - seed の取扱店舗 ID・ユニフォーム ID → 全て store に実在する
- [ ] GREEN
  1. 通販リンクの型に PRD §7 の項目 (通販リンク ID・ユニフォーム ID・販売サイト名・URL・価格・取扱店舗 ID (任意)・最終確認日・状態・登録日時) を持たせる。状態の値は `on_sale` / `ended`。最終確認日は日付だけの `YYYY-MM-DD`
  2. store に通販リンクの配列を持たせ、全件の読み出し・ID での読み出し・追加を用意する。追加は FN_4 も使う
  3. seed に架空の通販リンクを入れる。販売中と販売終了、取扱店舗の有無、最終確認日が 31 日以上前のものを含める
  4. 排他は不要 (単一プロセスのメモリ)。参考: FN_1 の店舗の store と seed (`server/store.ts`・`server/seed/`)
- [ ] REFACTOR
  - `npm test` が全て PASS、`npm run typecheck` がエラー 0

## T002 日本時間の日付

ファイル: `server/domain/dates.ts`・`tests/unit/dates.test.ts`

- [ ] RED
  - 現在時刻 UTC 2026-10-31T14:59:59Z → 日本時間の今日は 2026-10-31
  - 現在時刻 UTC 2026-10-31T15:00:00Z → 日本時間の今日は 2026-11-01
  - 今日 2026-10-31、最終確認日 2026-10-31 → 経過日数 0
  - 今日 2026-10-31、最終確認日 2026-10-01 → 経過日数 30
  - 今日 2026-10-31、最終確認日 2026-09-30 → 経過日数 31
  - 月またぎ・年またぎ (今日 2027-01-01、最終確認日 2026-12-01) → 経過日数 31
  - 日付 2026-01-05 → 表示 `2026/01/05`
- [ ] GREEN
  1. 現在時刻を受け取り、UTC+9 にずらした日付を今日とする。サーバーのタイムゾーンに依らない
  2. 経過日数は、今日と最終確認日をどちらも日付として日数の差を取る。時刻は使わない
  3. 日付を `YYYY/MM/DD` (月日は 2 桁) に整える
  4. 現在時刻は呼び出し側が `server/clock.ts` から渡す。この関数は時計を直接読まない
- [ ] REFACTOR
  - `npm test` が全て PASS、`npm run typecheck` がエラー 0

## T003 金額と日付の表示書式 (画面)

ファイル: `src/format.ts`・`tests/unit/format.test.ts`

- [ ] RED
  - 価格 0 → `¥0（税込）`
  - 価格 980 → `¥980（税込）`
  - 価格 12980 → `¥12,980（税込）`
  - 価格 1000000 → `¥1,000,000（税込）`
  - 日付 `2026-10-31` → `2026/10/31`、`2026-01-05` → `2026/01/05`
- [ ] GREEN
  1. 価格を 3 桁区切りにし、前に `¥`、後ろに全角の `（税込）` を付ける
  2. `YYYY-MM-DD` を `YYYY/MM/DD` に置き換える。タイムゾーンの変換はしない (日付はサーバーが日本時間で決めて渡す)
  3. 参考: FN_1・FN_2 の表示書式が `src/format.ts` にあれば、同じ書き方に合わせる
- [ ] REFACTOR
  - `npm test` が全て PASS、`npm run typecheck` がエラー 0

## T004 E2E の通販リンクの投入

ファイル: `server/routes/testing.ts`・`e2e/steps/fn3-online-listings.steps.ts`

- [ ] RED
  - `E2E=1` で、通販リンクの投入 (ユニフォーム・販売サイト名・URL・価格・取扱店舗・最終確認日・状態・登録日時) → 200、以後の一覧の取得に出る
  - 最終確認日を「今日」「30 日前」「31 日前」で指定 → 時計の今日 (日本時間) から引いた日付で入る
  - 登録日時を「3 日前」「2 日前」「1 日前」で指定 → その順で入る
  - `E2E` が無い起動 → 投入のパスは 404
- [ ] GREEN
  1. FN_1 の `/api/__test__` に、通販リンクの全件削除と投入を足す。`E2E=1` のときだけ生やす
  2. 日付は T002 の日本時間の今日から計算する
  3. Given のステップ (「販売中の通販リンクが N 件登録されている」「販売終了の通販リンクが N 件登録されている」「最終確認日が N 日前の通販リンクがある」など) を、`e2e/features/fn3-online-listings.feature` の文言に合わせて書く
  4. 投入は冪等にする。各 Scenario の前に全件削除してから入れる
  5. 参考: FN_1 の `/api/__test__` の投入と、`e2e/steps/` の FN_1 のステップ
- [ ] REFACTOR
  - `npm test` が全て PASS、`npm run typecheck` がエラー 0、`npm run e2e` で既存の Scenario が PASS

---
meta:
  depends_on:
    - docs/person/prd/FN_4_運営管理_MVP_PRD.md
    - docs/ai/architecture.md
  sync_hash:
    docs/person/prd/FN_4_運営管理_MVP_PRD.md: 58ab5bf03941c60cf023a924d9e573283397781b143daf9f26127937671fa80c
    docs/ai/architecture.md: 0e5e10083494287e8c880cf15efcc6e8d0a1bff0c35959480601e5050cd18f8d
---

# PBI-31: Feature 3.1 通販リンクを登録する [P]

**PRD**: EPIC 3 > Feature 3.1
**対応 FR**: FR-15, FR-16, FR-17, FR-18, FR-19, FR-W-09, FR-W-10, FR-W-11, FR-W-12, FR-W-13
**対応 E2E シナリオ**: 3.1.1.1, 3.1.1.2, 3.1.1.3, 3.1.1.4, 3.1.2.1, 3.1.2.2, 3.1.2.3
**依存**: PBI-11 (PBI-12・21・41 と並列可)。FN_3 の通販リンクの store と要確認の判定 (`server/domain/listings.ts`)
**DoD**: 配下タスクが全て PASS ＋ 対応 E2E シナリオの `@wip` を解除 ＋ この PBI 単独で PR を出せる

価格の範囲は確認事項 Q-09、要確認の日数は Q-06 の仮の値。

## T014: 通販リンクの登録の検証

- **FR**: FR-W-09, FR-W-10, FR-W-11, FR-W-12, FR-W-13
- **ファイル**: `server/domain/listings.ts`、`tests/unit/listings-admin.test.ts`

- [ ] RED
  - 全項目が空 → 4 項目の文言が同時に返る (ユニフォーム・販売サイト名・URL・価格)
  - 無いユニフォームの ID → 「ユニフォームを選択してください」
  - 販売サイト名: 50 文字 → 通る、51 文字 → 「販売サイト名は50文字以内で入力してください」、前後に空白を付けた 50 文字 → 通る (空白を除いて保存)、空白だけ → 「販売サイト名を入力してください」
  - URL: `https://store-a.example.com/items/1` → 通る、`http://store-a.example.com/items/1` → 「URLは https:// で始まる形式で入力してください」、2048 文字 → 通る、2049 文字 → 同じ文言、`https://` だけ → 同じ文言
  - 価格: 0 → 「価格は1〜1,000,000の整数で入力してください」、1 → 通る、1000000 → 通る、1000001 → 文言、12980.5 → 文言、`abc` → 文言、空 → 文言
  - 登録済み (販売終了を含む) と同じ URL → 「このURLはすでに登録されています」(他の項目が正しいときだけ判定する)
- [ ] GREEN
  1. 全項目を順に検証し、エラーを項目名 (`uniformId`・`siteName`・`url`・`price`) ごとに集める。途中で止めない
  2. 販売サイト名は前後の空白を除いてから 1〜50 文字を見る
  3. URL は `https://` で始まり、URL として解釈でき、ホストがあり、2048 文字以内かを見る
  4. 価格は、整数として解釈でき、1 以上 1,000,000 以下かを見る。小数は不可
  5. エラーがあれば「入力エラー」(400 に当たる) を返す
  6. エラーが無ければ、状態に関わらず登録済みの URL と完全一致で比べ、同じなら `url` に重複の文言を付けて「重複」(409 に当たる) を返す
  7. 参考: FN_2 のレビューの検証 (`server/domain/reviews.ts`) のエラーの集め方
- [ ] REFACTOR: `npm test`・`npm run typecheck` が通る

## T015: 登録と、管理用の一覧・状態の表示名

- **FR**: FR-15, FR-16, FR-18
- **ファイル**: `server/domain/listings.ts`、`tests/unit/listings-admin.test.ts`

- [ ] RED
  - 正しい入力で登録 → 状態は販売中、最終確認日は今日 (日本時間)、販売サイト名は前後の空白を除いた値
  - 日本時間の日付の境目: UTC 14:59 (日本時間 23:59) と UTC 15:00 (日本時間 翌 0:00) で、最終確認日がそれぞれその日・翌日になる
  - 管理用の一覧: 販売終了を含む全件を、登録日時の降順に返す
  - 状態の表示名: 最終確認日から 30 日 → 「販売中」、31 日 → 「販売中（要確認）」、販売終了 → 「販売終了」(経過日数に関わらず)
- [ ] GREEN
  1. 登録: T014 を通った値に、状態「販売中」、最終確認日「今日 (日本時間、`server/clock.ts`)」、登録日時「現在時刻」を付けて store に足す
  2. 一覧: 全件を登録日時の降順に並べる
  3. 表示名: 販売終了なら「販売終了」。販売中なら FN_3 の要確認の判定 (経過日数 ≥ 31) を使い、当たれば「販売中（要確認）」、外れれば「販売中」
  4. 要確認の判定を自前で書かない。FN_3 の関数を使う
- [ ] REFACTOR: `npm test`・`npm run typecheck` が通る

## T016: 通販リンク管理の API と `GET /api/uniforms`

- **FR**: FR-15, FR-16, FR-19, FR-W-09〜FR-W-13
- **ファイル**: `server/routes/admin.ts`、`server/routes/listings.ts`、`shared/types.ts`、`tests/unit/admin-api.test.ts`

- [ ] RED
  - `GET /api/admin/listings` → 200 `{ listings }`。各行にユニフォームの表示名・販売サイト名・URL・価格・取扱店舗名 (無ければ空)・最終確認日・状態の表示名・状態
  - `POST /api/admin/listings` 正しい入力 → 201 で、登録した 1 行を返す。直後に `GET /api/listings` (FN_3) にその通販リンクが出る
  - 検証エラー → 400 `{ "errors": { … } }`、重複 → 409 `{ "errors": { "url": "このURLはすでに登録されています" } }`
  - 未ログイン → 401
  - `GET /api/uniforms` → 200。各ユニフォームに表示名「<チーム名> <シーズン> <種別>」(例: 東京ベイユナイテッド 2026 ホーム)
- [ ] GREEN
  1. 一覧は T015 を呼び、ユニフォーム・チーム・店舗の名前を付けて返す
  2. 登録は T014 → T015 の順に呼ぶ。入力エラーは 400、重複は 409、成功は 201
  3. `GET /api/uniforms` が無ければ公開の API として足す (architecture.md §2)。チームの名前を付ける
  4. 排他は不要 (重複の判定と保存の間に他の処理が入らない)
- [ ] REFACTOR: `npm test`・`npm run typecheck` が通る

## T017: SCR-FN4-04 の登録フォームと表

- **FR**: FR-15, FR-16, FR-17, FR-18, FR-W-09〜FR-W-13
- **ファイル**: `src/features/admin/ListingsAdminPage.tsx`、`src/App.tsx`、`src/api.ts`、`src/format.ts`

- [ ] RED (T018 の E2E で検証する)
  - 見出し「通販リンク管理」、フォーム「通販リンクを登録」(「ユニフォーム」「販売サイト名」「URL」「価格（税込）」「取扱店舗」「登録する」)、表、「管理メニューへ」がある
  - 「取扱店舗」の選択肢は「指定なし」と全店舗
  - 登録に成功 → 「通販リンクを登録しました」、フォームが空に戻り、表の先頭に新しい行
  - 価格は `¥12,980（税込）`、最終確認日は `2026/10/31` の形
  - 400・409 → 返った文言を項目の下に出し、入力は消さない
- [ ] GREEN
  1. `/admin/listings` に置く。開いたとき `GET /api/uniforms`・`GET /api/shops`・`GET /api/admin/listings` を呼ぶ
  2. 「登録する」で `POST /api/admin/listings` を呼ぶ。201 ならメッセージを出し、フォームを初期値に戻して一覧を取り直す
  3. 400・409 なら `errors` の各項目を、その項目の下に出す
  4. 金額と日付は `src/format.ts` の既存の関数で整える
  5. 操作の列はこの PBI では空にしておき、PBI-32 でボタンを足す
- [ ] REFACTOR: `npm run typecheck`・`npm test` が通る

## T018: Feature 3.1 の E2E のステップ

- **FR**: FR-15〜FR-19, FR-W-09, FR-W-11, FR-W-12, FR-W-13
- **ファイル**: `e2e/steps/fn4-admin.steps.ts`、`e2e/features/fn4-admin.feature` (`@wip` を外すだけ)

- [ ] RED
  - Scenario 3.1.1.1〜3.1.2.3 の 7 本が、`@wip` を外した状態で通る
  - 3.1.1.1 は登録の後にネット販売一覧を開き「¥12,980（税込）」のカードを確かめる
  - 3.1.1.4 は URL「https://store-a.example.com/items/dup」の通販リンクを先に入れておく
- [ ] GREEN
  1. 「通販リンク管理を開いている」「「<項目>」に「<値>」を入れる」「他を正しく入れて「登録する」を押す」のステップを書く。「他を正しく」は Scenario 3.1.1.1 の値を使い、URL は Scenario ごとに別にする
  2. 「表の先頭に「<販売サイト名>」の行 (状態「販売中」、最終確認日は今日)」のステップは、今日を E2E の時計 (日本時間) から求める
  3. ネット販売一覧の確かめには FN_3 の既存のステップを使う
  4. 7 本の `@wip` を外す
- [ ] REFACTOR: `npm run e2e` で 7 本が通り、FN_3 の Scenario も落ちない

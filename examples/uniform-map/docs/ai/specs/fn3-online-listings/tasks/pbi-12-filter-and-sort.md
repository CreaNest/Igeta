---
meta:
  depends_on:
    - docs/person/prd/FN_3_ネット販売一覧_MVP_PRD.md
    - docs/ai/architecture.md
  sync_hash:
    docs/person/prd/FN_3_ネット販売一覧_MVP_PRD.md: d957fa6ee4d993c6f6c269721d0b5e984f3a59705de30898102199861aec4d0f
    docs/ai/architecture.md: 0e5e10083494287e8c880cf15efcc6e8d0a1bff0c35959480601e5050cd18f8d
---

# PBI-12: Feature 1.2 条件で絞り込み、並び替える [P]

**PRD**: EPIC 1 > Feature 1.2
**対応 FR**: FR-05, FR-06, FR-07, FR-08, FR-09, FR-09a, FR-W-03, FR-W-04, FR-W-05
**対応 E2E シナリオ**: 1.2.1.1, 1.2.1.2, 1.2.1.3, 1.2.2.1, 1.2.2.2, 1.2.2.3, 1.2.3.1, 1.2.3.2, 1.2.3.3
**依存**: PBI-11
**DoD**: 配下タスクが全て PASS ＋ 対応 E2E シナリオの @wip を解除 (済み) ＋ この PBI 単独で PR を出せる

## T009 リーグ・チーム・種別・価格で絞り込む

ファイル: `server/domain/listings.ts`

- [x] RED (E2E で確かめる)
  - 「札幌ノーススターズ」2 件・「東京ベイユナイテッド」1 件、チーム = 札幌ノーススターズ → 2 件 (Scenario 1.2.1.1)
  - リーグ = 1部・種別 = アウェイ → 東京ベイユナイテッドのアウェイ 1 件 (Scenario 1.2.1.2)
  - GK が無く、種別 = GK → 0 件 (Scenario 1.2.1.3)
  - 価格 9800・12980・15400、下限 = 上限 = 12980 → 12980 の 1 件 (Scenario 1.2.2.1)
- [ ] RED (残り): `matchesListing` の単体テスト (片側だけの価格、全条件なし、販売終了はどの条件でも出ない)
- [x] GREEN
  1. `matchesListing` で、販売中のうち指定された条件だけを AND で当てる。指定の無い条件 (`null`) は当てない
  2. リーグはチームのリーグ、チームはユニフォームのチーム ID、種別はユニフォームの種別で比べる
  3. 価格は「下限 ≤ 価格 ≤ 上限」。片側だけの指定はその側だけ比べる
  4. 総数は絞り込んだ後の件数にする。その後に T011 の並び、T005 の 20 件の切り出しを当てる
- [x] REFACTOR
  - `npm test` が全て PASS、`npm run typecheck` がエラー 0

## T010 価格の条件の検証

ファイル: `server/domain/listings.ts`・`server/domain/text.ts`・`tests/unit/listings.test.ts`

- [x] RED
  - 下限 0・上限 1,000,000 → エラー無し
  - 上限 1,000,001 → 「価格は0〜1,000,000の整数で入力してください」
  - 下限 -1・1.5 → 同じ文言
  - 下限 = 上限 = 12980 → エラー無し
  - 下限 15000・上限 10000 → 「価格の下限は上限以下にしてください」
  - 下限・上限とも空 → エラー無し (条件なし)
- [x] GREEN
  1. `parseListingFilter` は空の側を検証しない
  2. 各側が `parseNonNegativeInt` で 0 以上の整数として読め、`PRICE_FILTER_MAX` (1,000,000) 以下かを見る (Q-09 で変わるため 1 か所の定数)
  3. 両側が通ったときだけ、下限 > 上限を見る。範囲外が先なので、両方に当たる入力は範囲外の文言だけを返す
  4. エラーは `{ price: <文言> }` で返す。文言は PRD のまま
- [x] REFACTOR
  - `npm test` が全て PASS、`npm run typecheck` がエラー 0

## T011 並び順

ファイル: `server/domain/listings.ts`・`tests/unit/listings.test.ts`

- [x] RED
  - 12980 (3 日前)・9800 (2 日前)・15400 (1 日前)、`new` → 15400・9800・12980
  - 同じデータ、`price_asc` → 9800・12980・15400
  - 同じデータ、`price_desc` → 15400・12980・9800
- [ ] RED (残り): 同じ価格が 2 件のとき登録日時の降順になることの単体テスト
- [x] GREEN
  1. `sortListings` の `new` は登録日時の降順
  2. `price_asc` は価格の昇順、`price_desc` は降順。価格が同じなら登録日時の降順
  3. 選択肢外の `sort` は `parseListingFilter` が `new` として扱う (未確定。PRD 未記載で、実装の扱い)
- [x] REFACTOR
  - `npm test` が全て PASS、`npm run typecheck` がエラー 0

## T012 GET /api/listings の条件

ファイル: `server/routes/listings.ts`

- [x] RED (E2E で確かめる。API を直接呼ぶテストは無い)
  - `team={チームID}&kind=away` → 条件に合う販売中だけ、`total` も合う件数
  - `min=12980&max=12980` → 12980 の 1 件
  - `sort=price_asc` → 価格の昇順
- [ ] RED (残り): `max=1000001`・`min=15000&max=10000` → 400 `{ "errors": { "price": ... } }` を API で確かめるテスト。画面が先に検証して API を呼ばないので、E2E では通らない
- [x] GREEN
  1. `league`・`team`・`kind`・`min`・`max`・`sort` を `parseListingFilter` で読む。空文字は指定無し。選択肢外の `league`・`kind` は条件なし
  2. エラーがあれば 400 で返す。ログには出さない (利用者の入力の誤り)
  3. 通れば T009 → T011 → T005 の切り出しの順に当て、200 `{ items, total }`
- [x] REFACTOR
  - `npm test` が全て PASS、`npm run typecheck` がエラー 0

## T013 絞り込みのフォームと「条件をクリア」

ファイル: `src/features/online-listings/OnlineListPage.tsx`・`src/Field.tsx`

- [x] RED (E2E で確かめる)
  - 「チーム」「リーグ」「種別」で選んで「絞り込む」→ 合うカードだけ (Scenario 1.2.1.1・1.2.1.2)
  - 「価格（上限）」1000001 で「絞り込む」→ 「価格は0〜1,000,000の整数で入力してください」(Scenario 1.2.2.3)
  - 「価格（下限）」15000・「価格（上限）」10000 で「絞り込む」→ 「価格の下限は上限以下にしてください」、件数は「3件のユニフォーム」のまま (Scenario 1.2.2.2)
  - 「並び順」で選んで「絞り込む」→ その順 (Scenario 1.2.3.2・1.2.3.3)
- [ ] RED (残り): 選択肢の並びと初期値、「条件をクリア」の振る舞いは E2E に無い (打鍵テスト No.10・26)
- [x] GREEN
  1. 選択肢を spec.md 3.1 のとおりに並べる。リーグと種別は `shared/types.ts` の `LEAGUES`・`UNIFORM_KINDS`、チームは `GET /api/teams` から取る
  2. 「絞り込む」で、`parseListingFilter` を画面でも呼んで検証する。エラーならメッセージに文言を出し、API を呼ばない
  3. 通れば条件を付けて `GET /api/listings` を取得位置 0 で呼び、件数とカードを置き換える。「並び順」もこのときに反映する
  4. 「条件をクリア」は、全条件を初期値に戻し、エラーの文言を消して、条件なしの一覧を出し直す (PRD §6-2)
  5. select は `src/Field.tsx` でラベルと結ぶ
- [x] REFACTOR
  - `npm run typecheck` がエラー 0、`npm run build` が成功

## T014 E2E: Feature 1.2 のステップ

ファイル: `e2e/steps/listings.steps.ts`・`e2e/steps/ui.steps.ts`

- [x] RED
  - Scenario 1.2.1.1〜1.2.3.3 の 9 本が、ステップ定義が無いと落ちる
- [x] GREEN
  1. 選ぶ・入れる・押すは `ui.steps.ts` の「{q}で{q}を選ぶ」「{q}に{q}と入れる」「{q}を押す」を使う
  2. `listings.steps.ts` に Then「全カードの見出しが{q}で始まる」「カードの見出しは次の順に並ぶ:」「カードの価格は次の順に並ぶ:」を書く
  3. 9 本の `@wip` を外した。Scenario 名と手順の文言は変えていない
- [x] REFACTOR
  - `npm run e2e` で 9 本と既存の Scenario が PASS

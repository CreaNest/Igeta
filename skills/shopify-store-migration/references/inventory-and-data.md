# 棚卸しと移すデータ (商品・会員・転送)

> **TL;DR**: 旧サイトの一覧を先に作り、商品・会員・転送を Shopify の CSV の決まりに合わせて移す。
> - 商品は handle が新しい URL になる。handle は CSV で明示して決め、転送の行き先と揃える
> - 会員のパスワードは移せない。今の顧客アカウントはパスワードを使わず、メールの確認コードでログインする
> - 転送は 404 になる URL からしか掛からない。上限と掛けられない URL を先に確かめる

上限・要件は 2026-11-07 に下の URL で確かめた。文書に写すときは開き直して日付を更新する。

## 1. 旧サイトの棚卸し

| 対象 | 公開ページで取れるか | 取れないときの入手先 |
|---|---|---|
| 商品 (名前・説明・価格・画像) | 公開中のものは取れる | 非公開・下書きの商品は先方の商品 CSV |
| 規格 (サイズ・色などの組み合わせ) | 選択肢は見える | 規格ごとの品番・在庫・価格の差は先方の CSV |
| 在庫数 | 取れない | 先方の在庫 CSV (切り替えの直前に取り直す) |
| カテゴリ | メニューと一覧ページから取れる | 非表示のカテゴリは先方に聞く |
| 固定ページ (店の紹介・よくある質問など) | 取れる | — |
| 法定表記 (特定商取引法に基づく表記・プライバシーポリシー・返品の決まり) | 取れる | 内容の正しさは先方が確かめる |
| 旧 URL | サイトマップ・クロールで取れる | アクセスの多い URL は先方のアクセス解析か検索の管理画面 |
| 会員 | 取れない | 先方の会員 CSV (メールの配信の同意の有無を含める) |
| 注文の履歴 | 取れない | 先方の注文 CSV。移すかどうかを先に決める (§3) |
| ポイント・クーポン | 取れない | 先方に残高の CSV と、移すかどうかを聞く |
| 送料表 | 一部だけ見える | 先方の送料表 (地域・重さ・サイズ・無料の条件) |

一覧は 1 行 1 件にし、旧 URL・移す先・移したかの列を持たせる。件数の突き合わせに使う。

## 2. 商品

出典: <https://help.shopify.com/en/manual/products/import-export/using-csv>、
<https://help.shopify.com/en/manual/products/variants/add-variants>

- 新規の取り込みで必須の列は `Title` だけ。規格を持つ商品は `URL handle` も要る
- 1 行目は列名。列はカンマ区切り。Excel で編集したら書き出しの区切り文字を確かめる
- 列名を足してよいのは `Collection` だけ (1 商品につき 1 つのコレクション、255 文字まで)。ほかの列を足すと形式が壊れる
- 規格を持つ商品は、2 行目以降に handle を書き、`Title`・`Description`・`Vendor`・`Tags` を空けて規格の値を書く
- 規格に関わる列 (SKU・重さなど) を更新するときは `Option1 name` と `Option1 value` の列を必ず含める。
  含めないと既定の規格が作られ、今の規格が消える
- `Option1 value`〜`Option3 value` を変えると規格の ID が作り直される (外部連携が規格の ID を持っていると切れる)
- `Inventory quantity` の列は拠点が 1 つの店だけに使う。拠点が複数なら在庫の CSV を別に使う
- 上限: オプションは 1 商品 3 つまで、規格は 1 商品 2,048 まで、画像は 1 商品 250 まで

**handle の決め方**

- handle は商品ページの URL に使われる。英字・数字・ダッシュだけで、空白は使えない
- 商品名からの自動の値に任せず、CSV に明示する。旧サイトの商品の識別子 (品番など) を英数字にしたものが、転送の表を作りやすい
- 既にある handle と同じ行は、取り込みで「上書き」を選ぶと上書きされ、選ばないと無視される

**画像**

- `Product image URL` に画像の URL を書くと、取り込みのときに Shopify が取得して保存し直す
- URL は公開されていて (https、パスワード無し) 取り込みの時点で読めること。旧サイトの画像の URL をそのまま使える
- 旧サイトを止める前に取り込みを終える。止めた後は画像を管理画面の「ファイル」に上げてから URL を書く

## 3. 会員と注文

出典: <https://help.shopify.com/en/manual/customers/import-export-customers>、
<https://help.shopify.com/en/manual/customers/customer-accounts>、
<https://help.shopify.com/en/manual/customers/customer-accounts/legacy-customer-accounts/account-invites>
(旧い顧客アカウントの招待のページ。今は旧い顧客アカウントからの移行の案内へ転送される)

- パスワードは Shopify の外で暗号化されているため、他の店から CSV で移せない
- 会員 CSV は `Email` の列が必須 (値は空でよい)。`Total Spent` と `Total Orders` は取り込まれない
- 注文の情報は会員 CSV では取り込めない。注文の履歴を移すなら別の手段 (アプリ・API) を見積もりに入れるか、移さないと決める
- `Accepts Email Marketing` は旧サイトでの同意の履歴どおりに `yes` / `no` を入れる。配信停止した人を `yes` にしない
- 今の顧客アカウントはパスワードを使わず、メールアドレスに届く 6 桁の確認コードでログインする。
  管理画面に顧客の情報がある人は、既にアカウントを持っている扱いになる
- 旧い顧客アカウント (パスワード式) は非推奨。招待のメールでパスワードを作ってもらう流れは旧い方式の話なので、新しい店では使わない

**案内の文面に入れること**: 旧サイトのパスワードは使えないこと / 同じメールアドレスでログインすると確認コードが届くこと /
会員 CSV を取り込まない場合は、初回のログインで顧客の情報が新しく作られること / ポイントと注文の履歴を移すかどうか。
(出典: customer-accounts のページの "If someone signs in with an email address that's not associated with an existing customer profile, then a new customer profile is created automatically.")

## 4. 301 転送

出典: <https://help.shopify.com/en/manual/online-store/menus-and-links/url-redirect>

- 転送は、表示すると 404 になる URL からしか掛からない。旧 URL と同じパスのページが Shopify にあると効かない
- 上限は 100,000 件 (Shopify Plus は 20,000,000 件)
- CSV で取り込める (管理画面の Content > Menus > URL redirects > Import。表示の言語で名前が変わる)。見本の CSV をそこから落とせる
- 次の prefix で始まる URL は転送できない: `/apps`・`/application`・`/cart`・`/carts`・`/orders`・`/services`・`/shop`
- Shopify の固定パス `/products`・`/collections`・`/collections/all` は転送できない
  (同じページの例は、消した商品の `/products/<handle>` から転送している。止まるのはパスそのもの)
- 予約されたパスも転送できない: `/collections/vendors`・`/collections/types`・`/collections/all`・`/apps/`・`/a/`・`/community/`・`/tools/`。
  コレクションのタグの絞り込みの URL も同じ
- 罠: 旧サイトの URL が `/shop/…` や `/cart` で始まると転送が掛からない。旧 URL の一覧で先に洗い出し、行き先を決め直す
- `.html` で終わる URL は、`.html` を外しただけの同じ URL へは転送できない。クエリ文字列を含む URL は期待どおりに動かないことがある
- 301 はブラウザと検索エンジンが覚える。消しても、覚えている間は転送が残る

**順番**: 全件を CSV にした上で、アクセスと検索の流入が多い URL (トップ・カテゴリ・売れ筋の商品) から確かめる。
404 になる旧 URL の件数を、公開の翌日と 1 週間後に数える。

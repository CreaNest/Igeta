# 決済・切り替え・公開前の確認

> **TL;DR**: 決済は審査があるので最初に申し込む。DNS はメールを先に、サイトを後に切り替える。公開前に表の全部を通す。
> - Shopify ペイメントは 2 段階認証・本人確認・国内の円の口座が要り、日本では特定商取引法に基づく表記の公開も要る
> - Shopify はメールを預からない。旧サーバーがメールも持っているなら、サイトより先にメールの行き先を移す
> - 売れない商品の判断と、法の届出の要否は当方がしない。確認事項にして先方に確かめてもらう

上限・要件は 2026-11-07 に下の URL で確かめた。文書に写すときは開き直して日付を更新する。

## 1. 決済 (Shopify ペイメント)

出典: <https://help.shopify.com/en/manual/payments/shopify-payments/onboarding>、
<https://help.shopify.com/ja/manual/payments/shopify-payments/supported-countries/japan/requirements>、
<https://help.shopify.com/ja/manual/payments/shopify-payments/supported-countries/japan/payment-methods>、
<https://help.shopify.com/ja/manual/payments/shopify-payments/onboarding/eligibility>、
<https://help.shopify.com/en/manual/payments/shopify-payments/onboarding/account-setup>

**申し込みに要るもの**

- アカウントの 2 段階認証 (Shopify ペイメントを使う条件)
- 事業の種類の選択: 法人番号があれば法人、無ければ個人
- 個人: 氏名 (漢字とカナ)・生年月日・メール・電話・国内の住所。政府発行の本人確認書類と一致させる
- 法人: 代表者 (取締役か決裁権のある役員) の上の情報と役職、登録名 (漢字・カナ・ローマ字)・法人番号・事業所の住所・電話
- 入金口座: 国内の銀行・日本円の口座。銀行名と支店名は漢字で入れる。口座の種類の可否はページの一覧で確かめる
- 情報が認証されないと、写真付きの身分証や事業の書類を求められる。登録名・法人番号・住所を書類と完全に一致させる
- 日本では「特定商取引法に基づく表記」を誰でも見られる所に公開する (設定 > ポリシー に日本向けの雛形がある)

**審査の目安**

- JCB は申請ごとに手動で審査され、有効になるまで最大 3 週間かかることがある
- クレジットカードとデビットカードは、Shopify ペイメントを有効にすると自動で有効になり、追加の設定は要らない (payment-methods のページ)
- 一部の現地の決済方法は有効にする前に追加の承認が要り、Shopify ペイメントを有効にすると審査が自動で始まる
  (account-setup のページの "Some local payment methods for Shopify Payments require additional approval before they can be activated.")
- 支払いの手段が使えるようになるまで売れない。公開日から逆算して、商品の移行より先に申し込む

**売れない商品**

- 規制当局の承認や法令の遵守が要る商品 (処方薬・医療機器・たばこなど)、検証されていない効能をうたう商品などは、
  Shopify ペイメントで禁止されている。一覧は全部ではなく、国で違う
- 日本の禁止と制限の一覧: <https://www.shopify.com/legal/terms-payments/jp> の「B. Getting a Payments Services Account」の
  「5. Prohibited and Restricted Businesses」の節 (制限の対象は、使う前に Shopify の追加の審査が要る)
- 医薬品・医療機器・健康食品などを扱う店は、次を確認事項に載せる。当方は判断しない
  - Shopify ペイメントで売れるか (Shopify に問い合わせる)
  - 医薬品をネットで売るための薬機法上の届出 (特定販売の届出など) や許可が要るか (先方が所管の窓口に確かめる)
  - Shopify ペイメントで売れないときに使う外部の決済サービス

## 2. DNS とメールの切り替え

出典: <https://help.shopify.com/en/manual/domains/add-a-domain/connecting-domains/connect-domain-manual>、
<https://help.shopify.com/en/manual/domains/email-forwarding-and-hosting>、
<https://help.shopify.com/en/manual/domains/email-forwarding-and-hosting/email-forwarding>、
<https://help.shopify.com/en/manual/intro-to-shopify/initial-setup/setup-your-email>

**Shopify 側の決まり**

- Shopify はメールを預からない (メールのホスティングは無い)。他社で取ったドメインでは、Shopify の管理画面でメールの転送も作れない
- 繋ぐときに変えるのは A (`23.227.38.65`)・AAAA (`2620:0127:f00f:5::`)・`www` の CNAME (`shops.myshopify.com.`)。
  ほかの A と AAAA は消す。MX はこの手順に含まれない。反映には最大 48 時間かかることがある
- Shopify の手順では TTL を変える必要は無いとしている (下の「前日に下げる」は切り戻しを速くするための当方の手順)
- 店の通知メールを自分のドメインから送るには、送信元のドメインを認証する (CNAME で SPF と DKIM、別に DMARC)。
  認証が無いと、Gmail と Yahoo 向けには送信元が `store+…@shopifyemail.com` に書き換わる

**順番** (旧サーバーがサイトとメールを両方持っている場合の当方の手順。メールが別の所にあるなら 2 を飛ばす)

1. 前日: DNS の今のレコードを全部控える (切り戻しに使う)。A・MX・`www` の TTL を短くする
2. メールを先に移す: 新しいメールの置き場を用意し、MX (と SPF の TXT) を変える。浸透を待ち、
   メールを使う人の全員の宛先で送受信を確かめる
3. サイトを移す: A・AAAA・`www` の CNAME を変え、Shopify の管理画面 (Settings > Domains > Connect existing domain) で既存のドメインを繋ぐ
4. 送信元のドメインを認証し、DMARC を足す
5. 翌日: サイトの表示・転送・メールの送受信をもう一度確かめ、TTL を戻す

切り戻しの条件 (例: 当日中に決済が通らない) と、戻すレコードの値を移行計画に先に書く。

## 3. 公開前の確認

出典: <https://help.shopify.com/en/manual/checkout-settings/test-orders>

- テスト注文はテスト用の決済か、Shopify ペイメントのテストモードで出す。課金されず、入金や報告に出ない
- テストモードの間はお客様が本当の注文を出せない。公開の前に必ず戻す
- 本当の決済で注文し、すぐ取り消して返金してもよい (決済の手数料がかかることがある)
- 決済のテストは有料のプランを選んだ後でないとできない

| 確かめること | 合格の条件 |
|---|---|
| テスト注文 | 使う支払いの手段ごとに注文が通り、管理画面に注文が届く |
| 返金 | 注文を取り消して返金でき、お客様に通知が届く |
| 送料 | 地域・重さ・無料の条件ごとに、旧サイトの送料表と同じ額になる |
| 送料の地域別 | 配送プロファイルのゾーン (国か地域のまとまり) ごとに料金を置き、1 つの地域が 2 つのゾーンに入っていない。商品で送料が違うならカスタムの配送プロファイル (99 個まで) に分ける。出典: <https://help.shopify.com/en/manual/fulfillment/setup/shipping-profiles>、<https://help.shopify.com/en/manual/fulfillment/setup/shipping-rates/setting-up-shipping-rates> |
| 税込の総額表示 | 設定 > 税金と関税 で「商品価格と配送料に売上税を含める」が有効で、表示価格がそのまま支払額になる。税抜きで取り込んだ価格は税込に直してある。出典: <https://help.shopify.com/ja/manual/taxes/japan> |
| 会員 | 新しいメールアドレスでログインと登録ができ、取り込んだ会員がログインできる |
| 転送 | 旧 URL の一覧の全件が 301 で新しいページに着き、404 が残らない |
| メール | 注文確認・発送の通知が届き、迷惑メールに入らない。自分のドメインの宛先に外から送って届く |
| 解析と検索 | GA4 のタグを Google & YouTube の販売チャネルで入れ、パスワード保護 (private mode) を外した後に計測が出る。Search Console で新しいドメインを確認し、`/sitemap.xml` を送る。出典: <https://help.shopify.com/en/manual/reports-and-analytics/google-analytics/google-analytics-setup>、<https://help.shopify.com/en/manual/promoting-marketing/seo/find-site-map> |
| 法定表記 | 特定商取引法に基づく表記・プライバシーポリシー・返品の決まりが、フッターとチェックアウトから開ける |

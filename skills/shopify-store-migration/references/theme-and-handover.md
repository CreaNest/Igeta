# テーマと納品

> **TL;DR**: テーマのコードを触るかどうかを先に決める。触らないならテーマエディタの設定だけで作り、変えた設定を手順書に残す。
> - `shopify theme init` の既定は Skeleton theme で、Dawn ではない。基にするテーマは名前で決めて書く
> - コードを触るなら、テーマ専用の repo を作り、テーマの形を repo の根に置く (GitHub 連携の条件)
> - 納品は、先方の担当者が自分のアカウントで商品を 1 件更新できたら終わり。プランで使えるアカウントの数を先に確かめる

上限・要件は 2026-11-07 に下の URL で確かめた。文書に写すときは開き直して日付を更新する。

## 1. テーマ

出典: <https://shopify.dev/docs/api/shopify-cli/theme/theme-init>、
<https://shopify.dev/docs/storefronts/themes/architecture>、
<https://shopify.dev/docs/storefronts/themes/tools/github>、
<https://shopify.dev/docs/storefronts/themes/best-practices/version-control>、
<https://shopify.dev/docs/storefronts/themes/tools/cli>、
<https://shopify.dev/docs/storefronts/themes/tools/theme-check/configuration>

**決めること**

| 決め | 選び方 |
|---|---|
| 基にするテーマ | テーマストアで名前と版を確かめて書く。`shopify theme init` は取得元を指定しないと Skeleton theme の写しを作る (`--clone-url` で替えられる) |
| コードを触るか | 触らない: テーマエディタの設定の範囲に留める。触る: 下の「コードを触るとき」に従う |
| 誰が直すか | 公開後に先方が直す範囲 (テーマエディタ・商品・固定ページ) と、当方に頼む範囲を手順書に書く |

**コードを触らないとき**

- 色・フォント・ロゴ・セクションの並び・メニューを、テーマエディタで変える
- 変えた設定 (どの画面のどのセクションの何を何にしたか) を手順書に残す。テーマを入れ替えたときに同じ設定を入れ直すため
- 公開中のテーマを直接変えず、写しを作って直し、確かめてから公開する

**コードを触るとき**

- テーマの形のフォルダは `assets`・`blocks`・`config`・`layout`・`locales`・`sections`・`snippets`・`templates`。
  アップロードに必須なのは `layout/theme.liquid` だけ
- GitHub 連携で繋げるのは、既定のテーマのフォルダ構成に合う branch だけ。合わないフォルダは無視される。
  繋ぐ branch に `src` と `dist` を置けない。そのため、アプリの monorepo の下ではなく、テーマ専用の repo の根にテーマを置く
- 繋いだテーマを管理画面で変えると、Shopify が自動で commit する。これは止められない
- テーマとの接続を外した branch を繋ぎ直すと、元のテーマには戻らず、新しいテーマとして追加される
- 公式の勧め: main (か master) を店に繋いで公開する。セールなどは別の branch のテーマを一時的に公開する
- `shopify theme dev` の開発テーマは非公開で、テーマ数の上限に数えない。7 日使わないと消える
- 検査は `shopify theme check` を回す (設定は `.theme-check.yml`、`shopify theme check --init` で作る)。テーマ専用 repo の根に重ねる枠 (検査の設定・PR で回す検査・PR の欄) と手順は
  [`templates/storefront/shopify-theme`](../../../templates/storefront/shopify-theme/README.md)

## 2. 納品

出典: <https://help.shopify.com/en/manual/your-account/users/users-plan-requirements>

**アカウントの数**

| プラン | 管理画面の利用者の上限 (店のオーナーを除く) |
|---|---|
| Starter・Basic | 0 人 |
| Grow | 5 人 |
| Advanced | 15 人 |
| Shopify Plus | 無制限 |

- 店のオーナーは 1 人で、上限に数えない。コラボレーター (Shopify パートナーや外部の作業者) も上限に数えない
- Basic で先方の担当者が 2 人以上管理画面に入るなら、プランを上げるか、オーナーのアカウントを誰が持つかを決める。
  見積もりの前に確認事項に載せる

**引き渡すもの**

- 開設と運用の手順書: ログイン・商品の追加と更新・在庫・注文の処理・返金・送料の変え方・テーマエディタで変えた設定・
  ドメインと DNS の今の値・メールの置き場・決済の入金口座の変え方
- 旧サイトとの突き合わせの表 (商品・会員・転送の件数) と、移さなかったもの (注文の履歴・ポイントなど) の一覧
- 当方のアカウントの扱い: 納品後にコラボレーターのアクセスを外すか、保守の期間だけ残すか

**合格の条件**

- [ ] 先方の担当者が、自分のアカウントでログインし、商品を 1 件更新して店頭で反映を確かめた
- [ ] 先方の担当者が、テスト注文を 1 件処理し、返金できた
- [ ] 手順書を先方が受け取り、読めない所が無いと返事をもらった

# storefront/shopify-theme — Shopify テーマ専用 repo の枠

> **TL;DR**: Shopify のテーマを GitHub で持つときに、テーマ専用 repo の根へ重ねる枠。テーマ本体 (`layout/`・`sections/` など) は持たない。
> - 本体は `shopify theme init` で基のテーマから取り、この枠を重ね、GitHub 連携で `main` を店に繋ぐ
> - テーマエディタで変えた設定は、Shopify が繋いだ branch へ直接 commit する (止められない)。PR の欄に書き、取り込んでから作業する
> - 移行の案件で毎回確かめることは作法スキル [`shopify-store-migration`](../../../skills/shopify-store-migration/SKILL.md) (テーマの節は [テーマと納品](../../../skills/shopify-store-migration/references/theme-and-handover.md) §1)

確かめた日: 2026-11-07。Shopify の仕様は変わるので、使う前に下の出典を開き直す。

## 構成

| パス | 中身 |
|---|---|
| `.theme-check.yml` | `shopify theme check` の設定。推奨の組 (`theme-check:recommended`) から始める |
| `.shopifyignore` | Shopify CLI の `push`・`pull`・`dev` に触らせない物 (`README.md`・`.github/`) |
| `.github/workflows/theme-check.yml` | PR ごとに公式の Action (`shopify/theme-check-action@v2`) で `theme check` を回す。店の認証は要らない |
| `.github/pull_request_template.md` | 変えたこと・テーマエディタで変えた設定・確かめたこと の欄 |

## なぜテーマ専用 repo の根か

GitHub 連携で繋げるのは、既定のテーマのフォルダ構成 (`assets`・`blocks`・`config`・`layout`・`locales`・`sections`・`snippets`・`templates`) に合う branch だけ。合わないフォルダは無視され、`src` と `dist` を持つ branch は繋げない。そのため、アプリの monorepo の下ではなく、テーマ専用 repo の根にテーマを置く。Shopify の基のテーマ (Skeleton theme・Dawn) も、根に `README.md` や `.theme-check.yml` を置いている。

## 使い方

1. 基のテーマを取る。取得元を指定しないと Skeleton theme の写しになる。別のテーマを基にするなら `--clone-url` に Git の URL を渡す:

   ```sh
   shopify theme init <テーマの名前>                          # Skeleton theme
   shopify theme init <テーマの名前> --clone-url <Git の URL>  # 別のテーマを基にする
   cd <テーマの名前>
   ```

2. この枠を重ねる。`.github/` はそのまま写す。基のテーマが `.theme-check.yml`・`.shopifyignore` を既に持つときは上書きせず、見比べて足りない行だけ足す (基のテーマが外している check を戻さないため)。この README は写さない (基のテーマの README を残す):

   ```sh
   cp -R <Igeta>/templates/storefront/shopify-theme/.github .
   cp -n <Igeta>/templates/storefront/shopify-theme/.theme-check.yml <Igeta>/templates/storefront/shopify-theme/.shopifyignore .
   ```

3. 手元で検査する: `shopify theme check` が exit 0 で終わること (店へのログインは要らない)。
4. テーマ専用 repo を GitHub に作って `main` を push し、Shopify の GitHub アプリにその repo への権限を渡す。
5. 管理画面の **Online Store > Themes > Add theme > Connect from GitHub** (公式の文書の英語の表記) で、repo と `main` を選ぶ。公式の勧めは `main` を繋いで公開し、セールなどは別の branch のテーマを一時的に公開する形。
6. 繋がったことを確かめる: テーマエディタで設定を 1 つ変えて保存し、`main` に `shopify` の bot の commit が入ること。`main` に branch の保護規則を掛けるなら、掛けたあとにもう一度この確認をする (保護規則と Shopify の commit の関係は公式の文書に書かれていない)。

## テーマエディタの変更が commit で戻ってくる

- 管理画面 (テーマエディタ・コードエディタ・テーマのアプリ) で保存すると、Shopify が繋いだ branch へ commit する。止められない。commit の本文に店の名前と最後に編集した人が入る
- テーマエディタの設定は、テーマのコードの一部である設定のファイル (`config/settings_data.json` など) に入る。管理画面で保存すると、`templates/*.json`・`sections/*.json`・`config/settings_data.json`・`locales/*.json` のコメントと末尾のカンマは残らない
- 作業の前に `main` を取り込む。管理画面での保存と push が重なると、Shopify の commit が古いとみなされて GitHub に拒まれることがある。食い違ったら、テーマのカードの **Actions > Reset to last commit** で branch に合わせる
- 繋いだ branch を外すと、繋ぎ直しても元のテーマには戻らず、新しいテーマとして追加される

## 出典

- GitHub 連携 (繋げる構成・Shopify の commit・食い違い): <https://shopify.dev/docs/storefronts/themes/tools/github>
- branch の使い方・`src` と `dist`: <https://shopify.dev/docs/storefronts/themes/best-practices/version-control>
- `.shopifyignore` と既定のフォルダ構成: <https://shopify.dev/docs/storefronts/themes/tools/cli>
- `theme init` の既定と `--clone-url`: <https://shopify.dev/docs/api/shopify-cli/theme/theme-init>
- `.theme-check.yml` の書式と fail level: <https://shopify.dev/docs/storefronts/themes/tools/theme-check/configuration>
- 公式の Action: <https://github.com/Shopify/theme-check-action>
- 管理画面で保存したときにコメントが残らない JSON: <https://shopify.dev/docs/storefronts/themes/architecture>

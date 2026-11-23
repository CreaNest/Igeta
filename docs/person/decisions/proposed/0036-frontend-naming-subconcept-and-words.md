---
id: adr-0036-frontend-naming-subconcept-and-words
title: ADR-0036 frontend のファイル名の概念は副概念のフォルダ名でもよく、役割の語を 11 足す。Next の決まりのファイルは名前の例外 — ADR-0033 決定 1 を改める
type: adr
kind: adr
arc42: 9
status: proposed
canonical: true
owners: [eng]
created: 2026-11-23
proposed: 2026-11-23
awaiting: CEO
depends_on: [adr-0033-frontend-file-naming]
relates_to: [adr-0034-frontend-next-variant]
---

# ADR-0036: frontend のファイル名の概念は副概念のフォルダ名でもよく、役割の語を 11 足す。Next の決まりのファイルは名前の例外 — ADR-0033 決定 1 を改める

> **TL;DR**: ADR-0033 の「feature の中では概念 = feature 名」を、「ファイル名は、そのファイルの祖先の feature のフォルダか副概念のフォルダの名前で始まる。app の中で同じ基底名を 2 つ置かない」に改める。大きい feature でも名前が長くなりすぎず、名前で副概念、path で feature が読める。この 1 点は CEO の 2026-11-10 の指摘 (フォルダにしても名前を短くしない) を緩めるので、CEO の判断にかける (下の節)
> - 役割の語: 足す 11 (`client`・`loader`・`action`・`guard`・`env`・`section`・`card`・`tab`・`picker`・`reducer`・`nav`)。元の案件が足した 18 語のうち、8 語を採り、10 語を採らない (同じ意味の語が一覧に既にあるか、意味を言わないか、業務の値の表を指す)。残る 3 語 (`loader`・`env`・`nav`) は Igeta が足す
> - Next の決まりのファイル (`page`・`layout`・`loading`・`error`・metadata のファイルなど) と feature の `server.ts` は、`index.ts` と同じく名前の形の例外。app の中の決まりでないファイルは `<segment>-<役割>`

```mermaid
flowchart LR
  P["features/order-lines/presentation/components/history/history-table.tsx"] -->|"先頭の語"| C["history<br/>副概念 (祖先のフォルダ名)"]
  P -->|"末尾の語"| R["table<br/>役割 (一覧の語)"]
  P -->|"path"| F["order-lines<br/>feature"]
  U{"app の中に<br/>同じ基底名がある?"} -->|"ある"| N["feature 名か、より長い副概念を付ける"]
```

図の読み方: ファイル名の先頭は、祖先のフォルダ (feature か副概念) の名前のどれか。末尾は役割の語。feature は path で読む。基底名 (拡張子と `.spec` を除いた名前) が app の中で重なったら、名前を長くして重ならないようにする。

## 関連

- **上流 (depends_on)**: ADR-0033 (`<概念>-<役割>` の形・役割の語の一覧・フォルダにしても短くしない)
- **改める物**: ADR-0033 決定 1 の「feature の中では概念 = feature 名」と「例外は feature 直下の `index.ts` と `main.tsx` だけ」。検査仕様 07 の N1 と 08 の 1 節の語の表は、この PR で行を足した
- **並ぶ物**: ADR-0034 (next の変種が `client`・`loader`・`action`・`guard`・`env`・`nav` と決まりのファイルを使う)
- **下流**: ai 側の検査仕様 (索引が出す) / `library/eslint-config` の F11 と `check-layout.js`

## Status

2026-11-23 提案。CEO の依頼 (受託案件の Next の frontend の形を Igeta に用意する) に伴い、元の案件の設計が「Igeta に足すべき」とした名前の 2 点 (大きい feature の概念の語・足した役割の語) を、開発部門が取捨した。どの語を足すか、副概念の範囲を祖先のフォルダ名に絞ることは、この ADR で新しく決めた。CEO の判断待ち。決めてほしいことが 1 つある (下の節)。ADR-0033 が見送られたら、この ADR も見送る。

## Decision

| 決めた | (1) feature の中のファイル名の概念は、そのファイルの祖先のフォルダのうち、feature のフォルダか副概念のフォルダ (層のフォルダの下に作った概念のフォルダ) の名前のどれか。ファイル名 (`use-` を除く) はその名前 + `-` で始まる。層のフォルダ (`presentation`・`screen`・`components`・`application`・`domain`・`infrastructure`・`store`・`test-support`) の名前は概念にならない。(2) app の中で同じ基底名 (拡張子と `.spec` を除いた名前) を 2 つ置かない。重なったら feature 名か、より長い副概念を付ける。(3) (1) と (2) は `igeta-check-layout` に足す (ADR-0033 の名前と export の照合と同じ所)。足すまでは人が見る。shared は今のまま (概念 = 部品の主語)。(4) 役割の語を 08 の 1 節に 11 足す: `client` (client の根。next)・`loader` (server の読み込み。next)・`action` (Server Action。next)・`guard` (認可の門。next の shared)・`env` (必須の環境変数の読み取り。next の shared)・`section` (画面の 1 節。部品をまとめる見た目)・`card` (1 件を札の形で描く)・`tab` (タブ 1 枚の中身)・`picker` (一覧から選ぶ部品)・`reducer` (状態の移り変わりの純関数。domain)・`nav` (route 専用の移動の殻。app)。(5) 足さない語: `chip` (= `badge`)・`panel` (= `section`)・`viewer` (= `section`。1 つの状態の表示は `view`)・`editor` (= `form`)・`summary` (要約の値は `model` か `rules` の純関数)・`context` (依存を配る物は `provider`)・`rows` (= `table`)・`parts` (意味を言わない袋の語)。元の案件の業務の値の表を指す 2 語も足さない (`model` に当たる)。(6) Next の決まりのファイル (`page`・`layout`・`loading`・`error`・`global-error`・`not-found`・`template`・`default`・`route` と、metadata のファイル `icon`・`apple-icon`・`opengraph-image`・`twitter-image`・`sitemap`・`robots`・`manifest`・`favicon`)、feature 直下の `server.ts`、`proxy.ts`・`instrumentation.ts` (project の根か、`src` を使う構成では `src/` の直下)、根の `next.config.ts`・`vitest.config.ts` は、`index.ts` と同じく名前の形の例外。決まりのファイルの名前は `src/app/` の外では使わない (`proxy`・`instrumentation` を除く)。`src/app/` のフォルダ名は kebab-case のほか、Next の形 (`(group)`・`[param]`・`[...param]`・`@slot`) を許す。(7) app の中の決まりでないファイル (route 専用の殻) は、使う layout と同じフォルダに `<segment>-<役割>` で置く (概念 = そのフォルダの名前。route group の括弧は外す) |
|---|---|
| なぜ | 元の案件の最も大きい feature では、全部のファイルに feature 名を付けると名前が長くなりすぎ、元の案件の設計は「概念のフォルダの名前か、より狭い名詞でもよい」とした。ただ「より狭い名詞」まで許すと、名前が正しいかを機械で見られない。祖先のフォルダ名に絞れば、名前だけで副概念が読め、path で feature が読め、機械で照合できる。基底名を重ねない決まりは、ADR-0033 が役割だけの名前を捨てた理由 (エディタのタブと検索で区別できない) を、副概念の名前でも守るため。役割の語の取捨は 1 語 1 概念で、足す 11 語は一覧のどの語とも意味が重ならない。`guard`・`env` は、next の shared のファイル (門・環境変数) を一覧の語で名付けるために要る。足すと presentation の語は 10 (`screen`・`toolbar`・`form`・`table`・`row` と 5 つ) で、ADR-0033 の見直しの線 (1 つの層の語が 10 を超えたとき) にちょうど届く。Next の決まりのファイルは Next が名前で探すので、名前を変えられない |
| 捨てた | より狭い名詞も許す (元の案件の形。上の理由) / 元の案件で足した語を全部足す (`chip` と `badge`、`panel` と `section` のように同じ意味の語が並ぶ) / 決まりのファイルにも概念を付ける (Next が探せなくなる) / route 専用の殻を shared か feature に置く (その route の layout だけが使い、他から読まれない)。「概念 = feature 名のまま」は捨てずに、下の節で CEO にかける |
| 効く所 | 検査仕様 07 の N1 と 08 の 1 節 (この PR で直した)、`library/eslint-config` の F11 (next の設定で決まりのファイルとフォルダ名の例外)、`check-layout.js` (祖先のフォルダ名の照合と基底名の重複)。admin と web: 今の 1 単位は副概念を持たないので、雛形のファイル名は変わらない |
| 見直し | presentation の語が 11 になるとき (語を減らすか層を割る) / 基底名を重ねない決まりが、別の feature の同じ役の物の名前を不自然に長くした例が 2 件出たとき / Next の決まりのファイルが増えたとき (例外の一覧に足す) |

## 決めてほしいこと

- 副概念のフォルダに入れたときに、ファイル名から feature 名を落としてよいか (CEO 判断)。CEO の 2026-11-10 の指摘を受けた ADR-0033 決定 4 は「フォルダにした時にファイル名は短くしない」とし、例は `application/detail/use-<x>-detail-screen.ts`。決定 1 の形は `application/detail/use-detail-screen.ts` を通すので、この指摘を緩める
  - A. 緩める (決定 1・2 の形。この ADR の推奨): 得: 大きい feature で名前が短くなる。名前で副概念、path で feature が読める。祖先のフォルダ名との照合と基底名の重複は機械で見られる。代価: ファイル名だけでは feature が読めない。エディタのタブと検索では、別の feature に同じ副概念があると基底名の重複の決まりで名前を長くすることになり、その分は 0033 の形に戻る
  - B. 緩めない (ADR-0033 の決定 1・4 のまま): 得: ファイル名だけで feature まで読め、タブと検索で必ず見分けられる。CEO の指摘と食い違わない。照合は「feature 名で始まる」の 1 通りで済み、基底名の重複も起きにくい。代価: 大きい feature で名前が長くなる (元の案件はこれを嫌った)。B を選ぶ場合、この ADR は決定 4〜7 (役割の語と Next の決まりのファイルの例外) だけを残し、決定 1〜3 を外す

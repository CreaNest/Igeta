---
version: alpha
name: Neutral Web
description: 公開サイトの見た目の土台。灰色と黒の中立な例の値を持つ。
colors:
  primary: "#111111"
  primary-hover: "#333333"
  on-primary: "#FFFFFF"
  surface: "#FFFFFF"
  surface-hover: "#EBEBEB"
  on-surface: "#1A1A1A"
  background: "#F5F5F5"
  secondary: "#595959"
  outline: "#767676"
typography:
  headline-lg:
    fontFamily: Noto Sans JP, system-ui, sans-serif
    fontSize: 32px
    fontWeight: 700
    lineHeight: 1.3
  headline-md:
    fontFamily: Noto Sans JP, system-ui, sans-serif
    fontSize: 24px
    fontWeight: 700
    lineHeight: 1.4
  headline-sm:
    fontFamily: Noto Sans JP, system-ui, sans-serif
    fontSize: 20px
    fontWeight: 700
    lineHeight: 1.4
  body-md:
    fontFamily: Noto Sans JP, system-ui, sans-serif
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.7
  body-input:
    fontFamily: Noto Sans JP, system-ui, sans-serif
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
  body-sm:
    fontFamily: Noto Sans JP, system-ui, sans-serif
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.6
  label-md:
    fontFamily: Noto Sans JP, system-ui, sans-serif
    fontSize: 16px
    fontWeight: 600
    lineHeight: 1.5
rounded:
  none: 0px
  sm: 4px
  md: 8px
  lg: 12px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  xxl: 48px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-md}"
    rounded: "{rounded.md}"
    padding: "{spacing.sm}"
    height: 44px
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
    textColor: "{colors.on-primary}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.label-md}"
    rounded: "{rounded.md}"
    padding: "{spacing.sm}"
    height: 44px
  button-secondary-hover:
    backgroundColor: "{colors.surface-hover}"
    textColor: "{colors.primary}"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-input}"
    rounded: "{rounded.sm}"
    padding: "{spacing.sm}"
    height: 44px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.lg}"
    padding: "{spacing.lg}"
  page:
    backgroundColor: "{colors.background}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-md}"
  divider:
    backgroundColor: "{colors.outline}"
    height: 1px
  caption:
    backgroundColor: "{colors.background}"
    textColor: "{colors.secondary}"
    typography: "{typography.body-sm}"
---

# DESIGN — 公開サイトの見た目の決まり

> **TL;DR**: 公開サイト (web) の色・文字・余白・角丸・部品の値と、守る決まりを 1 枚に置く。書式は Google Labs の DESIGN.md。上の frontmatter が値の正本で、本文はその使い方を書く。値は灰色と黒の中立な例で、製品のテーマに差し替えて使う。
> - 押せる要素は 44px 以上で、hover と focus で反応を返す
> - 文字と背景のコントラストは 4.5:1 以上 (大きい文字と部品の境界は 3:1)
> - 色・px を直書きせず、トークンを使う

## Overview

来訪者と顧客が読む公開サイトの見た目を決める。読みやすさと押しやすさを先に取り、飾りは足さない。値は中立な灰色と黒で、製品のテーマに差し替える前提の土台である。

この文書は最初に 1 回コピーし、そのあとは製品ごとに育てる。

## Colors

灰色と黒だけで組む。製品の色に替えるときも、下の組ごとのコントラストを保つ。

| トークン | 値 | 用途 | 組の相手とコントラスト |
|---|---|---|---|
| `primary` | #111111 | 主ボタンの地・リンク・focus の輪 | `on-primary` と 18.88:1、`surface` と 18.88:1 |
| `primary-hover` | #333333 | 主ボタンの hover | `on-primary` と 12.63:1 |
| `on-primary` | #FFFFFF | 主ボタンの文字 | 上の 2 つ |
| `surface` | #FFFFFF | カード・入力欄・副ボタンの地 | `on-surface` と 17.40:1 |
| `surface-hover` | #EBEBEB | 副ボタンの hover | `primary` と 15.84:1 |
| `on-surface` | #1A1A1A | 本文 | `background` と 15.96:1 |
| `background` | #F5F5F5 | ページの地 | `secondary` と 6.42:1 |
| `secondary` | #595959 | 補足・キャプション | `surface` と 7.00:1 |
| `outline` | #767676 | 入力欄と副ボタンの境界・区切り線 | `surface` と 4.54:1、`background` と 4.17:1 (境界は 3:1 で足りる) |

- 本文は真っ黒 (#000000) にせず、`on-surface` を使う
- 成功・警告・エラーの色は製品が足す。足すときも 4.5:1 を計算で確かめる
- 値を替えたら、この表のコントラストを計算し直す

## Typography

本文は 16px にする。見出しは 3 段で、太さは 400・600・700 の 3 つだけ使う。

- **文字の最小サイズ**: 14px。これより小さい文字は使わない
- `headline-lg` (32px) はページの見出しに 1 つだけ置く
- `headline-md` (24px) は節、`headline-sm` (20px) は小節に使う
- `body-md` (16px) は本文、`body-sm` (14px) は補足だけに使う
- `body-input` (16px・行の高さ 1.5) は入力欄の文字に使う
- `label-md` (16px・600) はボタンとラベルに使う
- 行の高さは本文 1.7、見出し 1.3〜1.4 にする

## Layout

余白は 4 の倍数の段 (`xs` 4・`sm` 8・`md` 16・`lg` 24・`xl` 32・`xxl` 48) だけを使う。部品の `padding` も段から取る。

- 部品の中は `sm`〜`md`、部品と部品の間は `md`〜`lg`、節と節の間は `xl`〜`xxl` にする
- 本文の 1 行は 40 字前後に収め、読み物の幅は 720px を上限にする
- 関係の近い物を近くに置き、遠い物を離す。段は 1 つ飛ばしで差を付ける

## Elevation

影は 3 段まで。段のない地 (0) を含めて 4 状態で表す。

| 段 | 値 | 用途 |
|---|---|---|
| 0 | なし | ページの地・入力欄 |
| 1 | `0 1px 2px rgba(0, 0, 0, 0.12)` | カード |
| 2 | `0 2px 8px rgba(0, 0, 0, 0.16)` | 押せるカードの hover・浮くメニュー |
| 3 | `0 8px 24px rgba(0, 0, 0, 0.20)` | ダイアログ |

- 押せる要素は hover で 1 段強くする
- 1 画面に置く段は 3 段まで。境界は影より先に `outline` の線で示す

## Shapes

角丸は `sm` 4・`md` 8・`lg` 12 の 3 段を使う。親を子より 1 段大きくする。

- カード (`lg`) の中のボタンは `md`、ボタンの中の印は `sm` にする
- 12px を超える角丸と、丸薬形 (pill) は使わない
- 同じ画面で角のある物と丸い物を混ぜない

## Components

部品の値は frontmatter の `components` が正本。押せる部品は `height: 44px` を持つ。44px は最小値で、文字が複数行になるときは高さを伸ばしてよい。

押せる部品の `padding` は上下の余白で、左右は `md` (16px) にする。カードの `padding` は四方の余白。高さは `box-sizing: border-box` で数え、1 行の文字が 44px に収まる組にしてある。

| 部品 | 1 行の高さ (文字 × 行の高さ) | 上下の padding | 境界 (上下) | 合計 |
|---|---|---|---|---|
| `button-primary` | 16px × 1.5 = 24px | `sm` 8px × 2 | なし | 40px |
| `button-secondary` | 16px × 1.5 = 24px | `sm` 8px × 2 | 1px × 2 | 42px |
| `input` | 16px × 1.5 = 24px | `sm` 8px × 2 | 1px × 2 | 42px |

文字・行の高さ・padding を替えたら、この合計が 44px 以下に収まるかを計算し直す。

- **ボタン** — `button-primary` は 1 画面の主な操作に 1 つだけ。他は `button-secondary`。hover は `-hover` の値に替える
- **入力欄** — `input`。ラベルを入力欄の上に置き、`label` 要素と結び付ける。誤りは文字と印で示し、境界の色だけで示さない
- **カード** — `card`。押せるカードは全体を 1 つのリンクにし、hover で影を 1 段強くする
- **ページ** — `page`。地は `background`、本文は `on-surface`
- **補足** — `caption`。日付や件数などの付け足しだけに使う
- **区切り線** — `divider`。`outline` の 1px の線で、節や行を分ける

境界の色は `outline` を使う。副ボタンと入力欄は `outline` の 1px の線で囲む。

focus は `primary` の 2px の輪を 2px 離して描く (`outline: 2px solid; outline-offset: 2px`)。

## Do's and Don'ts

- Do: 押せる要素は `cursor: pointer` にし、hover と focus で見た目を変えて反応を返す
- Do: 押せる領域は縦横 44px 以上にする。見た目が小さい印も、押せる範囲を 44px に広げる
- Do: 文字と背景のコントラストは 4.5:1 以上にする。大きい文字 (24px 以上、太字は約 19px 以上) と部品の境界は 3:1 以上にする
- Do: 状態は色に加えて文字か印で示す
- Do: 余白と部品の `padding` は spacing の段 (4 の倍数) だけを使う
- Do: 影は 1 画面 3 段までにし、押せる要素は hover で 1 段強くする
- Do: 角丸は親を子より 1 段大きくし、12px を上限にする
- Do: `prefers-reduced-motion: reduce` のときは動き (移動・拡大・自動の切り替え) を止める
- Do: 色・px は CSS 変数などのトークンから引く
- Don't: `#111111` や `16px` を部品の CSS に直書きしない
- Don't: hover で反応しないボタンやリンクを置かない
- Don't: 薄い灰色の文字を白い地に置かない (`secondary` より薄くしない)
- Don't: 色の違いだけで誤りや選択中を示さない

## Responsive

スマホ幅を先に作り、広い幅へ足していく。

- **崩さない最小の画面幅**: 360px。これより狭い幅は保証しない

| 幅 | 段組み | ページの左右の余白 |
|---|---|---|
| 360〜599px | 1 列 | `md` (16px) |
| 600〜1023px | 2 列まで | `lg` (24px) |
| 1024px 以上 | 3 列まで | `xl` (32px) |

- 360px 幅で横に流れない。表は横に流せる枠に入れる
- 狭い幅でも本文は 16px、押せる領域は 44px を保つ
- hover が無い端末でも、focus と押した時の見た目で反応を返す

## Iteration Guide

- AI には「この DESIGN.md に従って」と渡し、1 回に 1 部品ずつ作らせる
- 実装したら次の 5 項目を確かめる
  1. hover で反応するか
  2. 薄くて読みにくい色が無いか
  3. スマホ幅 (360px) で崩れないか
  4. 押す所が小さすぎないか (44px 以上)
  5. 文字が小さすぎないか (本文 16px、最小 14px)
- 色・書体などブランドの値は製品のテーマを優先する。押せる大きさ・コントラスト・色だけに頼らないなど構造の決まりは WCAG を優先する

## 出典

- Google Labs DESIGN.md の仕様: <https://github.com/google-labs-code/design.md>
- WCAG 2.x (W3C): <https://www.w3.org/TR/WCAG22/>
- デザインの決まりを AI に渡す実践: <https://qiita.com/tomada/items/decece613046a61b11a3>

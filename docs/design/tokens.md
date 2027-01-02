# デザイントークン

lzt の色・書体・寸法に付ける名前と、その既定値を定める。`--lzt-*` の名前は公開した契約で、版管理の対象にする。

## 今の実装範囲

- 部品は、色と書体の `--lzt-*` を読む。指定が無ければ、この文書の既定値になる
- すべてのトークンを、CSS 変数(`@logta/lzt/tokens.css`)と TypeScript(`@logta/lzt/tokens`)で提供する。部品だけを使うなら、どちらも読み込まなくてよい
- 色は、OS の設定に合わせて light / dark が切り替わる。固定もできる([light / dark](#light--dark))
- Button と入力部品の高さ・余白・文字サイズは、この寸法に揃えている

## 値を変えるとき

値の正は `packages/lit-components/tokens/tokens.json`(DTCG 形式)。次の生成物は手で編集しない。

| 生成物 | 内容 |
| --- | --- |
| `src/styles/tokens.css` | アプリが読み込む `--lzt-*` と、テーマの切り替え |
| `src/styles/internal-tokens.css` | 部品の中だけで使う `--_*`。部品の CSS が参照する名前だけを出力する |
| `src/tokens.ts` | 名前と値(色は light / dark)と、名前の型 |
| `src/styles/tailwind.css` | Tailwind v4 のテーマ |
| `src/panda-preset.ts` | Panda CSS の preset |

1. `tokens.json` を変える。部品の CSS で新しい `--_*` を使い始めたときも、次の手順が要る
2. `pnpm --filter @logta/lzt tokens` で生成する
3. この文書の表を合わせる(`tokens.json` との一致をテストで確かめている)

生成し忘れは CI の `tokens:check` で失敗する。`tokens.json` の色は16進の文字列で書き、dark の値とホバーの混ぜ方は `$extensions.lzt` に置く。

## 値を画面で確かめる

Storybook の Design/Tokens に、色・余白・文字・角丸などの一覧がある。文字色と背景色のペアは、light と dark の両方の比を確かめられる。一覧は `src/tokens.ts` とこの文書の表から作っている。

## アプリの画面で使う

```css
@import '@logta/lzt/tokens.css';

.panel {
  padding: var(--lzt-space-lg);
  border-radius: var(--lzt-radius-panel);
  background: var(--lzt-color-surface);
}
```

`tokens.css` の宣言は詳細度が 0 なので、アプリの `:root` の指定が、読み込む順番によらず優先される。`--lzt-font-body` は既定値が無いので宣言しない。

`tokens.css` を読み込むと、色を指定したのと同じ扱いになる。通常の色は変わらないが、[ホバー時の色](#ホバー時の色)は既定値ではなく混ぜて作った色になり、わずかに変わる。

## Tailwind v4 で使う

```css
@import 'tailwindcss';
@import '@logta/lzt/tailwind.css';
```

`tokens.css` も一緒に読み込むので、別に書かなくてよい。アプリの色や Tailwind の標準の名前とぶつからないように、どのクラスにも `lzt-` が付く。

| クラスの例 | トークン |
| --- | --- |
| `bg-lzt-accent`、`text-lzt-accent`、`border-lzt-accent` | `--lzt-color-accent` |
| `p-lzt-lg`、`gap-lzt-lg` | `--lzt-space-lg` |
| `min-h-lzt-control-md` | `--lzt-control-md` |
| `max-w-lzt-narrow` | `--lzt-container-narrow` |
| `rounded-lzt-panel` | `--lzt-radius-panel` |
| `text-lzt-sm`、`text-lzt-xl`(行の高さも付く) | `--lzt-text-sm`、`--lzt-leading-normal` / `tight` |
| `leading-lzt-normal`、`leading-lzt-tight` | `--lzt-leading-normal`、`--lzt-leading-tight` |
| `font-lzt-medium`、`font-lzt-bold` | `--lzt-weight-medium`、`--lzt-weight-bold` |
| `font-lzt-mono` | `--lzt-font-mono` |
| `outline-lzt-focus-width`、`outline-offset-lzt-focus-offset` | `--lzt-focus-width`、`--lzt-focus-offset` |
| `shadow-lzt-panel` | `--lzt-shadow-panel` |
| `duration-lzt-fast`、`ease-lzt-standard` | `--lzt-duration-fast`、`--lzt-easing-standard` |

クラスは `--lzt-*` を直接読むので、テーマの切り替えと、アプリの色の指定に、どの要素でも追従する。

**`tailwind-merge`(shadcn の `cn` など)を使うアプリは、文字サイズの名前を教える。** 教えないと、`text-lzt-sm` を文字の色とみなし、`text-lzt-accent` と一緒に書いたときに消してしまう。

```ts
import { extendTailwindMerge } from 'tailwind-merge'

const sizes = ['xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl', '4xl', '5xl'].map(size => `lzt-${size}`)
export const twMerge = extendTailwindMerge({ extend: { theme: { text: sizes } } })
```

## Panda CSS で使う

```ts
// panda.config.ts
import { defineConfig } from '@pandacss/dev'
import lzt from '@logta/lzt/panda-preset'

export default defineConfig({
  presets: ['@pandacss/preset-base', '@pandacss/preset-panda', lzt]
})
```

`presets` を書くと標準の preset が外れることがあるので、使うものを並べて書く。Panda 2 では、標準の2つもインストールする。Panda 1.12 と 2.8 で動くことを確かめた。preset は CSS 変数を参照するだけなので、アプリで `import '@logta/lzt/tokens.css'` も読み込む。

```ts
css({
  bg: 'lzt.surface',
  color: 'lzt.fg',
  p: 'lzt.lg',
  rounded: 'lzt.panel',
  textStyle: 'lzt.sm',
  minH: 'lzt.control-md',
  maxW: 'lzt.container-narrow'
})
```

文字サイズと行の高さ・太さをまとめて当てるときは `textStyle: 'lzt.xs'`〜`'lzt.5xl'`(`xs`〜`lg` は `normal`、`xl`〜`5xl` は `tight` と `bold`)を使う。個別に指定するときは `fontSize: 'lzt.sm'`・`lineHeight: 'lzt.normal'`・`fontWeight: 'lzt.medium'` を使う。フォーカス枠は `outlineWidth: 'lzt.focus-width'`・`outlineOffset: 'lzt.focus-offset'`、動きは `transitionDuration: 'lzt.fast'`・`transitionTimingFunction: 'lzt.standard'` で参照できる。

テーマの切り替えには、一部だけのテーマも含めて追従する。アプリが色を変えるときは、`:root` か、`data-lzt-theme` の付いた要素で指定する。Panda は値をその要素で写すので、ほかの要素で指定しても、`lzt.*` には反映されない(部品には反映される)。

## light / dark

何も指定しなければ、部品は OS の設定に従う。`data-lzt-theme` で固定できる。

```html
<!-- ページ全体を light に固定する -->
<html data-lzt-theme="light">

<!-- 一部だけを dark にする。入れ子にもできる -->
<section data-lzt-theme="dark">…</section>
```

| 指定 | 部品 | `tokens.css` の色 | ネイティブの部品・スクロールバー |
| --- | --- | --- | --- |
| 無し | OS に従う | OS に従う | `tokens.css` を読み込めば OS に従う |
| `light` / `dark` | 固定 | 固定 | 固定 |

- **light の画面しか無いアプリは、`<html data-lzt-theme="light">` を付ける。** 付けないと、OS が dark のとき、明るい画面に暗い部品が出る。dark だけのアプリも同じように `dark` を付ける
- 部品は、アプリが書いた `color-scheme` やクラス(`.dark` など)を見ない。独自の切り替えがあるアプリは、`data-lzt-theme` も一緒に変える
- OS に従う状態に戻すときは、属性を外す
- `data-lzt-theme` は文字と背景の色を塗らない。一部を dark にするときは、その要素に `background: var(--lzt-color-bg); color: var(--lzt-color-fg)` を指定する
- アプリ自身の Shadow DOM の中に付けた `data-lzt-theme` は効かない。その外側の要素に付ける
- `light-dark()` を使えない古いブラウザ(Chrome 122、Firefox 119、Safari 17.4 以前)では、いつも light になる

## 階層

| 階層 | 例 | アプリから |
| --- | --- | --- |
| 意味を表すトークン | `--lzt-color-accent`、`--lzt-radius-ui` | 色と書体は上書きできる。ほかは参照だけ |
| 部品の内部の名前 | `--_color-accent`、`--_radius-ui` | 使わない。予告なく変わる |

色の値そのもの(青の600番など)に付ける名前は、公開しない。

## 上書きの仕方

`:root` か、任意の祖先要素で指定する。

```css
:root {
  --lzt-color-accent: #7c3aed;
  --lzt-font-body: 'Noto Sans JP', sans-serif;
}
```

上の書き方では、light でも dark でも同じ色になる。テーマごとに変えるときは、3か所に書く。

```css
/* light。OS に従うページの、light のときも含む */
:root,
[data-lzt-theme='light'] {
  --lzt-color-accent: #7c3aed;
}

/* dark に固定したとき */
[data-lzt-theme='dark'] {
  --lzt-color-accent: #a78bfa;
}

/* OS に従うページで、OS が dark のとき */
@media (prefers-color-scheme: dark) {
  :root:not([data-lzt-theme]) {
    --lzt-color-accent: #a78bfa;
  }
}
```

- 変えない色は書かなくてよい。それぞれのテーマの既定値になる
- 値に `light-dark()` を書かない。Vite の既定のビルドは古いブラウザ向けに書き換えるので、一部だけのテーマが効かなくなる

色を変えたアプリは、[文字色と背景色のペア](#文字色と背景色のペア)のコントラストを、light と dark の両方で自分で確かめる。

### ホバー時の色

アプリはホバーの色を直接は指定できない。指定した色から、次のように作る。

| 指定した色 | ホバー時の色 |
| --- | --- |
| `accent`、`danger`、`success` | `fg` を20%混ぜる |
| `surface-strong`(`solid` + `neutral` のボタン) | `fg` を10%混ぜる |
| `surface-strong`(`outline` と `ghost` のボタン、Select の項目) | `bg` と半分ずつ混ぜる |

色を指定しないときも、dark のホバーの色は同じ混ぜ方で作る。

ホバーの背景が `fg` に近づくので、その上の文字の色(`on-accent` など)が `fg` に近いと、ホバーでコントラストが下がる。通常の状態で 4.5 を満たしていても、下回ることがある。たとえば light で `accent` を `#ec4899`、`on-accent` を `#111827` にすると、通常は 5.0、ホバーは 3.6 になる。色を変えたアプリは、ホバー時の比も確かめ、足りなければ元の色を選び直す。

## 色(上書きできる)

| トークン | 用途 | light | dark | 今の部品での使い道 |
| --- | --- | --- | --- | --- |
| `--lzt-color-bg` | 画面と入力欄の背景 | `#ffffff` | `#111827` | Select・入力欄・`outline` のボタンの背景 |
| `--lzt-color-surface` | カードなど、一段上の面 | `#f9fafb` | `#1f2937` | Card の背景 |
| `--lzt-color-surface-strong` | 塗った面、ホバーした面 | `#e5e7eb` | `#374151` | `solid` + `neutral` のボタン、選択中(`aria-pressed`)の `outline` / `ghost` のボタン、`outline` / `ghost` のボタンと Select の項目のホバー(`bg` との中間の色) |
| `--lzt-color-fg` | 本文の文字 | `#111827` | `#f9fafb` | `neutral` のボタン、入力部品、Select の文字 |
| `--lzt-color-fg-subtle` | 中くらいの強調の文字 | `#4b5563` | `#d1d5db` | まだ無い |
| `--lzt-color-fg-muted` | 補足の文字 | `#6b7280` | `#9ca3af` | 入力部品の補足と `placeholder` |
| `--lzt-color-border` | 区切りの線 | `#d1d5db` | `#374151` | Select の枠 |
| `--lzt-color-border-strong` | 3:1 が必要な枠線 | `#6b7280` | `#6b7280` | `outline` + `neutral` と、選択中のボタンと入力欄の枠 |
| `--lzt-color-accent` | 主な操作、選択中の文字 | `#2563eb` | `#60a5fa` | `accent` のボタン、選択中の項目 |
| `--lzt-color-accent-soft` | 選択中の背景 | `#eff6ff` | `#172554` | 選択中の項目 |
| `--lzt-color-on-accent` | `accent` の上の文字 | `#ffffff` | `#111827` | `solid` + `accent` のボタン |
| `--lzt-color-danger` | 削除などの操作、エラー | `#dc2626` | `#f87171` | `danger` のボタン、入力部品の「必須」とエラー |
| `--lzt-color-on-danger` | `danger` の上の文字 | `#ffffff` | `#111827` | `solid` + `danger` のボタン |
| `--lzt-color-success` | 成功 | `#15803d` | `#4ade80` | `success` のボタン |
| `--lzt-color-on-success` | `success` の上の文字 | `#ffffff` | `#111827` | `solid` + `success` のボタン |
| `--lzt-color-warning` | 注意 | `#b45309` | `#fbbf24` | `warning` の Badge |
| `--lzt-color-on-warning` | `warning` の上の文字 | `#ffffff` | `#111827` | まだ無い |
| `--lzt-color-focus` | フォーカスの表示 | `#2563eb` | `#60a5fa` | 部品のフォーカス |

`border` は飾りの線で、コントラストの下限を満たさない。部品の輪郭を見分けるのに枠線が必要な場合は `border-strong` を使う。Select の枠は、設計し直すとき([#66](https://github.com/Logta/lzt/issues/66))に見直す。

## 書体(上書きできる)

| トークン | 用途 | 既定 |
| --- | --- | --- |
| `--lzt-font-body` | 部品の文字 | 指定しない(周囲の書体を引き継ぐ) |
| `--lzt-font-mono` | 等幅の文字 | `ui-monospace, SFMono-Regular, Menlo, monospace`(使う部品はまだ無い) |

## 寸法・形・動き(参照だけ)

light と dark で同じ値を使う。アプリが値を変えても、部品の形は変わらない。

### 余白

| トークン | 値 | 用途 |
| --- | --- | --- |
| `--lzt-space-xxs` | 0.25rem (4px) | アイコンと文字の間の微調整 |
| `--lzt-space-xs` | 0.375rem (6px) | 関係の強いもの同士の隙間 |
| `--lzt-space-sm` | 0.5rem (8px) | 部品の中の隙間 |
| `--lzt-space-md` | 0.75rem (12px) | 部品の内側の余白 |
| `--lzt-space-lg` | 1rem (16px) | 項目の間、部品の左右の余白 |
| `--lzt-space-xl` | 1.25rem (20px) | まとまりの中の余白 |
| `--lzt-space-2xl` | 1.5rem (24px) | まとまりの間 |
| `--lzt-space-3xl` | 2rem (32px) | 大きなまとまりの間 |
| `--lzt-space-4xl` | 2.5rem (40px) | 画面の区切り |
| `--lzt-space-5xl` | 3rem (48px) | 画面の大きな区切り |
| `--lzt-space-6xl` | 4rem (64px) | 最も大きな区切り |

### 角丸・高さ

| トークン | 値 | 用途 |
| --- | --- | --- |
| `--lzt-radius-ui` | 0.375rem (6px) | ボタン、入力欄、Select の一覧 |
| `--lzt-radius-panel` | 0.5rem (8px) | カード、モーダル、ペイン |
| `--lzt-radius-full` | 9999px | 丸い形 |
| `--lzt-control-xs` | 1.5rem (24px) | 詰めて並べる Button の高さの最小値 |
| `--lzt-control-sm` | 2rem (32px) | 小さい部品の高さの最小値 |
| `--lzt-control-md` | 2.5rem (40px) | 標準の部品の高さの最小値 |
| `--lzt-control-lg` | 3rem (48px) | 大きい部品の高さの最小値 |

### コンテンツ幅

| トークン | 値 | 用途 |
| --- | --- | --- |
| `--lzt-container-narrow` | 32rem (512px) | フォーム、標準のダイアログ |
| `--lzt-container-prose` | 48rem (768px) | 本文、広いダイアログ |
| `--lzt-container-wide` | 64rem (1024px) | 画面全体のコンテナ |

### 文字サイズ

| トークン | 値 | 用途 |
| --- | --- | --- |
| `--lzt-text-xs` | 0.75rem (12px) | 注記、バッジ |
| `--lzt-text-sm` | 0.875rem (14px) | 補足の文字、小さい部品 |
| `--lzt-text-md` | 1rem (16px) | 本文、標準の部品 |
| `--lzt-text-lg` | 1.125rem (18px) | 強調する本文、大きい部品 |
| `--lzt-text-xl` | 1.25rem (20px) | 小見出し |
| `--lzt-text-2xl` | 1.5rem (24px) | 見出し |
| `--lzt-text-3xl` | 1.875rem (30px) | 画面の見出し |
| `--lzt-text-4xl` | 2.25rem (36px) | 目立たせる数値や見出し |
| `--lzt-text-5xl` | 3rem (48px) | 最も大きい数値や見出し |

### 行の高さ・文字の太さ

| トークン | 値 | 用途 |
| --- | --- | --- |
| `--lzt-leading-tight` | 1.25 | 見出し |
| `--lzt-leading-normal` | 1.5 | 本文、部品 |
| `--lzt-weight-normal` | 400 | 本文 |
| `--lzt-weight-medium` | 500 | ラベル、ボタン、表の見出し |
| `--lzt-weight-bold` | 700 | 見出し、強調 |

### フォーカス枠

| トークン | 値 | 用途 |
| --- | --- | --- |
| `--lzt-focus-width` | 2px | フォーカス枠の太さ |
| `--lzt-focus-offset` | 2px | フォーカス枠と要素の隙間 |

### 影・動き

| トークン | 値 | 用途 |
| --- | --- | --- |
| `--lzt-shadow-panel` | `0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -4px rgba(0, 0, 0, 0.1)` | 重なって浮く面(Select の一覧など) |
| `--lzt-duration-fast` | 150ms | 色や枠の切り替え |
| `--lzt-easing-standard` | `cubic-bezier(0.4, 0, 0.2, 1)` | 動きの加減速 |

## 文字色と背景色のペア

この組み合わせで使う。比は WCAG 2.2 のコントラスト比で、既定の値は下限を満たす(テストで確認している)。名前は `--lzt-color-` を省いて書く。

| 前景 | 背景 | 下限 | light | dark |
| --- | --- | --- | --- | --- |
| `fg` | `bg` | 4.5 | 17.74 | 16.98 |
| `fg` | `surface` | 4.5 | 16.98 | 14.05 |
| `fg` | `surface-strong` | 4.5 | 14.33 | 9.86 |
| `fg` | `accent-soft` | 4.5 | 16.30 | 14.06 |
| `fg-subtle` | `bg` | 4.5 | 7.56 | 12.04 |
| `fg-subtle` | `surface` | 4.5 | 7.23 | 9.96 |
| `fg-subtle` | `surface-strong` | 4.5 | 6.10 | 7.00 |
| `fg-muted` | `bg` | 4.5 | 4.83 | 6.99 |
| `fg-muted` | `surface` | 4.5 | 4.63 | 5.78 |
| `accent` | `bg` | 4.5 | 5.17 | 6.98 |
| `accent` | `surface` | 4.5 | 4.95 | 5.77 |
| `accent` | `accent-soft` | 4.5 | 4.75 | 5.78 |
| `on-accent` | `accent` | 4.5 | 5.17 | 6.98 |
| `danger` | `bg` | 4.5 | 4.83 | 6.41 |
| `danger` | `surface` | 4.5 | 4.62 | 5.31 |
| `on-danger` | `danger` | 4.5 | 4.83 | 6.41 |
| `success` | `bg` | 4.5 | 5.02 | 10.18 |
| `success` | `surface` | 4.5 | 4.80 | 8.42 |
| `on-success` | `success` | 4.5 | 5.02 | 10.18 |
| `warning` | `bg` | 4.5 | 5.02 | 10.63 |
| `warning` | `surface` | 4.5 | 4.81 | 8.79 |
| `on-warning` | `warning` | 4.5 | 5.02 | 10.63 |
| `focus` | `bg` | 3 | 5.17 | 6.98 |
| `focus` | `surface` | 3 | 4.95 | 5.77 |
| `focus` | `surface-strong` | 3 | 4.17 | 4.05 |
| `focus` | `accent-soft` | 3 | 4.75 | 5.78 |
| `border-strong` | `bg` | 3 | 4.83 | 3.67 |
| `border-strong` | `surface` | 3 | 4.63 | 3.04 |

Badge の背景は、`tone` の色を `bg` に12%混ぜて作り、文字はいつも `fg` にする。`tone` の色の文字では、light で 4.5 に届かない。

`fg-muted` は `surface-strong` の上では使わない(light で 3.9)。フォーカスの表示は、部品の外側に出して、部品の後ろの背景に接するようにする。内側に出す場合は、背景との比が 3:1 以上になるようにする(Select の項目は、ホバーの背景を `surface-strong` と `bg` の中間の色にしている)。

## shadcn の命名との対応

| shadcn | lzt |
| --- | --- |
| `background` / `foreground` | `color-bg` / `color-fg` |
| `card` | `color-surface` |
| `primary` / `primary-foreground` | `color-accent` / `color-on-accent` |
| `muted-foreground` | `color-fg-muted` |
| `accent`(ホバー時の面) | `color-surface-strong` |
| `destructive` | `color-danger` |
| `border` / `input` | `color-border` / `color-border-strong` |
| `ring` | `color-focus` |

shadcn の `accent` と lzt の `accent` は意味が違う。shadcn の `accent` はホバー時の面で、lzt の `accent` は主な操作の色。

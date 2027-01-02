# 移行ガイド

アプリの部品を lzt に置き換えるときの手順。React 19・Solid 1.9・Solid 2 の3つのアプリで試した結果をもとにしている。

## 置き換えるかを決める

色と書体のほかは、部品の側が決める([原則](design/principles.md))。次のものは置き換えない。

| 置き換えないもの | 理由 |
| --- | --- |
| ボタンに見えるリンク | Button はリンクにならない。画面の移動は `<a>` やルーターのリンクのままにする |
| 部品の形そのものが、アプリの特徴になっているもの | 高さ・余白・角丸は変えられない。つまみの中に値を出すスライダーなど |
| タブ、チップ、つながった切り替えボタン | 当てはまる部品が無い。Button を並べて代わりにしない |
| 見出し、段組みなどの配置 | [提供しない](adr/0003-delivery.md)。アプリの CSS や既存部品のままにし、[トークンで揃える](#レイアウトと文字組み) |

見た目は少し変わる。Button は高さが 24 / 32 / 40 / 48px(`xs` / `sm` / `md` / `lg`)になり、指定なしは `sm` で、文字は14px になる。揃えたくない画面には使わない。

## 順番

1. **色と書体を合わせる。** `:root` で `--lzt-color-*` と `--lzt-font-body` に、アプリの変数を割り当てる。shadcn の変数名との対応は[トークンの表](design/tokens.md#shadcn-の命名との対応)にある。light か dark の片方しか無いアプリでは、`<html>` に `data-lzt-theme` を付ける
2. **Badge と Card を置き換える。** 操作が無いので、色の割り当てを確かめやすい
3. **Button を置き換える。** 使う場所が多いので、アプリの共通の部品の中身だけを替え、呼び出す側はなるべく変えない
4. **入力部品、Select、Dialog を置き換える。** 値の受け渡しとテストが変わるので、1つずつ進める
5. 使わなくなった部品と依存を消す

1つの PR では、1〜4のどれか1つまでにする。ただし最初の PR だけは、色の割り当てを確かめるために、いちばん使う画面の Badge・Card・Button までまとめてよい([アプリごとの進め方](#アプリごとの進め方))。置き換える前後の画面を、同じ大きさで並べて見比べる。

## 部品の対応

### Button

| shadcn の `variant` | lzt |
| --- | --- |
| `default` | `variant="solid" tone="accent"` |
| `secondary` | `variant="solid"` |
| `outline` | 指定なし |
| `ghost` | `variant="ghost"` |
| `destructive` | `variant="solid" tone="danger"` |
| `link` | `<a>` にする |

`size` は `xs` / `sm` / `md` / `lg`(指定なしは `sm`)。`size="icon"` の代わりに、アイコンだけを `slot="prefix"` に入れて `aria-label` を付ける。

- アイコンは [`<lzt-icon>`](#icon) に替える
- 文言の横のアイコンには `slot="prefix"` を付ける。付けないと、文言との間が空かない
- `outline` の地は `--lzt-color-bg` の色になる。パネルなど、画面と違う色の上に置くときは、その要素で `--lzt-color-bg` をパネルの色にする

### Badge と Card

| 独自の部品や shadcn | lzt |
| --- | --- |
| Badge の `default` / `secondary` / `destructive` | `tone="accent"` / 指定なし / `tone="danger"` |
| `CardTitle` | `<h3 slot="header">`。段階は画面に合わせる |
| `CardContent` | Card の中にそのまま書く |
| `CardFooter` | `slot="footer"` |

- 分類ごとに色が違う Badge は、Badge に付けたクラスで `--lzt-color-fg`(文字)、`--lzt-color-surface-strong`(地)、`--lzt-color-border`(枠)を上書きする
- 高さを揃えた Card の中で、下端に寄せたいものは `slot="footer"` に入れる。区切りの線が要らないときは、中身を1つの要素で包んで `height: 100%` を付ける

### Icon

`lucide-react`・`lucide-solid`・`@lucide/solid` の図形は、名前をハイフン区切りの小文字にして `<lzt-icon>` に替える。

| Lucide | lzt |
| --- | --- |
| `<RotateCcw size={16} aria-hidden="true" />` | `<lzt-icon name="rotate-ccw">`。React では `<Icon name="rotate-ccw" />` |
| `Home` / `Edit3` / `BarChart3` / `Trash2` | `house` / `pen-line` / `chart-column` / `trash` |
| `Loader2` を回す | Button の `loading` |
| 塗りつぶした `Circle` | CSS で丸を描く |

- `size` は付けない。周りの文字の1.25倍になる。大きく見せるときは `font-size` を付ける
- 塗りつぶしと線の太さは変えられない。塗りつぶした停止ボタンは、枠だけの `square` になる
- [一覧](../README.md#icon)に無い図形は、issue で足すか、`<svg>` を直接置く
- すべて替えたら、Lucide の依存を消す

### 入力部品

値は配列ではなく1つの値で、ネイティブと同じ `input` / `change` で受け取る。

| Radix や Zag.js | lzt |
| --- | --- |
| Slider の `value={[5]}`、`onValueChange={([v]) => …}` | `value={5}`、`onInput={event => … event.currentTarget.value}` |
| Select の `onValueChange={v => …}` | `onChange={event => … event.currentTarget.value}` |
| Dialog の `onOpenChange={open => …}` | `onOpenChange={event => … event.detail.open}` |

ラベルを横に置くときは、部品の `label` を使わず、`<label>` で外側から包む。

## レイアウトと文字組み

アプリの `Box`・`Stack`・`Heading`・`Text` は lzt に置き換えずにそのまま残す。lzt はレイアウトと文字組みの部品を提供せず、揃えるための値だけをトークンで渡す([理由](design/scope.md#部品))。

### 新しく作るとき

無理に `Box`・`Stack` を自作せず、アプリが使っている CSS の仕組みの標準の書き方に `lzt` のトークンを合わせる。

| CSS の仕組み | 書き方の方針 | 例 |
| --- | --- | --- |
| Panda CSS | 標準の JSX パターン(`styled-system/jsx` の `Box`・`Stack`・`Center` など)を使い、`lzt.*` トークンと `textStyle` を渡す | `<Stack gap={{ base: 'lzt.sm', md: 'lzt.lg' }} maxW="lzt.container-narrow">` |
| Tailwind v4 | レスポンシブ props を受ける `Box`・`Stack` を新設せず、クラスを直接書く | `<div class="flex flex-col gap-lzt-sm md:gap-lzt-lg max-w-lzt-narrow">` |
| 素の HTML / CSS | `@logta/lzt/tokens.css` を読み込み、CSS 変数を参照する | `gap: var(--lzt-space-sm); max-width: var(--lzt-container-narrow);` |

### 既存の `Box`・`Stack`・`Heading`・`Text` を lzt のトークンに合わせる

部品の中で `` `lzt.${gap}` `` や `` `gap-lzt-${gap}` `` のように文字列を動的に組み立てると、Panda CSS や Tailwind の静的解析に拾われずスタイルが出力されない。

既存のトークン名(`sm`〜`6xl` など)と呼び出し側を保ったまま揃えるには、アプリ側のトークン定義の参照先を `var(--lzt-*)` に差し替える。

**Panda CSS (`panda.config.ts`)**

```ts
import { defineConfig } from '@pandacss/dev'
import lzt from '@logta/lzt/panda-preset'

export default defineConfig({
  presets: ['@pandacss/preset-base', '@pandacss/preset-panda', lzt],
  theme: {
    extend: {
      semanticTokens: {
        // 既存のトークン名を残したまま、参照先を lzt に向ける
        spacing: {
          sm: { value: 'var(--lzt-space-sm)' },
          md: { value: 'var(--lzt-space-md)' },
          lg: { value: 'var(--lzt-space-lg)' }
        },
        fontSizes: {
          sm: { value: 'var(--lzt-text-sm)' },
          md: { value: 'var(--lzt-text-md)' },
          xl: { value: 'var(--lzt-text-xl)' }
        },
        lineHeights: {
          tight: { value: 'var(--lzt-leading-tight)' },
          normal: { value: 'var(--lzt-leading-normal)' }
        },
        fontWeights: {
          normal: { value: 'var(--lzt-weight-normal)' },
          medium: { value: 'var(--lzt-weight-medium)' },
          bold: { value: 'var(--lzt-weight-bold)' }
        },
        colors: {
          fg: { value: { base: 'var(--lzt-color-fg)', _lztTheme: 'var(--lzt-color-fg)' } },
          'fg-muted': { value: { base: 'var(--lzt-color-fg-muted)', _lztTheme: 'var(--lzt-color-fg-muted)' } }
        }
      }
    }
  }
})
```

**Tailwind v4 (アプリの CSS)**

```css
@import 'tailwindcss';
@import '@logta/lzt/tailwind.css';

/* 既存のクラス名(gap-sm・text-sm・font-bold・text-fg など)を保ったまま、参照先を lzt に向ける */
@theme inline {
  --spacing-sm: var(--lzt-space-sm);
  --spacing-md: var(--lzt-space-md);
  --spacing-lg: var(--lzt-space-lg);
  --text-sm: var(--lzt-text-sm);
  --text-sm--line-height: var(--lzt-leading-normal);
  --text-xl: var(--lzt-text-xl);
  --text-xl--line-height: var(--lzt-leading-tight);
  --font-weight-normal: var(--lzt-weight-normal);
  --font-weight-medium: var(--lzt-weight-medium);
  --font-weight-bold: var(--lzt-weight-bold);
  --color-fg: var(--lzt-color-fg);
  --color-fg-muted: var(--lzt-color-fg-muted);
}
```

`Heading` や `Text` のように決まった段数だけの部品なら、アプリ側で静的な対応表を持つ書き方でも静的抽出を壊さない。

```ts
// Tailwind のクラスは完全な文字列で並べる(テンプレート文字列で組み立てない)
const headingClass = {
  1: 'text-lzt-3xl font-lzt-bold text-lzt-fg',
  2: 'text-lzt-2xl font-lzt-bold text-lzt-fg',
  3: 'text-lzt-xl font-lzt-bold text-lzt-fg'
} as const
```

## つまずきやすい所

- **テスト**: `getByRole` では中のボタンや入力欄が見つからない。書き方は [README](../README.md#jsdom-でテストする) にある。名前で部品を探す関数を1つ作ると、書き換えが機械的に済む
- **自作のフォーカスの閉じ込め**: `button, input, …` を探す処理は、`lzt-button` などを見つけられない。探す対象に足すか、lzt の Dialog に替える
- **lint**: 読み込むだけの `import` を禁じるルールでは、`@logta/lzt/wc/*` を許可する。`<label>` の中に入力欄があるかを見るルールには、`lzt-select` などを登録する
- **ビルド**: 部品のパッケージを自分でもビルドしている構成では、`@logta/lzt` を外部の依存として扱う。二重に入ると、同じタグを2度登録して例外になる
- **大きさ**: Button・Badge・Card・Select のいくつかを替えたアプリで、JavaScript が gzip で9〜18KB 増えた。前の部品の依存を消せると、差は縮む

## 版を上げる

| 取り込み方 | 上げ方 |
| --- | --- |
| npm の版 | Dependabot などの、普段の依存と同じ仕組み |
| GitHub Releases の URL(試用版) | 手で URL を書き換えて、入れ直す。Dependabot が新しい版を提案することは期待できない |

- [変更履歴](../CHANGELOG.md)の「見た目が変わるもの」を読み、その画面を見てから上げる
- **1.0 までは、真ん中の数字が上がる版に壊れる変更が入る**([版の付け方](adr/0002-distribution.md#版の付け方))。Dependabot はこれを minor として扱うので、patch とまとめない。自動でマージするなら patch だけにする

```yaml
# .github/dependabot.yml の npm の項目
groups:
  minor-and-patch:
    exclude-patterns: ['@logta/lzt']
    update-types: [minor, patch]
```

公開した直後の版は、pnpm の `minimumReleaseAge` に止められることがある。待つか、`minimumReleaseAgeExclude` に版まで書いて加える。

### 0.2 に上げる(旧い名前からの書き換え)

0.2.0 で、非推奨にしていた名前を消した。残っていてもエラーは出ず、Button は既定の見た目になり、`lzt-dropdown` は中の文字だけが表示される。React と Solid の型を使っていれば、旧い `variant` と `size` は型エラーで見つかる。素の HTML では、次の語で探す。

`lzt-dropdown`、`Dropdown`、`button-click`、`onButtonClick`、Button の `label`、`variant` の `default` / `primary` / `secondary` / `success` / `danger`、`size` の `small` / `medium` / `large`

**Button**

見た目は、0.1 で旧い名前を使っていたときと変わらない。ただし、Button の `size` の既定は後の版で `sm` になった。指定の無かったボタンを同じ大きさにするには、`size="md"` を付ける。

| 旧い書き方 | 新しい書き方 |
| --- | --- |
| `variant="default"` | `variant="solid" tone="neutral"` |
| `variant="primary"` | `variant="solid" tone="accent"` |
| `variant="secondary"` | `variant="outline" tone="neutral"` |
| `variant="success"` | `variant="solid" tone="success"` |
| `variant="danger"` | `variant="solid" tone="danger"` |
| `size="small"` / `medium` / `large` | `size="sm"` / `md` / `lg` |
| `label="保存"` | 中身に書く: `<lzt-button>保存</lzt-button>` |
| `button-click`(React は `onButtonClick`) | `click`(`onClick`) |

`button-click` のリスナーで取り消していた場合は、`e.detail.originalEvent.preventDefault()` を `event.preventDefault()` に変える。

**Dropdown**

| 旧い書き方 | 新しい書き方 |
| --- | --- |
| `lzt-dropdown` / `lzt-dropdown-item` | `lzt-select` / `lzt-option` |
| `label`(未選択のときの表示) | `placeholder`。`label` は見出しになる |
| `change` の `e.detail.value` | `e.currentTarget.value` |
| `change` の `e.detail.previousValue` / `e.detail.label` | 無い。必要ならアプリが持つ |
| `options` を属性の JSON で渡す | プロパティで渡す |
| 同じ項目を選び直しても `change` が出る | 値が変わったときだけ出る |

## アプリごとの進め方

新しく取り込むアプリでは、次を順に行う。

1. 上の表で、置き換える部品と残す部品を決める
2. 色の割り当てと、いちばん使う画面の Badge・Card・Button だけを替えた PR を作り、前後の画面を見比べる
3. lzt の側で困ったことは、アプリで回避せず、先に [issue](https://github.com/Logta/lzt/issues) にする
4. 残りの部品を、1種類ずつ替える

## 確かめていないこと

- Safari 本体、スマートフォン、読み上げソフト([ブラウザの確かめ方](design/scope.md#ブラウザ))
- 入力部品を多く使うアプリでの置き換え

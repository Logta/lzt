# デザイントークン 実装計画

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 部品の余白・高さ・文字サイズ・行の高さ・角丸を共通のトークンから取り、ボタンと dropdown の高さを揃える。色は用途ごとのトークンにし、アプリからの変更と dark に対応する。

**Architecture:** `tokens.css` を値の唯一の定義とし、`:root, :host` で文書と Shadow DOM の両方に効かせる。Tailwind は既定の余白・文字サイズ・行の高さ・角丸を無効にして、このトークンだけを登録する。色は `tokens.css` に入れず、Tailwind の登録にアプリの値を優先する既定値として書く。dark は `light-dark()` で、`color-scheme` に従う。

**Tech Stack:** Lit 3、Tailwind CSS 4.3、Vite、Node 標準の `node:test`(依存の追加なし)

**Spec:** [2026-12-27-design-tokens-design.md](../specs/2026-12-27-design-tokens-design.md)

## Global Constraints

- トークン名は `--lzt-` で始める
- 共通の段階は `1 / 1-5 / 2 / 3 / 4 / 6` だけ。使う予定のない段を足さない
- 最小の高さは `sm 2rem / md 2.5rem / lg 3rem`。固定の `height` は使わない
- 文字サイズは `sm 0.875rem / md 1rem / lg 1.125rem`、行の高さは倍率の `1.5`、角丸は `0.375rem`
- 色は `--lzt-color-` で始まる23個。値は設計書の「色」と「dark」の表のとおり
- 色を `:host` と `tokens.css` に定義しない
- 対応ブラウザの下限は Chrome 123・Edge 123・Firefox 120・Safari 17.5
- 対象外: 文字の太さ・影・動きのトークン、dropdown の `size`、デモ画面
- パスは、断りがなければ `packages/lit-components/` から。コマンドもそこで実行する

## 着手の条件

- [ ] 作業中の Tailwind への移行がコミットされている(`git status --short` に `button.ts`・`dropdown.ts`・`tailwind.css` が出ない)。出る場合は、混ぜずに持ち主へ確認する

## Review Focus

1. アプリが `:root` で `--spacing`・`--leading-normal`・`--text-base`・`--lzt-*` を変える → 部品の寸法は変わらない(タスク2の測定)
2. ページの `line-height` が違う → ボタンと dropdown の高さは同じ(タスク2の測定)
3. 文字を 200% に拡大する → 高さも伸び、文字が切れない(タスク2の測定)
4. 段階にないクラスを書く → 余白が黙って消えず、検査が失敗する(タスク1の検査)
5. アプリが `tokens.css` を読み込まない、または Vite でビルドする → 部品の色は消えず、dark も切り替わる(タスク3の検査と測定)
6. ハイコントラスト表示 → ボタンの輪郭とフォーカス枠が見える(タスク3の目視)

---

### Task 1: トークンの定義と Tailwind への登録

見た目は変えず、値の取り元だけを差し替える。

**Files:**
- Create: `src/styles/tokens.css`、`test/dimensions.test.mjs`
- Modify: `src/styles/tailwind.css`、`src/utils/base-element.ts`、`src/button/button.ts`、`src/dropdown/dropdown.ts`、`package.json`

**Interfaces:**
- Produces: 余白のクラス `*-control-x-{sm,md,lg}`・`*-control-y-{sm,md,lg}`、高さのクラス `min-h-control-{sm,md,lg}`、文字の `text-control-{sm,md,lg}`・`leading-control`、スクリプト `pnpm test`

- [ ] **Step 1: 検査を書く** — `test/dimensions.test.mjs`

```js
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'

const root = new URL('../', import.meta.url)
const bundle = readFileSync(new URL('dist/bundle/lzt-components.js', root), 'utf8').replaceAll('\\\\', '\\')
const sources = readdirSync(new URL('src', root), { recursive: true })
  .filter(f => f.endsWith('.ts') && !f.endsWith('.stories.ts'))
  .map(f => readFileSync(new URL(`src/${f}`, root), 'utf8'))
  .join('\n')

const utility = /(?<=['"\s:])-?(?:[pm][xytrblse]?|gap(?:-[xy])?|space-[xy]|size|inset(?:-[xy])?|min-h|max-h|text|leading|rounded|bg|border|outline|ring)-(?:\[[^\]\s]+\]|[\w.-]+)(?=['"\s])/g
const classes = [...new Set(sources.match(utility))]

test('Tailwind の既定の寸法に依存しない', () => {
  assert.doesNotMatch(bundle, /var\(--(?:spacing|text|leading|radius)\b/)
})
test('使っているクラスがすべて CSS に出力される', () => {
  assert.ok(classes.length > 0)
  const escaped = c => c.replace(/[^\w-]/g, '\\$&')
  const missing = classes.filter(c => !['{', ':'].some(end => ['.', '\\:'].some(start => bundle.includes(start + escaped(c) + end))))
  assert.deepEqual(missing, [])
})
test('寸法に直接の値を書かない', () => {
  assert.deepEqual(classes.filter(c => /^-?(?:[pm][xytrblse]?|gap(?:-[xy])?|space-[xy]|text|leading|rounded)-\[/.test(c)), [])
})
```

`package.json` の `scripts` に `"test": "pnpm build:bundle && node --test test/*.test.mjs"` を足す。

- [ ] **Step 2: 失敗を確かめる**

Run: `pnpm test`
Expected: 「既定の寸法に依存しない」と「寸法に直接の値を書かない」(`text-[1rem]`)が失敗する

- [ ] **Step 3: `src/styles/tokens.css` を作る**

```css
:root,
:host {
  --lzt-space-1: 0.25rem;
  --lzt-space-1-5: 0.375rem;
  --lzt-space-2: 0.5rem;
  --lzt-space-3: 0.75rem;
  --lzt-space-4: 1rem;
  --lzt-space-6: 1.5rem;

  --lzt-radius-md: 0.375rem;

  --lzt-control-line-height: 1.5;

  --lzt-control-padding-x-sm: var(--lzt-space-3);
  --lzt-control-padding-y-sm: var(--lzt-space-1);
  --lzt-control-font-size-sm: 0.875rem;
  --lzt-control-min-height-sm: 2rem;

  --lzt-control-padding-x-md: var(--lzt-space-4);
  --lzt-control-padding-y-md: var(--lzt-space-1-5);
  --lzt-control-font-size-md: 1rem;
  --lzt-control-min-height-md: 2.5rem;

  --lzt-control-padding-x-lg: var(--lzt-space-6);
  --lzt-control-padding-y-lg: var(--lzt-space-2);
  --lzt-control-font-size-lg: 1.125rem;
  --lzt-control-min-height-lg: 3rem;
}
```

- [ ] **Step 4: `src/styles/tailwind.css` の末尾に登録を足す**

```css
@theme inline reference {
  --spacing: initial;
  --text-*: initial;
  --leading-*: initial;
  --radius-*: initial;

  --spacing-0: 0px;
  --spacing-1: var(--lzt-space-1);
  --spacing-1\.5: var(--lzt-space-1-5);
  --spacing-2: var(--lzt-space-2);
  --spacing-3: var(--lzt-space-3);
  --spacing-4: var(--lzt-space-4);
  --spacing-6: var(--lzt-space-6);
  --radius-md: var(--lzt-radius-md);
  --leading-control: var(--lzt-control-line-height);
  --spacing-control-x-sm: var(--lzt-control-padding-x-sm);
  --spacing-control-y-sm: var(--lzt-control-padding-y-sm);
  --text-control-sm: var(--lzt-control-font-size-sm);
  --min-height-control-sm: var(--lzt-control-min-height-sm);
  --spacing-control-x-md: var(--lzt-control-padding-x-md);
  --spacing-control-y-md: var(--lzt-control-padding-y-md);
  --text-control-md: var(--lzt-control-font-size-md);
  --min-height-control-md: var(--lzt-control-min-height-md);
  --spacing-control-x-lg: var(--lzt-control-padding-x-lg);
  --spacing-control-y-lg: var(--lzt-control-padding-y-lg);
  --text-control-lg: var(--lzt-control-font-size-lg);
  --min-height-control-lg: var(--lzt-control-min-height-lg);
}
```

- [ ] **Step 5: `BaseElement.styles` の先頭に `unsafeCSS(tokens)` を足す**

`tokens` は `'../styles/tokens.css?inline'` から読み込む。

- [ ] **Step 6: 既定の寸法に頼るクラスを置き換える**

登録後は次のクラスの CSS が出なくなる。`rounded-md` は同じ名前で登録し直すため、変えない。

| 場所 | 今 | 変更後 |
| --- | --- | --- |
| `button.ts` の `baseClasses` | `leading-normal` | `leading-control` |
| `button.ts` の `sizeClasses` | `text-sm` / `text-base` / `text-lg` | `text-control-sm` / `text-control-md` / `text-control-lg` |
| `dropdown.ts` の `triggerClasses` | `text-[1rem]` | `text-control-md` |
| `dropdown.ts` の `contentClasses` | `max-h-60` | `max-h-[15rem]` |

- [ ] **Step 7: 成功を確かめる**

Run: `pnpm test && pnpm build`
Expected: 3件とも成功し、3種類のビルドが通る

- [ ] **Step 8: コミット** — `feat(tokens): 余白と操作部品の寸法をトークンにする`

---

### Task 2: ボタンと dropdown の寸法を揃える

**Files:**
- Modify: `src/button/button.ts`(`baseClasses`・`sizeClasses`)、`src/dropdown/dropdown.ts`(`triggerClasses`・`itemClasses`)

**Interfaces:**
- Consumes: タスク1のクラス

- [ ] **Step 1: 測定用のページを作る**

リポジトリの外の一時フォルダに HTML を置き、`dist/bundle/lzt-components.iife.js` を読み込む。small・medium・large のボタンと dropdown を並べ、`:root` に次を書く。

```css
:root { --spacing: 2rem; --leading-normal: 3; --text-base: 2rem; --radius-md: 20px;
  --lzt-control-line-height: 4; --lzt-space-4: 5rem; --lzt-control-min-height-md: 9rem; }
```

各部品の `shadowRoot` にある `button` の `getBoundingClientRect().height` を測る。`html` の文字サイズは読み込み時から指定する。途中で変えると、ボタンの `transition-all` の途中の値を測ってしまう。

- [ ] **Step 2: 今は揃わないことを確かめる**

Expected: small が 33px、large が 51px になる

- [ ] **Step 3: クラスを置き換える**

| 場所 | 今 | 変更後 |
| --- | --- | --- |
| `baseClasses` | `border-none` | `border border-transparent` |
| `sizeClasses.small` | `px-3 py-1.5` | `min-h-control-sm px-control-x-sm py-control-y-sm` |
| `sizeClasses.medium` | `px-4 py-2` | `min-h-control-md px-control-x-md py-control-y-md` |
| `sizeClasses.large` | `px-6 py-3` | `min-h-control-lg px-control-x-lg py-control-y-lg` |
| `triggerClasses` | `px-4 py-2` | `min-h-control-md px-control-x-md py-control-y-md leading-control` |
| `itemClasses` | `px-4 py-2` | `px-control-x-md py-2` |

- [ ] **Step 4: 検査と測定**

Run: `pnpm test && pnpm build`
Expected: すべて成功し、高さが次の値になる

| 条件 | small | medium | large | dropdown |
| --- | --- | --- | --- | --- |
| `line-height` が `normal`・`1.6`・`2.5` | 32px | 40px | 48px | 40px |
| `html { font-size: 200% }` | 64px | 80px | 96px | 80px |

どの条件でも、`scrollHeight` が `clientHeight` を超えない。

- [ ] **Step 5: Storybook で目視する**

Run: `pnpm storybook`
Expected: 5種類の色・ホバー・フォーカス・無効の表示、dropdown の開閉と選択が今までどおり

- [ ] **Step 6: コミット** — `fix(button,dropdown): 並べたときの高さを揃える`

---

### Task 3: 用途別の色・dark・フォーカス表示

**Files:**
- Create: `test/colors.test.mjs`
- Modify: `src/styles/tailwind.css`、`src/button/button.ts`、`src/dropdown/dropdown.ts`、`vite.config.ts`・`vite.config.wc.ts`・`vite.config.react.ts`・`vite.config.bundle.ts`

**Interfaces:**
- Consumes: タスク1の `pnpm test`
- Produces: `--lzt-color-*` 23個。Tailwind では `--color-` に同じ名前で登録し、`bg-accent`・`text-on-accent` のように使う

- [ ] **Step 1: 検査を書く** — `test/colors.test.mjs`

```js
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
const value = String.raw`(#[0-9a-f]{6}|light-dark\(#[0-9a-f]{6}, #[0-9a-f]{6}\))`
const bundle = read('dist/bundle/lzt-components.js')
const colors = Object.fromEntries(
  [...read('src/styles/tailwind.css').matchAll(new RegExp(String.raw`var\(--lzt-color-([\w-]+), ${value}\)`, 'g'))].map(m => [m[1], m[2]])
)

const luminance = hex => {
  const [r, g, b] = [1, 3, 5]
    .map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

const fills = ['accent', 'neutral', 'neutral-strong', 'success', 'danger']
const textPairs = [
  ...fills.flatMap(f => [[`on-${f}`, f], [`on-${f}`, `${f}-hover`]]),
  ['text', 'surface'], ['text', 'surface-hover'], ['text-selected', 'surface-selected']
]
const linePairs = [
  ...['border', 'border-hover', 'accent'].map(c => [c, 'surface']),
  ...['surface', 'surface-hover', 'surface-selected'].map(s => ['focus', s])
]

test('色は23個で、配布用の tokens.css には含めない', () => {
  assert.equal(Object.keys(colors).length, 23)
  assert.doesNotMatch(read('src/styles/tokens.css'), /--lzt-color-/)
})
for (const [mode, index] of [['light', 0], ['dark', 1]]) {
  const color = name => { const c = colors[name].match(/#\w{6}/g); return c[index] ?? c[0] }
  for (const [pairs, min] of [[textPairs, 4.5], [linePairs, 3]]) {
    test(`${mode}: コントラストが ${min} 以上`, () => {
      const low = pairs.map(([a, b]) => [a, b, contrast(color(a), color(b)).toFixed(2)]).filter(p => p[2] < min)
      assert.deepEqual(low, [])
    })
  }
}
test('Tailwind の既定の色に依存しない', () => {
  assert.doesNotMatch(bundle, /var\(--color-/)
})
test('light-dark() がビルドで変換されていない', () => {
  assert.match(bundle, /light-dark\(/)
  assert.doesNotMatch(bundle, /--lightningcss-/)
})
```

- [ ] **Step 2: 失敗を確かめる**

Run: `pnpm test`
Expected: `colors.test.mjs` が失敗する

- [ ] **Step 3: `tailwind.css` の色を差し替える**

「部品の色の既定値」の `@theme reference` を消し、`@theme inline reference` に `--color-*: initial;` と23個を書く。値は設計書の表から取る。形は次の2通りだけ。

```css
--color-accent: var(--lzt-color-accent, #2563eb);
--color-surface: var(--lzt-color-surface, light-dark(#ffffff, #111827));
```

- [ ] **Step 4: 4つの Vite の設定の `build` に `cssTarget` を足す**

```ts
// light-dark() が変換されると、アプリの color-scheme に従えなくなる
cssTarget: ['chrome123', 'edge123', 'firefox120', 'safari17.5'],
```

- [ ] **Step 5: `button.ts` のクラスを置き換える**

| 場所 | 変更後 |
| --- | --- |
| `baseClasses` の `transition-all` | `transition-[background-color,scale]` |
| `baseClasses` の `focus:outline-none focus:ring-3` | `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus` |
| `variantClasses` | `bg-X text-on-X enabled:hover:bg-X-hover`。X は default が `neutral`、primary が `accent`、secondary が `neutral-strong`、success と danger は同じ名前。`ring-*` は消す |

クラス名は変数でつながず、省略せずに書く。Tailwind が検出できなくなるため。

- [ ] **Step 6: `dropdown.ts` のクラスを置き換える**

| 場所 | 今 | 変更後 |
| --- | --- | --- |
| `triggerClasses` | `bg-white` | `bg-surface text-text` |
| `triggerClasses` | `transition-[border-color,box-shadow]` | `transition-[border-color]` |
| `triggerClasses` | `focus:outline-none focus:ring-3 focus:ring-blue-500` | ボタンと同じ `focus-visible:` の3つ |
| `triggerStateClasses` | 開いているとき `border-blue-500` | `border-accent` |
| `triggerStateClasses` | 閉じているとき | `border-border hover:border-border-hover` |
| `contentClasses` | `border-gray-300 bg-white` | `border-border bg-surface` |
| `itemClasses` | `outline-blue-500` | `outline-focus` |
| `itemStateClasses` | 選択中 | `bg-surface-selected text-text-selected` |
| `itemStateClasses` | 未選択 | `text-text hover:bg-surface-hover` |
| `render()` の `span` | `text-gray-900` | クラスを消す(ボタンから引き継ぐ) |

- [ ] **Step 7: 検査とビルド**

Run: `pnpm test && pnpm build`
Expected: すべて成功する

- [ ] **Step 8: 切り替えと上書きを測る**

タスク2と同じ形のページで、`tokens.css` を読み込まずに確かめる。`default` のボタンの背景色が次の値になる。

| 条件 | 値 |
| --- | --- |
| `color-scheme` の指定なし、または `light` | `rgb(229, 231, 235)` |
| 囲む `div` に `color-scheme: dark` | `rgb(55, 65, 81)` |
| `light dark` で、OS の設定が dark | `rgb(55, 65, 81)` |

囲む `div` に `--lzt-color-accent: #7c3aed` を書くと、その中の primary だけが `rgb(124, 58, 237)` になる。`:root` に `--color-accent: red` を書いても変わらない。

- [ ] **Step 9: 目視する**

- light と dark で、5種類のボタンと、開いた dropdown(選択中・ホバー)が見える
- キーボードでフォーカスすると枠が 2px 離れて出て、マウスで押したボタンには出ない
- ハイコントラスト表示で、ボタンの輪郭とフォーカス枠が見える

- [ ] **Step 10: コミット** — `feat(tokens): 色を用途別のトークンにし、dark に対応する`

---

### Task 4: アプリへの配布と文書

**Files:**
- Modify: `package.json`(`exports`)、`README.md`(リポジトリ直下)、`docs/design/principles.md`(リポジトリ直下)

**Interfaces:**
- Produces: `@lzt/lit-components/tokens.css`

- [ ] **Step 1: 今は読み込めないことを確かめる**

Run: `node --input-type=module -e "console.log(import.meta.resolve('@lzt/lit-components/tokens.css'))"`
Expected: `ERR_PACKAGE_PATH_NOT_EXPORTED`

- [ ] **Step 2: `exports` に `"./tokens.css": "./src/styles/tokens.css"` を足す**

`src` は配布対象に入っているため、ビルドの追加は要らない。

- [ ] **Step 3: 読み込めることを確かめる**

Step 1 と同じコマンド。Expected: `src/styles/tokens.css` で終わる URL

- [ ] **Step 4: README の BaseElement の節の後に「トークン」の節を足す**

次を書く: 読み込み方、共通の段階と操作部品用の一覧、アプリは参照だけして上書きしないこと(`lzt-button { --lzt-space-4: ... }` も対象外)、色の一覧と既定値、色は `:root` や一部の範囲で上書きできること、dark は `color-scheme` で切り替えること、`tokens.css` に色が入っていない理由、対応ブラウザの下限、旧 `--color-*` は用途別の名前へ移すこと、旧 `--spacing-N`・`--radius-md` の移行先は `--lzt-space-N`・`--lzt-radius-md`。

- [ ] **Step 5: `principles.md` の「トークンを調整の入り口にする」の箇条書きに足す**

```markdown
- 部品は外側に margin を持たない。部品同士の間隔は、置く側が `gap` などで決める
- 行の高さも、文字サイズと同じくアプリからは変えられない
- 余白は、決めた段階のトークンから選ぶ。padding・gap・margin で同じ段階を使う
```

- [ ] **Step 6: コミット** — `docs(tokens): 余白トークンの使い方と決まりを書く`

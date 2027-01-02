# 変更履歴

`@logta/lzt` の、使う側に影響する変更を書く。版の付け方は [ADR 0002](docs/adr/0002-distribution.md#版の付け方) にある。0.x の間は、壊れる変更で真ん中の数字を上げる。

## 未公開

### 見た目が変わるもの

- Button の `size` の既定が `md` から `sm` になった([#168](https://github.com/Logta/lzt/issues/168))。指定の無いボタンは、高さが 40px から 32px、文字が 16px から 14px になる。今の大きさのままにするには、`size="md"` を付ける。入力欄の既定は `md` のままなので、横に並べたボタンも `size="md"` にする
- Switch の `size="md"`(指定なし)の高さが 28px から 24px になり、見出しの1行と揃った。幅も 49px から 42px になる。`size="sm"` は、md と差が付くように 24px から 20px にした(押せる範囲は 24px のまま)([#169](https://github.com/Logta/lzt/issues/169))

### 加えたもの

- Button の `size="xs"`(高さ 24px、文字 12px)と、トークン `--lzt-control-xs`([#168](https://github.com/Logta/lzt/issues/168))

## 0.1.0-beta.5 (2027-01-01)

### 加えたもの

- Tabs(`<lzt-tabs label="開いているファイル">`)。閉じられるタブも作れる。使い方は [README](https://github.com/Logta/lzt/blob/main/README.md#tabs) にある
- Tree(`<lzt-tree label="ファイル">`)。開閉しながらたどる、入れ子の一覧。使い方は [README](https://github.com/Logta/lzt/blob/main/README.md#tree) にある
- Split(`<lzt-split label="一覧の幅">`)。2つの領域に分け、境目をドラッグ・押すだけのボタン・キーボードで動かせる。使い方は [README](https://github.com/Logta/lzt/blob/main/README.md#split) にある
- Icon に `file`・`folder`・`folder-open`・`folder-plus`

## 0.1.0-beta.4 (2026-12-31)

旧い名前を消した、壊れる変更を含む。

### 消したもの

非推奨にしていた名前を消した([#133](https://github.com/Logta/lzt/issues/133))。**残っていても例外にはならず、見た目や操作が黙って変わる。** 上げる前に、アプリの中を探して書き換える。1つずつの対応は[移行ガイド](https://github.com/Logta/lzt/blob/main/docs/migration.md#02-に上げる旧い名前からの書き換え) にある

- Button の `variant` の `default` / `primary` / `secondary` / `success` / `danger` → `variant` と `tone` に分ける(`primary` は `variant="solid" tone="accent"`)。残すと `outline` になる
- Button の `size` の `small` / `medium` / `large` → `sm` / `md` / `lg`。残すと `md` になる
- Button の `label` → 中身に書く。残すと、文言の無いボタンになる
- Button の `button-click`(React は `onButtonClick`)→ `click`(`onClick`)。残すと呼ばれない
- `lzt-dropdown` / `lzt-dropdown-item` と、入口の `wc/dropdown`・`react/dropdown` → `lzt-select` / `lzt-option`

### 見た目が変わるもの

- Button の `outline` と `ghost` が、`aria-pressed="true"` の間、選択中と分かる見た目(地の色と 2px の枠)になった([#129](https://github.com/Logta/lzt/issues/129))。大きさは変わらない。並べ方は[切り替えの並び](https://github.com/Logta/lzt/blob/main/docs/design/patterns/toggles.md) にある。選択中を `variant` で見せているアプリは、`aria-pressed` だけに置き換えられる

### 加えたもの

- TextField と Textarea の `selectionStart` / `selectionEnd` / `selectionDirection`、`setSelectionRange()`、`select()`([#131](https://github.com/Logta/lzt/issues/131))。併せて、アプリが `focus()` を呼んだときに、文字がすべて選ばれないようにした。ネイティブの入力欄と同じ動きになる
- Icon(`<lzt-icon name="plus">`)。Lucide の図形のうち、アプリが使う45種類を含む。`lucide-react` や `lucide-solid` からの置き換え方は[移行ガイド](https://github.com/Logta/lzt/blob/main/docs/migration.md#icon) にある
- Checkbox(`<lzt-checkbox label="同意する">`)。一部だけ選んだ状態(`indeterminate`)も出せる([#134](https://github.com/Logta/lzt/issues/134))。Switch との使い分けは [README](https://github.com/Logta/lzt/blob/main/README.md#checkbox) にある
- Table(`<lzt-table label="論文の一覧" columns="2fr 6rem">`)。読むための表で、ソートの操作、見出しの固定、行を押す操作、今の行の表示ができる([#135](https://github.com/Logta/lzt/issues/135))。狭い画面では、セルを隠して列を減らせる([#150](https://github.com/Logta/lzt/issues/150))。使い方は [README](https://github.com/Logta/lzt/blob/main/README.md#table) にある
- Table の行の順番を、利用者が変えられるようにする `reorderable` と `rowmove`([#136](https://github.com/Logta/lzt/issues/136))。ドラッグと、押すだけの操作の両方で動かせる。行を並べ替えるのはアプリ。使い方は [README](https://github.com/Logta/lzt/blob/main/README.md#table) にある
- レイアウトと文字組みを揃えるためのトークン(`leading`・`weight`・`container`・`focus`・`color.on-warning`・`easing.standard`)と、Tailwind v4 の `--text-lzt-*--line-height`、Panda CSS の `textStyles`、移行ガイドの記載([#156](https://github.com/Logta/lzt/issues/156))

### 直したもの

- Dialog を開いている間、後ろのページがホイールやキーでスクロールしていた([#130](https://github.com/Logta/lzt/issues/130))。開いている間は `<html>`(`<body>` だけに `overflow` を指定しているページでは `<body>`)に `overflow: hidden` を付け、閉じると元の指定へ戻す。アプリが同じことをしていたら、その処理は要らなくなる
- Firefox で、`<label>` の中の Button と Switch に `click()` を呼ぶと、2回押したことになっていた([#128](https://github.com/Logta/lzt/issues/128))

## 0.1.0-beta.3 (2026-12-27)

### 見た目が変わるもの

- Badge の `neutral`(`tone` の指定なし)に、抜けていた枠線が出るようになり、幅と高さが2px 大きくなった([#119](https://github.com/Logta/lzt/issues/119))。枠線を出さないには、`--lzt-color-border` を `transparent` にする

### 直したもの

- Button に付けた `aria-pressed`・`aria-expanded`・`aria-haspopup` が、中のボタンに渡らず、読み上げに伝わらなかった([#118](https://github.com/Logta/lzt/issues/118))
- happy-dom のテストで、Button と入力部品が例外になっていた([#120](https://github.com/Logta/lzt/issues/120))

### 加えたもの

- 今の部品から置き換えるための[移行ガイド](https://github.com/Logta/lzt/blob/main/docs/migration.md)

## 0.1.0-beta.2 (2026-12-27)

### 見た目が変わるもの

- Button が、アプリの決めた幅いっぱいに広がるようになった([#115](https://github.com/Logta/lzt/issues/115))。**グリッドの中や、縦に並べる flex の中では、指定しなくても広がる。** 文字の幅のままにするには、`justify-self: start` か `align-self: start` を付ける

### 直したもの

- jsdom のテストで、React のラッパーの props が部品に届かず、入力部品と Dialog が例外になっていた([#114](https://github.com/Logta/lzt/issues/114))。書き方は [README](https://github.com/Logta/lzt/blob/main/README.md#jsdom-でテストする) にある
- 一緒に配っている Lit などの著作権表示が抜けていた。`dist/*/third-party-licenses.md` に入れた

## 0.1.0-beta.1 (2026-12-27)

最初の試用版。npm にはまだ公開していない。

### 入っているもの

- 部品: Button、TextField、Textarea、Select、Combobox、Switch、Slider、Dialog、Tooltip、Badge、Card
- React 19 向けのラッパー(`@logta/lzt/react/部品名`)と、Solid 1.9 / 2 向けの型(`@logta/lzt/solid/v1`、`v2`)
- 色・書体・寸法のトークン(CSS、TypeScript、Tailwind v4 のテーマ、Panda CSS の preset)と、light / dark の切り替え

### リポジトリの前の版を使っていた場合

- パッケージ名が `@lzt/lit-components` から `@logta/lzt` に変わった。まとめて読み込む入口は無くなり、部品ごとに読み込む
- **`variant` を指定していない Button は、灰色の塗りから枠線に変わる。** 前の見た目を残すには `variant="solid"` を付ける
- Button の `label`・`button-click`・旧い `variant` と `size` の値、`lzt-dropdown` は非推奨。今は動く。書き換え方は[移行ガイド](https://github.com/Logta/lzt/blob/main/docs/migration.md#02-に上げる旧い名前からの書き換え) にある

### 確かめていないこと

Safari、スマートフォン、読み上げソフト。

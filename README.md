# LZT UI

Litで構築されたUIコンポーネントライブラリ

WAI-ARIAのパターンに沿ったWeb Componentsを提供します。

## プロジェクト構成

このプロジェクトはpnpm workspaceを使用したモノレポ構成になっています：

- `packages/lit-components`: Litで開発されたWeb Componentsライブラリ(パッケージ名は `@logta/lzt`)
- `packages/react-demo`: ReactでLitコンポーネントを使用するデモアプリケーション
- `tests/test-jsdom`・`tests/test-solid-*`・`tests/types-*`: 配布物を、アプリと同じ使い方で確かめるためのパッケージ
- `demo-go`: Goのテンプレートから使うデモサーバー

## セットアップ

### 前提条件

以下のいずれかの環境が必要です：

**オプション1: mise を使用（推奨）**
- [mise](https://mise.jdx.dev/) がインストールされていること
- mise.tomlで以下が自動的にインストールされます：
  - Node.js 26.15.1
  - pnpm 12.31.0
  - Go (latest)

**オプション2: ローカル環境**
- Node.js 26.15.1
- pnpm 12.31.0
- Go (latest) - demo-goを実行する場合のみ

**オプション3: Docker**
- Docker と Docker Compose

### mise を使用したセットアップ（推奨）

```bash
# miseで依存関係を自動インストール
mise install

# プロジェクトの依存関係をインストール
mise run install

# 開発サーバー(Storybook)を起動
mise run dev

# ビルド(React demo はビルド成果物を読み込みます)
mise run build

# React demoを起動
mise run dev:react

# Go demoのセットアップ（ビルド＆バンドルコピー）
mise run setup:go

# Go demoサーバーを起動
mise run dev:go
```

### ローカル環境（miseなし）

```bash
# 依存関係のインストール
pnpm install
```

### Docker環境

Docker Composeは以下の4つのサービスを提供します：

1. **builder**: Litコンポーネントをビルド
2. **react-demo**: React demoアプリケーション
3. **storybook**: Storybook(ポート6006)
4. **demo-go**: Go demoアプリケーション

```bash
# React demoを起動
docker-compose up react-demo

# Litをビルドして、Go demoを起動
docker-compose up builder demo-go

# 個別にビルドのみ実行
docker-compose run --rm builder
```

## 開発

### ローカル環境での開発

#### Litコンポーネントの開発

開発にはStorybookを使います。

```bash
# Storybookを起動(pnpm dev でも同じ)
pnpm storybook

# または
cd packages/lit-components
pnpm storybook
```

http://localhost:6006 でStorybookが表示されます。

Storybookでは以下が確認できます(ツールバーの「テーマ」で light / dark を切り替えられます)：
- トークンの一覧と、文字色・背景色のコントラスト
- 各コンポーネントの様々なバリエーション
- インタラクティブなプロパティ制御
- コンポーネントのドキュメント
- 使用例とサンプルコード

#### React環境でのテスト

React demoはライブラリのビルド成果物を読み込むため、先にビルドします。

```bash
# コンポーネントをビルド
pnpm build

# React demoアプリケーションを起動
pnpm dev:react

# または
cd packages/react-demo
pnpm dev
```

http://localhost:5173 でReactアプリケーションが表示されます。

### Docker環境での開発

Docker環境では以下の4つのサービスを利用できます：

#### React demoの起動

```bash
# React demoアプリケーションを起動
docker-compose up react-demo

# バックグラウンドで実行
docker-compose up -d react-demo
```

http://localhost:5173 でReactアプリケーションにアクセスできます。

#### Storybookの起動

```bash
docker-compose up storybook
```

http://localhost:6006 でStorybookにアクセスできます。

#### Litコンポーネントのビルド

```bash
# コンポーネントをビルド
docker-compose run --rm builder
```

ビルド成果物は `packages/lit-components/dist` に出力されます。

#### Go demoの起動

```bash
# Litをビルドして、Go demoを起動
docker-compose up builder demo-go

# バックグラウンドで実行
docker-compose up -d builder demo-go
```

http://localhost:8080 でGoアプリケーションにアクセスできます。

#### サービスの管理

```bash
# 実行中のサービスを確認
docker-compose ps

# ログを確認
docker-compose logs -f

# サービスを停止
docker-compose down

# ボリュームも含めて削除
docker-compose down -v
```

## テスト

テストは実ブラウザ(Playwright)で走ります。Shadow DOM・フォーカス・フォーム連携を確かめるためです。手元では Chromium、CI では Chromium・Firefox・WebKit を使います。

```bash
# 初回のみ: テスト用のブラウザを取得
pnpm --filter @logta/lzt exec playwright install --only-shell chromium

pnpm test
```

ほかのブラウザで確かめるときは、`TEST_BROWSER` で選びます。

```bash
pnpm --filter @logta/lzt exec playwright install firefox webkit
TEST_BROWSER=firefox pnpm test
TEST_BROWSER=webkit pnpm test
```

配布物を読み込むテストは、ビルドしてから実行します。

```bash
pnpm build
pnpm --filter @logta/lzt test:dist
pnpm --filter '@lzt/test-*' check  # jsdom・happy-dom と、Solid 1.9・2 のアプリから使う
```

公開する形のファイルを作り、ライセンス・入口・中身を確かめるには、続けて次を実行します。

```bash
pnpm --filter @logta/lzt check:package
```

アクセシビリティは、各部品のテストで [axe-core](https://github.com/dequelabs/axe-core) を使って検査します。

## ビルド

このプロジェクトは3つの異なるビルドターゲットをサポートしています：

### ローカル環境でのビルド

#### 1. Vanilla JS / Web Components向けビルド

標準的なWeb Componentsとして使用できる形式です。

```bash
pnpm build:wc
```

出力: `packages/lit-components/dist/wc/`

#### 2. React向けビルド

`@lit/react`でラップされたReactコンポーネントとして使用できる形式です。

```bash
pnpm build:react
```

出力: `packages/lit-components/dist/react/`

要素の定義は `dist/wc/` にあるので、このコマンドは `build:wc` も実行します。`react` は任意の `peerDependencies` なので、React向けの入口を使うアプリでインストールします。`wc` と `react` の入口は、同じアプリで併用できます。`bundle` の入口は要素の定義を自分で持つので、`wc` や `react` の入口と同じページでは読み込まないでください。

#### 3. Golang (SSR)向けバンドルビルド

全ての依存関係を含む単一ファイルとして出力され、SSR環境で使用できます。

```bash
pnpm build:bundle
```

出力: `packages/lit-components/dist/bundle/`
- `lzt-components.iife.js` - ブラウザでグローバル変数として使用可能
- `lzt-components.js` - ESモジュール形式

#### すべてビルド

```bash
pnpm build
```

上記3つすべてをビルドします。

#### Storybookのビルド

```bash
pnpm build-storybook
```

出力: `packages/lit-components/storybook-static`

### Docker環境でのビルド

```bash
# コンポーネントをビルド
docker-compose run --rm builder

# Goデモアプリケーションをビルド＆実行
docker-compose up builder demo-go
```

Goデモアプリケーションは http://localhost:8080 でアクセスできます。

## 使用方法

### インストール

npm にはまだ公開していません。[Releases](https://github.com/Logta/lzt/releases) にあるファイルの URL を指定します。トークンの設定は要りません。

```bash
pnpm add https://github.com/Logta/lzt/releases/download/v0.1.0-beta.5/logta-lzt-0.1.0-beta.5.tgz
```

`npm install` と `bun add` でも同じです。版を上げるときは、URL の版を書き換えて、もう一度実行します。変わったことは [変更履歴](CHANGELOG.md) にあります。

今の部品からの置き換え方は [移行ガイド](docs/migration.md) にあります。

### 読み込み

アプリでは、使う部品だけを `@logta/lzt/wc/部品名` か `@logta/lzt/react/部品名` から読み込みます。すべてをまとめて読み込む入口はありません。読み込んだ時点でタグを登録するので、まとめた入口では、使わない部品までアプリに残るためです。部品名は `button` / `text-field` / `textarea` / `select` / `combobox` / `option` / `switch` / `slider` / `dialog` / `tooltip` / `badge` / `card` / `icon` / `checkbox` / `table` / `tabs` / `tree` / `split` です。

読み込みを忘れた `<lzt-*>` は、エラーを出さずに中身だけが表示されます。`lzt-option` は、`wc/select` か `wc/combobox` を読み込めば使えます。

### Content Security Policy

インラインのスタイルを禁じる CSP(`style-src 'self'`)のアプリでも、すべての部品が動きます。`'unsafe-inline'` も `style-src-attr` も要りません。部品の CSS はスクリプトから入れるので、CSP の対象になりません。スクリプトの側も、`'unsafe-inline'` と `'unsafe-eval'` を使いません。

### 1. Vanilla JavaScript / HTML (Web Components)

```html
<!DOCTYPE html>
<html>
  <head>
    <script type="module">
      import '@logta/lzt/wc/button';
      import '@logta/lzt/wc/select';
    </script>
  </head>
  <body>
    <lzt-button variant="solid" tone="accent">Click me</lzt-button>

    <lzt-select label="Option" placeholder="Select an option">
      <lzt-option value="1">Option 1</lzt-option>
      <lzt-option value="2">Option 2</lzt-option>
    </lzt-select>
  </body>
</html>
```

### 2. React (Reactラッパーを使用)

`react`(18 または 19)を、アプリ側でインストールしてください。CI で確かめているのは React 19 だけです。React 17 以前のアプリでは、`wc` の入口だけを使う場合も、npm では `--legacy-peer-deps` を付けないとインストールできません。

```tsx
import { Button } from '@logta/lzt/react/button';
import { Option } from '@logta/lzt/react/option';
import { Select } from '@logta/lzt/react/select';

function App() {
  const handleClick = () => {
    console.log('Button clicked!');
  };

  return (
    <div>
      <Button
        variant="solid"
        tone="accent"
        onClick={handleClick}
      >
        Click me
      </Button>

      <Select
        label="Option"
        placeholder="Select an option"
        onChange={event => console.log('Selected:', event.currentTarget.value)}
      >
        <Option value="1">Option 1</Option>
        <Option value="2">Option 2</Option>
      </Select>
    </div>
  );
}
```

`ref` の型には、要素のクラスを使います。ラッパーと同じ名前なので、別名を付けて読み込みます。

```tsx
import type { Button as ButtonElement } from '@logta/lzt/wc/button';

const ref = useRef<ButtonElement>(null);
```

#### jsdom でテストする

Vitest や Jest と Testing Library の、普段の設定で動きます。happy-dom でも同じです。部品の中身は Shadow DOM にあるので、書き方が2つ変わります。

- `getByRole` は中のボタンや入力欄を見つけられません(Table の `row`・`columnheader`・`rowheader`・`cell` と、Tabs の `tab` は見つけられます)。文言か要素の名前で部品を探し、値の入力は中の `#control` に送ります
- 部品の描画は非同期です。中身を見る前に `updateComplete` を待ちます

```tsx
render(<TextField label="宛先" onInput={onInput} />)
const field = document.querySelector('lzt-text-field')!
await act(async () => { await field.updateComplete })
fireEvent.input(field.shadowRoot!.querySelector('#control')!, { target: { value: '田中' } })

fireEvent.click(screen.getByText('保存')) // Button は、文言を押せば届く
```

jsdom は `<dialog>` を開けません。`Dialog` を開くテストでは、準備用のファイルで補います。

```ts
HTMLDialogElement.prototype.showModal = function () { this.open = true }
HTMLDialogElement.prototype.close = function () { this.open = false }
```

jsdom には、入力の検証・フォームへの値の受け渡し・一覧の位置もありません。これらは、Vitest の browser mode や Playwright など、実際のブラウザで確かめてください。

### 3. React (Web Componentsを直接使用)

JavaScript のアプリ向けです。TypeScript では、タグの型が無いのでエラーになります。[ラッパー](#2-react-reactラッパーを使用)を使ってください(理由は [ADR 0004](docs/adr/0004-framework-types.md))。

```tsx
import '@logta/lzt/wc/button';
import '@logta/lzt/wc/select';

function App() {
  return (
    <div>
      <lzt-button variant="solid" tone="accent">Click me</lzt-button>

      <lzt-select label="Option" placeholder="Select an option">
        <lzt-option value="1">Option 1</lzt-option>
        <lzt-option value="2">Option 2</lzt-option>
      </lzt-select>
    </div>
  );
}
```

### 4. Solid

部品を読み込み、使っている Solid の版の型を、1つのファイルで1度だけ参照します。

```ts
// src/lzt.d.ts
/// <reference types="@logta/lzt/solid/v2" />
// Solid 1.9 では "@logta/lzt/solid/v1"
```

```tsx
import '@logta/lzt/wc/select'
import '@logta/lzt/wc/text-field'

<lzt-text-field label="宛先" value={to()} onInput={event => setTo(event.currentTarget.value)} />
<lzt-select label="状態" prop:options={options} onOpenChange={event => setOpen(event.detail.open)} />
```

名前に大文字があるプロパティと、配列・関数は、版によって書き方が違います。効かない書き方は、型エラーになります。

| 渡すもの | Solid 1.9 | Solid 2 |
| --- | --- | --- |
| `readOnly`、`minLength`、`maxLength`、`closedBy` | `prop:readOnly={…}` | `readonly={…}` か `prop:readOnly={…}` |
| `options`、`format` | `options={…}` か `prop:options={…}` | `prop:options={…}` |
| フォームの外に置く部品の `form` | `attr:form="…"` | `form="…"` |

型は、すべての部品のタグを宣言します。部品の `import` を忘れても型エラーにはならず、画面で部品になりません。

### 5. Golang (SSR) / html/template

```html
<!DOCTYPE html>
<html>
  <head>
    <!-- IIFEバンドルを使用 -->
    <script src="/static/lzt-components.iife.js"></script>
  </head>
  <body>
    <lzt-button variant="solid" tone="accent">Click me</lzt-button>

    <lzt-select label="Option" placeholder="Select an option">
      <lzt-option value="1">Option 1</lzt-option>
      <lzt-option value="2">Option 2</lzt-option>
    </lzt-select>
  </body>
</html>
```

## デザイン原則

画面と部品の良し悪しを決める基準は [デザイン原則と設計方針](docs/design/principles.md) に、フォームや確認の画面など、繰り返す場面の作り方は [画面のパターン](docs/design/patterns/README.md) にあります。何を部品として入れるかは [対象範囲と採用基準](docs/design/scope.md) に、部品をどう提供するかは [ADR 0003](docs/adr/0003-delivery.md) にあります。

## コンポーネント

### Button

様々なバリエーションのボタンコンポーネント

**使用例:**

```html
<lzt-button variant="solid" tone="accent">保存</lzt-button>
<lzt-button>キャンセル</lzt-button>
<lzt-button variant="outline" tone="danger">請求書を削除</lzt-button>
<lzt-button variant="ghost">
  <lzt-icon slot="prefix" name="plus"></lzt-icon>
  条件を追加
</lzt-button>
<lzt-button variant="ghost" aria-label="閉じる"><lzt-icon slot="prefix" name="x"></lzt-icon></lzt-button>
```

幅は、指定しなければ文言に合わせます。広げるときは `width: 100%` などを付けます。グリッドの中や、縦に並べる flex の中では、指定しなくても広がります。

どの場面でどの組み合わせを使うかは [Button の使い分け](docs/design/component-api.md#button-の使い分け) にあります。

**プロパティ:**

- `variant`: `'solid' | 'outline' | 'ghost'` - 形 (デフォルト: `'outline'`)
- `tone`: `'neutral' | 'accent' | 'danger' | 'success'` - 意味 (指定が無ければ `neutral`)
- `size`: `'xs' | 'sm' | 'md' | 'lg'` (デフォルト: `'sm'`) - 高さは 24 / 32 / 40 / 48px。入力欄の既定は `md` なので、横に並べるときは `size="md"` を付ける
- `disabled`: `boolean` (デフォルト: `false`)
- `loading`: `boolean` - 処理中。押しても何も起きないが、フォーカスは失わない (デフォルト: `false`)
- `type`: `'button' | 'submit' | 'reset'` (デフォルト: `'button'`)
- `aria-label`: 中のボタンに渡す。アイコンだけのボタンには必ず付ける
- `aria-pressed` / `aria-expanded` / `aria-haspopup`: 中のボタンに渡す。選択中を示すボタンと、何かを開閉するボタンに付ける。`outline` と `ghost` は、`aria-pressed="true"` の間、地に色が付いて枠が太くなる([切り替えの並び](docs/design/patterns/toggles.md))。ほかの `aria-*` は渡らない

**slot:**

- (既定): 文言
- `prefix` / `suffix`: 文言の前後のアイコン。[`<lzt-icon>`](#icon) か `<svg>` を置く。大きさは `size` に合わせて決まる。`loading` の間、`prefix` は処理中の表示に置き換わる

**イベント:**

- `click`: ネイティブの `click`。`disabled` と `loading` の間は発火しない

**フォームで使う:**

`type="submit"` は入力の検証をしてから外側のフォームを送信し、`type="reset"` はフォームを初期状態に戻します。`<fieldset disabled>` の中では無効になり、`click` のリスナーで `preventDefault()` を呼ぶと取り消せます。`click` や `submit` のリスナーで `loading` にすれば、その送信は続き、二重の送信だけを防げます。

ネイティブの `<button>` と次の点が違います。

- 入力欄で Enter を押したときの暗黙の送信では、`lzt-button` は送信ボタンとして扱われません。
- ボタン自身の `name` / `value` はフォームの値に含まれず、`formaction` などの属性は使えません。`submit` イベントの `submitter` は `null` です。
- slot に入れた子要素のリスナーが `stopPropagation()` を呼ぶと、送信もリセットもされません。

### Select

選択肢から1つを選ぶ部品です。フォームの送信・リセット・検証に参加します。

```html
<lzt-select name="payment" label="支払い方法" placeholder="選んでください" required>
  <lzt-option value="transfer">銀行振込</lzt-option>
  <lzt-option value="card">クレジットカード</lzt-option>
  <lzt-option value="cash" disabled>現金</lzt-option>
</lzt-select>
```

**プロパティ:**

- `value`: `string` - 選んだ選択肢の値。未選択は空文字列
- `placeholder`: `string` - 未選択のときの表示
- `options`: `{ value: string; label: string; disabled?: boolean }[]` - 選択肢を配列で指定する。属性では渡せない。1件以上あるときは、子の `lzt-option` より優先される
- `open`: `boolean` - 一覧が開いているか
- `name`、`label` / `help` / `error`、`required` / `disabled` / `invalid`、`size` は、[TextField などと共通](#textfieldtextareaswitchslider)

`lzt-option` は `value` と `disabled` を持ちます。`value` が無ければ、文言が値になります。未選択に戻せるようにするには、`value=""` の選択肢を置きます。

選択肢に無い値を入れると、表示は未選択のままですが、値はそのまま持ち、フォームでも送ります。選択肢を後から読み込んでも、値を入れ直す必要はありません。

**イベント:**

- `input` / `change`: 選んだときに、この順に1回ずつ発火。値は `event.currentTarget.value` で読む
- `openchange`: 利用者の操作で一覧が開閉した後に発火。`event.detail.open`。React のラッパーでは `onOpenChange`

**キーボード操作:**

- `Enter` / `Space` / `↓` / `↑`: 開く
- 開いているとき: `↓` / `↑` / `Home` / `End` と、項目の先頭の文字で移動する。`Enter` / `Space` で選ぶ。`Escape` / `Tab` で選ばずに閉じる

### Combobox

文字を入力して絞り込み、選択肢から1つを選ぶ部品です。選択肢が多いときに使います。10件ほどまでなら [Select](#select) を使います。

```html
<lzt-combobox name="customer" label="取引先" placeholder="会社名で探す" required>
  <lzt-option value="aozora">青空商店</lzt-option>
  <lzt-option value="midori">みどり印刷</lzt-option>
</lzt-combobox>
```

プロパティ・選択肢・イベントは [Select](#select) と同じで、`readonly`(プロパティは `readOnly`)が加わります。次の点が違います。

- 入力した文字を含む選択肢だけを出す。全角と半角、大文字と小文字、ひらがなとカタカナは区別しない
- 一覧に無い文字は値にできない。選ばずに欄を離れるか `Escape` を押すと、選択中の文言に戻る
- 文字をすべて消すと、未選択に戻る。`input` は消したとき、`change` は欄を離れたときに出る
- 文字を入力しただけでは `input` は出ない。`value=""` の選択肢は出さない

**キーボード操作:**

- 文字を入力すると開き、最初の候補が強調される。`↓` / `↑` でも開く
- 開いているとき: `↓` / `↑` / `Home` / `End` で移動し、`Enter` で選ぶ。`Escape` / `Tab` で選ばずに閉じる
- 閉じているとき: `Enter` で、TextField と同じように外側のフォームを送信する

Combobox は [Zag.js](https://zagjs.com/) を使っています。部品ごとに読み込むアプリには、Combobox を使うときだけ入ります。単体のバンドルには、いつも入っています。

### Dialog

後ろの画面を操作させずに、確認や短い入力をしてもらう部品です。どんなときに使うかは [画面の出し方](docs/design/patterns/surfaces.md) と [破壊的な操作](docs/design/patterns/destructive.md) にあります。

```html
<lzt-dialog id="confirm" label="INV-002 を削除しますか?">
  みどり印刷への請求書(48,500円)を削除します。元に戻せません。
  <lzt-button slot="footer">キャンセル</lzt-button>
  <lzt-button slot="footer" variant="solid" tone="danger">請求書を削除</lzt-button>
</lzt-dialog>
```

```js
confirm.open = true
confirm.addEventListener('openchange', event => {
  if (event.target === confirm) { /* 利用者が「×」や Escape で閉じた */ }
})
```

**プロパティ:**

- `open`: `boolean` - 開いているか。`false` にするとすぐに閉じ、開いた元の要素へフォーカスが戻る
- `label`: `string` - 見出し。必ず付ける
- `size`: `'sm' | 'md' | 'lg'` - 幅。24 / 32 / 48rem で、狭い画面では画面に収まる (デフォルト: `'md'`)
- `closedby`(プロパティは `closedBy`): `'closerequest' | 'any' | 'none'` - 利用者が閉じられる方法 (デフォルト: `'closerequest'`)
  - `closerequest`: 右上の「×」、Escape、スマートフォンの戻る操作
  - `any`: それに加えて、背景を押したとき。書きかけの入力があるときは使わない
  - `none`: 利用者は閉じられない。処理を実行している間だけ使う

**slot:**

- (既定): 本文。長いときは、本文だけがスクロールする
- `label`: 見出しに強調などを含むとき
- `footer`: 下に並べるボタン

**イベント:**

- `openchange`: 利用者の操作で閉じた後に発火。`event.detail.open`。アプリが `open` を変えたときは出ない。中の Select の開閉も届くので、`event.target` で見分ける

開いたときのフォーカスは、`autofocus` の付いた要素、本文の最初の操作、`footer` の最初の操作の順に探し、どれも無ければ「×」に移ります。本文のフォームを `footer` のボタンから送信するには、ボタンに `type="submit" form="フォームの id"` を付けます。`<form method="dialog">` では閉じません。

開いている間、後ろのページはスクロールしません。`<html>` のインラインの `overflow` を `hidden` にし、スクロールバーが消えて空く幅は `<html>` の `padding-right` で埋めます。`<body>` だけに `overflow` を指定しているページでは、`<html>` ではなく `<body>` の `overflow` を `hidden` にします。閉じるか、要素を取り除くと、元の指定に戻します。

### Tooltip

ボタンなどに、短い説明を添える部品です。

```html
<lzt-tooltip>
  <lzt-button>下書きを保存</lzt-button>
  <span slot="content">取引先には、まだ送りません</span>
</lzt-tooltip>
```

- (既定の slot): 説明を付ける要素を1つ入れる。フォーカスの当たる要素にする
- `content` の slot: 説明の文言。`<span slot="content">` のように、要素で包む。包まずに書いた文字は、Tooltip ではなく画面に出る。文言が空なら、Tooltip は出ない

ポインターを乗せるか、キーボードでフォーカスすると出ます。Escape か、要素を押すと消えます。説明は、読み上げソフトにも伝わります。

**タッチ操作では出ません。** 読めないと困る内容は、画面に直接書いてください。リンクやボタンも入れられません。アイコンだけのボタンの名前は、Tooltip ではなく `aria-label` で付けます。

### Badge

状態や分類を示す、短い文字です。

```html
<lzt-badge tone="success">支払い済み</lzt-badge>
```

- `tone`: `'neutral' | 'accent' | 'danger' | 'success' | 'warning'` (デフォルト: `'neutral'`)
- `prefix` の slot: 文字の前のアイコン

色だけでは伝わらない人がいるので、必ず文字を入れてください。押せる部品ではありません。

### Icon

図形です。ボタンや入力欄の中でも、文章の中でも使えます。

```html
<lzt-button><lzt-icon slot="prefix" name="plus"></lzt-icon>追加</lzt-button>
<lzt-button variant="ghost" aria-label="閉じる"><lzt-icon slot="prefix" name="x"></lzt-icon></lzt-button>
<lzt-icon name="check" label="支払い済み"></lzt-icon>
```

- `name`: 図形の名前。知らない名前では何も出ず、コンソールに警告が出る
- `label`: 読み上げる名前。無ければ飾りとして扱い、読み上げない。隣に文字があるときと、`aria-label` の付いたボタンの中では付けない

大きさと色は、周りの文字に合わせます。大きく見せるときは `font-size` を付けます。

使える名前: `activity`、`arrow-left`、`arrow-left-to-line`、`arrow-up-down`、`bird`、`bookmark`、`chart-column`、`check`、`chevron-down`、`chevron-right`、`chevron-up`、`copy`、`corner-down-right`、`disc-3`、`divide`、`external-link`、`file`、`folder`、`folder-open`、`folder-plus`、`house`、`magnet`、`mic`、`mic-off`、`minus`、`moon`、`mouse-pointer`、`pause`、`pen-line`、`play`、`plus`、`refresh-cw`、`rotate-ccw`、`rotate-cw`、`save`、`search`、`settings`、`square`、`step-forward`、`sun`、`trash`、`user`、`user-plus`、`users`、`volume-2`、`volume-x`、`vote`、`x`、`zap`

図形は [Lucide](https://lucide.dev/) のもので、部品に含めて配っています。アプリに Lucide を入れる必要はありません。一覧に無い図形は、`<svg slot="prefix" aria-hidden="true">` のように直接置けます。足す基準は [対象範囲](docs/design/scope.md#部品) にあります。

### Card

関係のある内容を、1つのまとまりに見せる面です。

```html
<lzt-card>
  <h3 slot="header">みどり印刷</h3>
  未払いの請求書が2件あります。
  <lzt-button slot="footer" size="sm">請求書を見る</lzt-button>
</lzt-card>
```

- `padding`: `'none' | 'sm' | 'md' | 'lg'` (デフォルト: `'md'`) - 本文の内側の余白。`none` は、画像や図を端まで見せるときに使う
- 高さを揃えたカードの中で、中身を下端まで広げるには、中身を1つの要素で包んで `height: 100%` を付ける
- `header` / `footer` の slot: 見出しと、下に並べるボタン。無ければ場所も取らない。見出しは、画面に合う段階の `<h2>`〜`<h6>` を直接入れる。大きさと太さはどの段階でも同じで、アプリの CSS では変わらない

Card は、読み上げに意味を伝えません。一覧にするときは、`<li>` などで外側を包みます。カードのどこを押しても開けるようにするには、見出しのリンクをアプリの CSS で広げます。カード全体を `<a>` や `<button>` で包むと、中にほかのボタンを置けず、読み上げも長くなります。

```html
<ul>
  <li>
    <lzt-card>
      <h3 slot="header"><a class="cover" href="/invoices/1">INV-001</a></h3>
      みどり印刷
      <lzt-button class="above" slot="footer" size="sm">INV-001 を複製</lzt-button>
    </lzt-card>
  </li>
</ul>

<style>
  .cover::after { content: ''; position: absolute; inset: 0; }
  .above { position: relative; } /* 広げたリンクより手前に出す */
</style>
```

### Table

読むための表です。並べ替え(ソート)、行を押す操作、今の行の表示、見出しの固定ができます。指定すれば、利用者が行の順番を変えられます。

```html
<lzt-table label="論文の一覧" columns="2fr 6rem 8rem" style="height: 30rem">
  <lzt-table-row slot="header">
    <lzt-table-header sort="none">題名</lzt-table-header>
    <lzt-table-header sort="descending" align="end">年</lzt-table-header>
    <lzt-table-header>状態</lzt-table-header>
  </lzt-table-row>

  <lzt-table-row interactive current>
    <lzt-table-header><button type="button">群れの創発</button></lzt-table-header>
    <lzt-table-cell align="end">2024</lzt-table-cell>
    <lzt-table-cell><lzt-badge>読了</lzt-badge></lzt-table-cell>
  </lzt-table-row>
</lzt-table>
```

4つの要素は、`@logta/lzt/wc/table` か `@logta/lzt/react/table`(`Table`・`TableRow`・`TableHeader`・`TableCell`)からまとめて読み込みます。

| 要素 | 名前 | 動き |
| --- | --- | --- |
| `lzt-table` | `label` | 表の名前。画面には出さず、読み上げに使う。必ず付ける |
| | `columns` | 列の幅を左から並べる。長さ(`8rem`)か、残りを分ける比(`2fr`)で書く。比の列は 6rem より狭くならず、収まらなければ表の中で横にスクロールする。無ければ等分 |
| | `reorderable` | 利用者が行の順番を変えられるようにする。動かすと、表から `rowmove` が出る |
| `lzt-table-row` | `slot="header"` | 見出しの行。2行まで書ける |
| | `interactive` | 行の余白を押しても、行の中の最初のリンクかボタンを押したことになる |
| | `current` | 今の行。背景と左端の線で示し、読み上げにも伝える |
| `lzt-table-header` | `sort` | `none` / `ascending` / `descending`。付けると見出しがボタンになる |
| | `colspan` / `rowspan`(プロパティは `colSpan` / `rowSpan`) | 2段の見出しで、列や行をまたぐ |
| `lzt-table-header` / `lzt-table-cell` | `align` | `start`(既定)/ `center` / `end`。`end` では数字の幅をそろえる |

本文の行に置いた `lzt-table-header` は、その行の見出しになります(HTML の `<th scope="row">` と同じ)。行ごとに1つ置くと、読み上げで、どの行のセルかが伝わります。

**ソート:** 見出しを押すと、その見出しから `sortchange` が出ます。`event.detail.sort` は次の向きで、`ascending` のときは `descending`、それ以外は `ascending` です。**部品は行を並べ替えず、`sort` も書き換えません。** アプリが、行の順と `sort` を一緒に変えます。

```tsx
<TableHeader sort={by === 'year' ? sort : 'none'} onSortChange={event => { setBy('year'); setSort(event.detail.sort) }}>年</TableHeader>
```

**行を押す操作:** 行そのものはボタンになりません。キーボードと読み上げのために、行の中にリンクかボタンを必ず置きます。行の中のほかの操作を押したとき、文字を選択したとき、修飾キーを押しているときは何もしません。

**行の順番を変える:** `reorderable` を付けると、本文の行の先頭に、つかむためのボタン(⠿)の列が出ます。この列は `columns` に書きません。ボタンをつかんで動かすか、押して「先頭へ」「上へ」「下へ」「末尾へ」を選びます。キーボードでも同じように使えます。

動かし終えると、表から `rowmove` が1回出ます。`event.detail.from` は元の位置、`event.detail.to` は動かす行を除いた並びでの新しい位置で、どちらも見出しを除いて 0 から数えます。**部品は行を動かさないので、アプリが並べ替えます。** 順番の保存もアプリがします。

```tsx
<Table
  label="読む順番"
  columns="2fr 8rem"
  reorderable
  onRowMove={({ detail: { from, to } }) => setPapers(papers => papers.toSpliced(from, 1).toSpliced(to, 0, papers[from]))}
>
  {papers.map(paper => <TableRow key={paper.id}>…</TableRow>)}
</Table>
```

- 行の `key` は、並びの番号ではなく行の id にします。番号にすると、動かした後に、別の行へフォーカスが移ります。Solid では `<For>` を使えば足ります
- 位置は、表に置いた行の中で数えます。絞り込みやページ分けで一部の行だけを出しているときは、アプリが全体での位置に直します
- ボタンの名前には、行の見出しか、最初のセルの文字が入ります(「群れの創発 を移動」)
- 見出しの `sort` が `ascending` か `descending` の間は、ボタンが消えます。列の幅は変わりません
- 動かしている途中で行が増減すると、取り消されます
- 親子関係の変更、別の表への移動、複数の行をまとめた移動、動かせない行の指定はありません

**狭い画面で列を減らす:** 減らす列のセルを、見出しと本文のすべての行で隠します。`hidden` を付けても、アプリの CSS で `display: none` にしても構いません。表は、隠れた列を幅の計算から外し、残りの列で場所を分けます。`columns` は書き換えません。

```html
<lzt-table-header class="wide-only" align="end">年</lzt-table-header>
…
<lzt-table-cell class="wide-only" align="end">2024</lzt-table-cell>
```

```css
.wide-only {
  display: none;
}

@media (min-width: 48rem) {
  .wide-only {
    display: block;
  }
}
```

- どの列が隠れているかは、最初の行(見出しがあれば、その1行目)のセルで決めます。ほかの行の同じ列のセルも、アプリが隠します
- 2段の見出しで、列をまたぐ見出しを隠すと、またいでいた列がすべて外れます。下の段の見出しも隠します
- 隠した列の内容が要るときは、残す列のセルの中に、狭い画面のときだけ出します

**高さ:** `height` か `max-height` を決めると、表の中でスクロールし、見出しが上に残ります。決めなければ行の数だけ伸び、ページをスクロールしても見出しは残りません。

画面の外の行は、ブラウザが描画を省きます。ページ内検索は、すべての行に届きます。1,000行くらいまでを目安にし、それより多いときはページを分けてください。空のときの表示、絞り込み、行の選択、列幅の変更はありません。

### Tabs

同じ場所の中身を切り替えるタブの並びです。

```html
<lzt-tabs label="開いているファイル" value="index.html">
  <lzt-tab value="index.html" closable>index.html</lzt-tab>
  <lzt-tab value="slides.css" closable>slides.css</lzt-tab>
</lzt-tabs>
```

`lzt-tabs` と `lzt-tab` は、`@logta/lzt/wc/tabs` か `@logta/lzt/react/tabs`(`Tabs`・`Tab`)からまとめて読み込みます。

| 要素 | 名前 | 動き |
| --- | --- | --- |
| `lzt-tabs` | `label` | 並びの名前。画面には出さず、読み上げに使う。必ず付ける |
| | `value` | 選んでいるタブの値 |
| `lzt-tab` | `value` | このタブを表す値 |
| | `closable` | 利用者が閉じられるようにする。「×」が出る |

**イベント(`lzt-tabs` から出る):**

- `change`: 利用者がタブを選んだときに発火。値は `event.currentTarget.value`
- `tabclose`: 「×」か中ボタンを押すか、Delete キーを押したときに発火。`event.detail.value`。**部品はタブを取り除かず、`value` も変えないので、アプリが両方を変えます**

`hidden` を付けたタブは、キーボードの移動で飛ばします。

中身は部品に含みません。アプリが `value` に合わせて出し、`role="tabpanel"` と `aria-labelledby`(タブの `id`)を付けます。収まらないタブは横にスクロールし、選んだタブが見える位置まで動きます。

**キーボード操作:** `←` / `→` / `Home` / `End` で移動し、移動した先を選びます。Delete で閉じます。

### Tree

入れ子の一覧です。フォルダーとファイルのように、開閉しながらたどるものに使います。

```html
<lzt-tree label="ファイル">
  <lzt-tree-item value="styles" label="styles" expandable open>
    <lzt-tree-item value="styles/slides.css" label="slides.css" current></lzt-tree-item>
  </lzt-tree-item>
  <lzt-tree-item value="index.html" label="index.html"></lzt-tree-item>
</lzt-tree>
```

`lzt-tree` と `lzt-tree-item` は、`@logta/lzt/wc/tree` か `@logta/lzt/react/tree`(`Tree`・`TreeItem`)からまとめて読み込みます。

| 要素 | 名前 | 動き |
| --- | --- | --- |
| `lzt-tree` | `label` | 一覧の名前。画面には出さず、読み上げに使う。必ず付ける |
| `lzt-tree-item` | `value` | この項目を表す値 |
| | `label` | 項目の文言 |
| | `expandable` | 子を持てる。押すと開閉する。子を後から読み込むときは、子が無いうちから付ける |
| | `open` | 子を見せているか |
| | `current` | 今の項目。背景と左端の線で示し、読み上げにも伝える。部品は書き換えない |
| | `prefix` の slot | 文言の前のアイコン |

**イベント:**

- `itempress`: 開閉しない項目を押したときに、`lzt-tree` から発火。`event.detail.value`。今の項目を押しても出る
- `openchange`: 利用者が開閉した後に、その項目から発火。`event.detail.open`。外側の項目と `lzt-tree` にも届くので、どの項目かは `event.target` で見分ける

**キーボード操作:** `↑` / `↓` / `Home` / `End` で移動し、`→` で開くか子へ、`←` で閉じるか親へ移ります。Enter / Space で押し、文字を打つとその文字で始まる項目へ移ります。

絞り込みなどで見せない項目には `hidden` を付けます。中の項目ごと消え、キーボードの移動でも飛ばします。

複数の選択、項目の移動、項目の中のボタンはありません。

### Split

2つの領域に分け、境目を動かせるようにします。

```html
<lzt-split label="ファイル一覧の幅" value="25" min="10" max="60" style="height: 30rem">
  <div slot="start">一覧</div>
  <div slot="end">本文</div>
</lzt-split>
```

- `label`: 境目の名前。`start` の何の大きさが変わるかを書く。画面には出さず、読み上げに使う。必ず付ける
- `orientation`: `'horizontal' | 'vertical'` - 領域を並べる向き。左右か上下 (デフォルト: `'horizontal'`)
- `value` / `min` / `max`: `start` の大きさと、その下限・上限。全体に対する百分率 (デフォルト: `50` / `10` / `90`)
- `start` / `end` の slot: 領域の中身を1つずつ入れる。中身は領域いっぱいに広がる。スクロールさせるには、中身に `overflow: auto` を付ける
- `input` は動かしている間、`change` は動かし終えたときに発火。値は `event.currentTarget.value`。中に置いた入力欄・Tabs・入れ子の Split の `input` と `change` も届くので、大きさを保存するときなどは `event.target === event.currentTarget` で見分ける

高さは置いた場所いっぱいに広がるので、`lzt-split` か親の高さを決めます。3つ以上に分けるときは入れ子にします。大きさの保存はアプリがします。

境目は、ドラッグのほかに、押すと出る「最小」「小さく」「大きく」「最大」のボタンでも動かせます。「小さく」「大きく」は 5% ずつです。キーボードでは、境目にフォーカスして、矢印キーで 2% ずつ、Home / End で端まで動かせます。

### TextField・Textarea・Switch・Slider

1行の入力欄、複数行の入力欄、入と切を切り替えるスイッチ、範囲の中から値を選ぶスライダーです。どれもフォームの送信・リセット・検証に参加します。

```html
<form>
  <lzt-text-field name="to" label="宛先" help="会社名でも探せます" required></lzt-text-field>
  <lzt-text-field name="price" label="単価" type="number" min="0">
    <span slot="suffix">円</span>
  </lzt-text-field>
  <lzt-textarea name="note" label="備考" rows="5"></lzt-textarea>
  <lzt-switch name="notify" label="通知を受け取る" checked></lzt-switch>
  <lzt-slider name="rate" label="値引き率" max="50" step="5" value="10">
    <span slot="suffix">%</span>
  </lzt-slider>
</form>
```

**共通のプロパティ:**

- `name`: `string` - フォームでの名前
- `label` / `help` / `error`: `string` - 見出し・補足・エラー文。リンクなどを含めるときは、同じ名前の slot を使う
- `required` / `disabled` / `invalid`: `boolean` (デフォルト: `false`)。Slider には必ず値があるので、`required` を付けても何も起きない
- `size`: `'sm' | 'md' | 'lg'` (デフォルト: `'md'`)

**部品ごとのプロパティ:**

- TextField と Textarea: `value`、`placeholder`、`readonly`(プロパティは `readOnly`)、`minlength` / `maxlength`(`minLength` / `maxLength`)、`autocomplete`、`inputmode`
- TextField: `type`(`text` / `email` / `password` / `search` / `tel` / `url` / `number`)、`min` / `max` / `step`、`pattern`。`prefix` / `suffix` の slot に単位やアイコンを置ける
- Textarea: `rows` (デフォルト: `3`)
- Switch: `checked`、`value`(入のときに送る値。デフォルト: `'on'`)
- Slider: `value`(無ければ範囲の中央)、`min` / `max` / `step`(デフォルト: `0` / `100` / `1`)。範囲や段階から外れた値は、ネイティブと同じく近い値に直す

**Slider の値の見せ方:**

今の値は、見出しの右に出ます。単位は `suffix` の slot に入れます。計算や桁の調整が要るときは、`format` に関数を渡します(プロパティのみ)。どちらも読み上げに伝わり、フォームで送る値は変わりません。

```js
slider.format = value => `${(value * 100).toFixed(1)}%` // 0.95 を 95.0% と見せる
```

矢印・PageUp / PageDown・Home / End で動きます。値は文字列なので、計算には `Number(event.currentTarget.value)` を使います。つまみが2つの、範囲を選ぶ Slider はありません。最小と最大の TextField を並べてください。

**イベント:**

- `input`: 値を変えている途中に発火
- `change`: 値が確定したときに発火

どちらもネイティブと同じ `Event` で、値は `event.currentTarget.value`(Switch は `checked`)で読みます。React のラッパーの `onChange` も、入力のたびではなく確定したときに呼ばれます。入力のたびに受け取るには `onInput` を使います。

**カーソルと選択範囲(TextField と Textarea):**

`selectionStart` / `selectionEnd` / `selectionDirection`、`setSelectionRange()`、`select()` を、ネイティブの入力欄と同じように要素から使えます。属性はありません。React と Solid では `ref` で要素を受け取って呼びます。

```js
const at = field.selectionStart
field.value = field.value.slice(0, at) + '、' + field.value.slice(field.selectionEnd)
field.setSelectionRange(at + 1, at + 1)
```

`type` が `email` や `number` のときに使えないことも、ネイティブと同じです。値を書き換えるとカーソルは末尾へ移り、同じ値を入れ直しただけなら動きません。

**エラーの表示:**

- `required` や `type` などの検証に失敗すると、値を確定したときか送信しようとしたときにエラーを出し、直るとすぐに消します。文言は `error`、無ければブラウザの文言です
- サーバーの返答など、アプリが調べた誤りは `invalid` と `error` の両方を指定します。`error` だけでは表示しません。`invalid` は送信を止めず、入力やリセットでも消えないので、アプリが戻します

**フォームの動き:**

- フォームの外に置くときは、`form` にフォームの `id` を書きます
- リセットすると、`value`(Switch は `checked`)属性の値に戻ります。属性が無ければ空(Switch は切、Slider は範囲の中央)になります。React のラッパーは値をプロパティで渡すので、属性が無いときと同じです
- TextField で Enter を押すと、フォームの送信ボタンを押したのと同じ動きをします。`lzt-button type="submit"` も送信ボタンとして扱います。送信ボタンが無効なら送信しません。日本語の変換を確定する Enter では送信しません
- 外側の `<label>` とホストの `aria-label` でも名前が付きます。`label` があれば、そちらを優先します

### Checkbox

選んだかどうかを示す四角です。1つだけでも、同じ `name` でいくつか並べても使えます。

```html
<lzt-checkbox name="agree" label="利用規約に同意する" required></lzt-checkbox>

<fieldset>
  <legend>知らせる相手</legend>
  <lzt-checkbox name="notify" value="accounting" label="経理" checked></lzt-checkbox>
  <lzt-checkbox name="notify" value="sales" label="営業"></lzt-checkbox>
</fieldset>
```

- `checked`、`value`(選んでいるときに送る値。デフォルト: `'on'`)
- `indeterminate`: 一部だけ選んでいることを横線で見せる。`checked` より優先して見える。フォームでは送らず、押すと `false` になる
- `name`、`label` / `help` / `error`、`required` / `disabled` / `invalid`、`size`、イベント、フォームの動きは、[Switch などと共通](#textfieldtextareaswitchslider)

選んだ値は、`new FormData(form).getAll('notify')` のように、選んだ数だけ受け取れます。

**Switch との使い分け:** 押すとすぐに反映する設定は Switch、送信して確定する選択と、いくつかを選ぶ並びは Checkbox にします。

並びの見出し、「1つ以上選ぶ」の検証、「すべて選ぶ」と各項目の連動は、部品には含みません。連動は、`change` を受け取って `checked` と `indeterminate` を書き換えます。

## テーマ(色と書体を変える)

色と書体は `--lzt-color-*` と `--lzt-font-body` で変えられます。`:root` か、任意の祖先要素で指定してください。指定が無ければ、既定の見た目になります。高さ・余白・角丸は変えられません。

```css
:root {
  --lzt-color-accent: #7c3aed;
  --lzt-color-on-accent: #ffffff;
  --lzt-font-body: 'Noto Sans JP', sans-serif;
}
```

部品の色は OS の light / dark の設定に従います。`data-lzt-theme` で、ページ全体や一部だけを固定できます。

```html
<html data-lzt-theme="light">
```

**light の画面しか無いアプリでは、この指定を付けてください。** 付けないと、OS が dark のとき、明るい画面に暗い部品が出ます。テーマごとに色を変える方法は [light / dark](docs/design/tokens.md#light--dark) と [上書きの仕方](docs/design/tokens.md#上書きの仕方) にあります。

色を変えた場合、コントラストはアプリ側で確認してください。ホバー時の色は指定した色に文字色(`fg`)を混ぜて作るので、ホバー時の比も確認してください。トークンの一覧と、組み合わせる文字色・背景色は [デザイントークン](docs/design/tokens.md) にあります。

アプリの画面でも同じ値を使うには、`@logta/lzt/tokens.css` を読み込みます。余白や角丸も `var(--lzt-space-lg)` のように参照できます。TypeScript からは `@logta/lzt/tokens` で名前と値を読めます。Tailwind v4 には `@logta/lzt/tailwind.css`、Panda CSS には `@logta/lzt/panda-preset` があります([使い方](docs/design/tokens.md#tailwind-v4-で使う))。

## アーキテクチャ

### 振る舞い

キーボード操作・フォーカス・フォーム連携は、ネイティブの要素を Shadow DOM の中に置いて作ります。ネイティブに無いものだけを、部品の中の小さな処理で補います。部品ごとの土台と理由は [ADR 0001](docs/adr/0001-behavior.md) にあります。

### BaseElement

すべてのコンポーネントは`BaseElement`ベースクラスを継承しています。このクラスは共通のベーススタイルをShadow DOMに注入し、CSS Custom Propertiesを使用したテーマシステムを提供します。

```typescript
import { BaseElement } from './base-element.js'

@customElement('my-component')
export class MyComponent extends BaseElement {
  // ベーススタイルとCSS変数が利用可能
}
```

## Reactでの使用

Reactアプリケーションで使用する場合は、以下のようにインポートします：

```tsx
import '@logta/lzt/wc/button'

function App() {
  const handleClick = () => {
    console.log('Button clicked!')
  }

  return (
    <div>
      <lzt-button variant="solid" tone="accent" onClick={handleClick}>
        Click me
      </lzt-button>
    </div>
  )
}
```

## 技術スタック

- **Lit**: Web Componentsフレームワーク
- **TypeScript**: 型安全性
- **CSS Custom Properties**: テーマとスタイリング
- **Vite**: ビルドツール
- **pnpm**: パッケージマネージャー
- **mise**: 開発環境管理ツール
- **Docker**: コンテナ化された開発環境

## 主な特徴

- **アクセシビリティ**: WAI-ARIAのパターンに沿ったロールとキーボード操作
- **フレームワーク非依存**: Web Components標準に基づく
- **型安全**: TypeScriptによる完全な型サポート
- **柔軟なスタイリング**: CSS Custom Propertiesによるカスタマイズ可能なテーマシステム

## ライセンス

[MITNC-1.1(MIT + No Capture License)](LICENSE)。MIT に近い条件で、商用を含めて使えます。ただし、ライセンスの定める AI 企業などには許諾しません。OSI の定義するオープンソースではありません。

Icon の図形は Lucide のもので、[ISC と MIT](https://github.com/lucide-icons/lucide/blob/main/LICENSE) です。配布物に含めたほかのコードと合わせて、`dist/*/third-party-licenses.md` に著作権表示があります。

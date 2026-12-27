# LZT UI

Litで構築されたUIコンポーネントライブラリ

WAI-ARIAのパターンに沿ったWeb Componentsを提供します。

## プロジェクト構成

このプロジェクトはpnpm workspaceを使用したモノレポ構成になっています：

- `packages/lit-components`: Litで開発されたWeb Componentsライブラリ
- `packages/react-demo`: ReactでLitコンポーネントを使用するデモアプリケーション

## セットアップ

### 前提条件

以下のいずれかの環境が必要です：

**オプション1: mise を使用（推奨）**
- [mise](https://mise.jdx.dev/) がインストールされていること
- mise.tomlで以下が自動的にインストールされます：
  - Node.js 26.15.1
  - pnpm 12.28.0
  - Go (latest)

**オプション2: ローカル環境**
- Node.js 26.15.1
- pnpm 12.28.0
- Go (latest) - demo-goを実行する場合のみ

**オプション3: Docker**
- Docker と Docker Compose

### mise を使用したセットアップ（推奨）

```bash
# miseで依存関係を自動インストール
mise install

# プロジェクトの依存関係をインストール
mise run install

# 開発サーバーを起動
mise run dev

# Storybookを起動
mise run storybook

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

Docker Composeは以下の3つのサービスを提供します：

1. **builder**: Litコンポーネントをビルド
2. **react-demo**: React demoアプリケーション
3. **demo-go**: Go demoアプリケーション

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

```bash
# Litコンポーネントの開発サーバーを起動
pnpm dev

# または
cd packages/lit-components
pnpm dev
```

http://localhost:5173 でLitコンポーネントのデモページが表示されます。

#### Storybookでコンポーネントを確認

```bash
# Storybookを起動
pnpm storybook

# または
cd packages/lit-components
pnpm storybook
```

http://localhost:6006 でStorybookが表示されます。

Storybookでは以下が確認できます：
- 各コンポーネントの様々なバリエーション
- インタラクティブなプロパティ制御
- コンポーネントのドキュメント
- 使用例とサンプルコード

#### React環境でのテスト

```bash
# React demoアプリケーションを起動
pnpm dev:react

# または
cd packages/react-demo
pnpm dev
```

http://localhost:5173 でReactアプリケーションが表示されます。

### Docker環境での開発

Docker環境では以下の3つのサービスを利用できます：

#### React demoの起動

```bash
# React demoアプリケーションを起動
docker-compose up react-demo

# バックグラウンドで実行
docker-compose up -d react-demo
```

http://localhost:5173 でReactアプリケーションにアクセスできます。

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

### 1. Vanilla JavaScript / HTML (Web Components)

```html
<!DOCTYPE html>
<html>
  <head>
    <script type="module">
      import '@lzt/lit-components/wc';
    </script>
  </head>
  <body>
    <lzt-button variant="primary">Click me</lzt-button>

    <lzt-dropdown label="Select an option">
      <lzt-dropdown-item value="1">Option 1</lzt-dropdown-item>
      <lzt-dropdown-item value="2">Option 2</lzt-dropdown-item>
    </lzt-dropdown>
  </body>
</html>
```

### 2. React (Reactラッパーを使用)

```tsx
import { LztButtonReact, LztDropdownReact, LztDropdownItemReact } from '@lzt/lit-components/react';

function App() {
  const handleClick = () => {
    console.log('Button clicked!');
  };

  const handleChange = (e: CustomEvent) => {
    console.log('Selected:', e.detail.value);
  };

  return (
    <div>
      <LztButtonReact
        variant="primary"
        size="medium"
        onButtonClick={handleClick}
      >
        Click me
      </LztButtonReact>

      <LztDropdownReact
        label="Select an option"
        onChange={handleChange}
      >
        <LztDropdownItemReact value="1">Option 1</LztDropdownItemReact>
        <LztDropdownItemReact value="2">Option 2</LztDropdownItemReact>
      </LztDropdownReact>
    </div>
  );
}
```

### 3. React (Web Componentsを直接使用)

```tsx
import '@lzt/lit-components/wc';

function App() {
  return (
    <div>
      <lzt-button variant="primary">Click me</lzt-button>

      <lzt-dropdown label="Select an option">
        <lzt-dropdown-item value="1">Option 1</lzt-dropdown-item>
        <lzt-dropdown-item value="2">Option 2</lzt-dropdown-item>
      </lzt-dropdown>
    </div>
  );
}
```

### 4. Golang (SSR) / html/template

```html
<!DOCTYPE html>
<html>
  <head>
    <!-- IIFEバンドルを使用 -->
    <script src="/static/lzt-components.iife.js"></script>
  </head>
  <body>
    <lzt-button variant="primary">Click me</lzt-button>

    <lzt-dropdown label="Select an option">
      <lzt-dropdown-item value="1">Option 1</lzt-dropdown-item>
      <lzt-dropdown-item value="2">Option 2</lzt-dropdown-item>
    </lzt-dropdown>
  </body>
</html>
```

## デザイン原則

画面と部品の良し悪しを決める基準は [デザイン原則と設計方針](docs/design/principles.md) にあります。

## コンポーネント

### Button

様々なバリエーションのボタンコンポーネント

**使用例:**

```html
<lzt-button>Default</lzt-button>
<lzt-button variant="primary">Primary</lzt-button>
<lzt-button variant="secondary">Secondary</lzt-button>
<lzt-button variant="danger">Danger</lzt-button>
<lzt-button disabled>Disabled</lzt-button>
```

**プロパティ:**

- `label`: `string` - ボタンのラベル (デフォルト: `'Button'`)
- `variant`: `'default' | 'primary' | 'secondary' | 'success' | 'danger'` (デフォルト: `'default'`)
- `size`: `'small' | 'medium' | 'large'` (デフォルト: `'medium'`)
- `disabled`: `boolean` (デフォルト: `false`)
- `type`: `'button' | 'submit' | 'reset'` (デフォルト: `'button'`)

**イベント:**

- `button-click`: ボタンがクリックされたときに発火

### Dropdown

選択肢から1つを選ぶドロップダウンコンポーネント。WAI-ARIAのlistboxパターン（`listbox` / `option`）に沿っています

**使用例:**

```html
<lzt-dropdown label="Select an option">
  <lzt-dropdown-item value="option1">Option 1</lzt-dropdown-item>
  <lzt-dropdown-item value="option2">Option 2</lzt-dropdown-item>
  <lzt-dropdown-item value="option3">Option 3</lzt-dropdown-item>
</lzt-dropdown>
```

**プロパティ:**

- `label`: `string` - 未選択時に表示されるラベル (デフォルト: `'Select...'`)
- `value`: `string` - 選択された値

**イベント:**

- `change`: 選択が変更されたときに発火
  - `detail.value`: 新しい値
  - `detail.previousValue`: 前の値
  - `detail.label`: 選択されたアイテムのラベル

**キーボード操作:**

- `Enter` / `Space`: 開く。開いているときは、フォーカス中の選択肢を選ぶ
- `↓` / `↑`: 開く。開いているときは、選択肢を移動する
- `Home` / `End`: 最初 / 最後の選択肢へ移動する
- `Escape`: 選ばずに閉じ、フォーカスをボタンへ戻す
- `Tab`: 選ばずに閉じ、次の要素へ移動する

## アーキテクチャ

### BaseElement

すべてのコンポーネントは`BaseElement`ベースクラスを継承しています。このクラスは共通のベーススタイルをShadow DOMに注入し、CSS Custom Propertiesを使用したテーマシステムを提供します。

```typescript
import { BaseElement } from './base-element.js'

@customElement('my-component')
export class MyComponent extends BaseElement {
  // ベーススタイルとCSS変数が利用可能
}
```

### トークン

部品の寸法と色は、`--lzt-` で始まる CSS 変数で決まります。

| 種類 | アプリからの使い方 |
| --- | --- |
| 寸法 | 参照だけ。値は上書きしない |
| 色 | 上書きできる |

#### 寸法

アプリの画面を部品に揃えるときは、`tokens.css` を読み込んで参照します。

```css
@import '@lzt/lit-components/tokens.css';

.form {
  display: flex;
  gap: var(--lzt-space-4);
}
```

- 余白: `--lzt-space-1`・`1-5`・`2`・`3`・`4`・`6`
- 角丸: `--lzt-radius-md`
- 操作部品(サイズは `sm`・`md`・`lg`): `--lzt-control-padding-x-*`・`--lzt-control-padding-y-*`・`--lzt-control-font-size-*`・`--lzt-control-min-height-*`
- 操作部品の行の高さ: `--lzt-control-line-height`

`:root` で値を変えても、部品には反映されません。`lzt-button { --lzt-space-4: ... }` のように部品へ直接指定すると変わりますが、対応していない使い方です。

#### 色

`:root` や、ページの一部の範囲で上書きします。

```css
:root {
  --lzt-color-primary: #7c3aed;
  --lzt-color-primary-hover: #6d28d9;
}
```

dark でも色を変えるときは、dark 用の範囲で値を定義し直します。

```css
:root {
  color-scheme: light dark;
  --lzt-color-surface: #ffffff;
}

@media (prefers-color-scheme: dark) {
  :root {
    --lzt-color-surface: #18181b;
  }
}
```

`--lzt-color-surface: light-dark(#ffffff, #18181b)` のようには書かないでください。アプリのビルド(Vite の既定の設定など)が `light-dark()` を変換し、部品の背景が透明になることがあります。使う場合は、アプリの Vite の設定で `build.cssTarget` を [対応ブラウザ](#対応ブラウザ) の版以上にします。

既定の色の組み合わせは WCAG 2.2 AA を満たします。色を変えたときは、文字と背景のコントラストをアプリ側で確かめてください。

| `--lzt-color-` に続く名前 | light | dark |
| --- | --- | --- |
| `primary` | `#2563eb` | 同じ |
| `primary-hover` | `#1d4ed8` | 同じ |
| `on-primary` | `#ffffff` | 同じ |
| `neutral` | `#e5e7eb` | `#374151` |
| `neutral-hover` | `#d1d5db` | `#4b5563` |
| `on-neutral` | `#1f2937` | `#f9fafb` |
| `neutral-strong` | `#4b5563` | `#6b7280` |
| `neutral-strong-hover` | `#374151` | `#4b5563` |
| `on-neutral-strong` | `#ffffff` | 同じ |
| `success` | `#15803d` | 同じ |
| `success-hover` | `#166534` | 同じ |
| `on-success` | `#ffffff` | 同じ |
| `danger` | `#dc2626` | 同じ |
| `danger-hover` | `#b91c1c` | 同じ |
| `on-danger` | `#ffffff` | 同じ |
| `surface` | `#ffffff` | `#111827` |
| `surface-hover` | `#f3f4f6` | `#1f2937` |
| `surface-selected` | `#eff6ff` | `#172554` |
| `text` | `#111827` | `#f9fafb` |
| `text-selected` | `#2563eb` | `#60a5fa` |
| `border` | `#6b7280` | 同じ |
| `border-hover` | `#374151` | `#9ca3af` |
| `focus` | `#2563eb` | `#60a5fa` |

色の既定値は部品の中にあり、`tokens.css` には入っていません。アプリのビルドが `light-dark()` を変換し、部品の色が消えることがあるためです。部品と同じ色を画面でも使うときは、上の例のようにアプリで値を定義し、両方から参照します。

#### dark

CSS の `color-scheme` に従います。何も指定しなければ light です。

```css
:root {
  color-scheme: light dark; /* OS の設定に従う。dark だけなら dark */
}
```

#### 以前の変数からの移行

| 以前 | 移行先 |
| --- | --- |
| `--spacing-N` | `--lzt-space-N` |
| `--radius-md` | `--lzt-radius-md` |
| `--color-blue-600` などの色名 | 上の表の用途別の名前 |

### 対応ブラウザ

Chrome 123・Edge 123・Firefox 120・Safari 17.5 以降です。色の既定値に `light-dark()` を使っているためです。

## Reactでの使用

Reactアプリケーションで使用する場合は、以下のようにインポートします：

```tsx
import '@lzt/lit-components'

function App() {
  const handleClick = () => {
    console.log('Button clicked!')
  }

  return (
    <div>
      <lzt-button variant="primary" onClick={handleClick}>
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
- **Tailwind CSS**: コンポーネントのスタイリング（ビルド時に Shadow DOM へ埋め込む）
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

MIT

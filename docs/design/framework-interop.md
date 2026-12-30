# Solid 1.9 / Solid 2 / React 19 でのプロパティとイベントの受け渡し

[#53](https://github.com/Logta/lzt/issues/53) の検証結果です。API とイベントの規約([#54](https://github.com/Logta/lzt/issues/54))の根拠にします。規約そのものは、ここでは決めていません。

検証した時点の記録です。例に出てくる `button-click` と `lzt-dropdown` は、0.2.0 で消しました。

## 対象

| | 版 |
| --- | --- |
| ライブラリ | `main` の `80023d0` を `pnpm pack` したもの |
| Solid 1.9 | `solid-js` 1.9.21、`vite-plugin-solid` 2.11.17 |
| Solid 2 | `solid-js` / `@solidjs/web` 2.0.6、`@solidjs/vite-plugin` 3.0.1 |
| React 19 | `react` / `react-dom` 19.3.1、`@lit/react` 1.0.8 |
| 共通 | Vite 8.4.6(本番ビルド)、TypeScript 7.1.2、Chromium(Playwright 1.66.1) |

## 分かったこと

- 3つの版で同じ書き方になるイベントハンドラーは、試した中では `onClick`・`onInput`・`onChange` だけです。ただし React の `onInput`・`onChange` は合成イベントで、`e.detail` がありません。
- 独自イベントは、版ごとに書き方を変えれば宣言的に受けられます。ただし**大文字を含むイベント名は、Solid 2 では宣言的に受けられません**。
- **Solid 2 は、`prop:` を付けない値を属性で渡します。** 配列やオブジェクトは文字列になります。
- フォーム連携の部品は、書き方によって `name` が属性にならず、フォームの値に含まれません(React 19 と Solid 1.9)。`name` を属性に反映するプロパティを持つ要素は、試したすべての書き方で含まれました。

## イベント

### 要素が `dispatchEvent` した名前と、受け取れた書き方

| イベント名 | Solid 1.9 | Solid 2 | React 19 |
| --- | --- | --- | --- |
| `click` | `onClick` `onclick` `on:click` | `onClick` | `onClick` `onclick` |
| `input` | `onInput` | `onInput` | `onInput`(合成) |
| `change` | `onChange` `onchange` `on:change` | `onChange` | `onChange`(合成) `onchange` |
| `openchange` | `onopenchange` `onopenChange` `onOpenchange` `onOpenChange` `on:openchange` | `onOpenchange` `onOpenChange` | `onopenchange` |
| `open-change` | `onopen-change` `onOpen-change` `on:open-change` | `onOpen-change` | `onopen-change` |
| `openChange` | `on:openChange` | なし(`ref` を使う) | `onopenChange` |

表にあるのは試した書き方だけです。試したのは `onClick` `onChange` `onInput` `onclick` `onchange` `onopenchange` `onOpenchange` `onOpenChange` `onopenChange` `onopen-change` `onOpen-change` `on:click` `on:change` `on:openchange` `on:open-change` `on:openChange` です。

### 版ごとの規則

| 版 | イベント名の決まり方 |
| --- | --- |
| Solid 1.9 | `on` の後ろを小文字にした名前。`on:名前` は書いたとおり |
| Solid 2 | `on` の次が大文字のときだけイベントになり、後ろを小文字にした名前を使う。`onopenchange` は属性になる。`on:` はコンパイルエラーで、spread で渡しても届かない |
| React 19 | `on` の後ろを、大文字と小文字もそのまま使う(`onOpenChange` は `OpenChange` を待ち受ける)。`onClick` などの React が持つ名前は合成イベント |

- 直接の指定と spread で、結果は同じでした(Solid 2 の `on:` を直接書くとコンパイルエラーになる点を除く)。
- 要素の定義が描画より後でも、結果は同じでした。
- `ref` で `addEventListener` する方法は、3つの版ですべての名前を受け取れました。
- バブルしないイベントは、`onClick`・`onInput`(3つの版)、Solid 1.9 の `onclick`、React の `onChange` では届きません。
- React の合成イベントでは、`e.nativeEvent.detail` で値を読めます。

### 今の部品のイベント

| イベント | Solid 1.9 | Solid 2 | React 19 |
| --- | --- | --- | --- |
| `lzt-button` の `button-click` | `on:button-click` `onbutton-click` `onButton-click` | `onButton-click` | `onbutton-click`、ラッパーの `onButtonClick` |
| `lzt-dropdown` の `change`(`detail.value` を読める) | `onChange` `onchange` `on:change` | `onChange` | `onchange`、ラッパーの `onChange` |

素の要素に `onButtonClick` と書いても、どの版でも `button-click` は届きません。

## props

| 渡し方 | Solid 1.9 | Solid 2 | React 19 |
| --- | --- | --- | --- |
| 式で渡す値(要素にプロパティがある) | プロパティ | 属性(配列は `"1,2"`、オブジェクトは `"[object Object]"`) | プロパティ |
| 固定の文字列と、値を省いた真偽値(`label="x"` `active`) | 属性 | 属性 | プロパティ |
| 要素にプロパティが無い名前 | プロパティ | 属性 | 属性 |
| `max-length={5}` | `maxLength` プロパティ | `max-length` 属性 | `max-length` 属性 |
| `maxLength={5}` | `maxlength` プロパティ(小文字になる) | `maxlength` 属性 | `maxLength` プロパティ |
| 名前空間の指定 | `prop:` `attr:` `bool:` | `prop:` だけ(`attr:` `bool:` はコンパイルエラー) | 無い(`prop:items` はその名前の属性になる) |
| 要素の定義が描画より後 | 同じ | 同じ | 初回はすべて属性になる。値が変わるとプロパティで渡り、古い属性は残る |

- 値の更新は、3つの版で反映されました。`false` にした真偽値は、属性で渡していた場合は属性が消えます。
- `lzt-dropdown` の `options` は、Solid 1.9 と React 19 では `options={...}` で渡せます。Solid 2 では `prop:options={...}` が必要で、`options={...}` は例外になります([#79](https://github.com/Logta/lzt/issues/79))。[#82](https://github.com/Logta/lzt/pull/82) で修正済みです。Solid 2 では引き続き `prop:options` が必要です。

## 子要素

`lzt-dropdown` の子の `lzt-dropdown-item` の追加・削除・文言の変更は、3つの版で選択肢と表示に反映されました。

## フォーム内の値

フォーム連携(`formAssociated`)を持つ確認用の要素で調べました。

| `name` の書き方と要素 | Solid 1.9 | Solid 2 | React 19 |
| --- | --- | --- | --- |
| `name="x"`(固定)、要素に `name` プロパティが無い | 属性 | 属性 | 属性 |
| `name="x"`(固定)、反映しない `name` プロパティがある | 属性 | 属性 | プロパティ(**含まれない**) |
| `name={式}`、要素に `name` プロパティが無い | プロパティ(**含まれない**) | 属性 | 属性 |
| `name={式}`、反映しない `name` プロパティがある | プロパティ(**含まれない**) | 属性 | プロパティ(**含まれない**) |
| 固定でも式でも、属性に反映する `name` プロパティがある | 含まれる | 含まれる | 含まれる |

- 「含まれない」は、`name` が属性にならず、`FormData` に入らなかった組み合わせです。それ以外は入りました。
- `value={式}` は、3つの版でフォームの値に反映され、更新も追従しました。
- 今の `lzt-dropdown` はフォームに関連付けていないので、どの版でも `FormData` に含まれません([#66](https://github.com/Logta/lzt/issues/66))。`lzt-button` の送信とリセットは、この版では未対応です([#41](https://github.com/Logta/lzt/issues/41))。

## TypeScript の型

検証した時点では、ライブラリは JSX の型を配っていなかった。今は Solid 向けの型と React のラッパーがある([ADR 0004](../adr/0004-framework-types.md))。以下は、そのときの記録。

宣言が無いと3つの版すべてで型エラーになります。

```
Property 'lzt-button' does not exist on type 'JSX.IntrinsicElements'.
```

次の宣言で型が通ることを確かめました。

```ts
// Solid 1.9
import type { JSX } from 'solid-js'
import type { Button } from '@logta/lzt/wc/button'
import type { Dropdown } from '@logta/lzt/wc/dropdown'

declare module 'solid-js' {
  namespace JSX {
    interface IntrinsicElements {
      'lzt-button': JSX.HTMLAttributes<Button> &
        Partial<Pick<Button, 'label' | 'variant' | 'size' | 'disabled' | 'type'>>
      'lzt-dropdown': JSX.HTMLAttributes<Dropdown> & { value?: string; options?: Dropdown['options'] }
    }
    interface CustomEvents { 'button-click': CustomEvent<{ originalEvent: Event }> }
    interface ExplicitProperties { options: Dropdown['options'] }
  }
}
```

```ts
// Solid 2
import type { JSX } from '@solidjs/web'
// 部品の型の import は Solid 1.9 と同じ

declare module '@solidjs/web' {
  namespace JSX {
    interface IntrinsicElements {
      'lzt-button': JSX.HTMLAttributes<Button> &
        Partial<Pick<Button, 'label' | 'variant' | 'size' | 'disabled' | 'type'>> &
        { 'onButton-click'?: (e: CustomEvent) => void }
      'lzt-dropdown': JSX.HTMLAttributes<Dropdown> & { value?: string }
    }
    interface ExplicitProperties { options: Dropdown['options'] }
  }
}
```

```ts
// React 19
import type { DetailedHTMLProps, HTMLAttributes } from 'react'
// 部品の型の import は Solid 1.9 と同じ

type El<T> = DetailedHTMLProps<HTMLAttributes<T>, T>

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'lzt-button': El<Button> &
        Partial<Pick<Button, 'label' | 'variant' | 'size' | 'disabled' | 'type'>> &
        { 'onbutton-click'?: (e: CustomEvent) => void }
      'lzt-dropdown': El<Dropdown> & {
        value?: string
        options?: Dropdown['options']
        onchange?: (e: CustomEvent<{ value: string }>) => void
      }
    }
  }
}
```

- `onChange`(Solid 1.9 の `on:change` も)はネイティブの `change` の型なので、`CustomEvent` を受ける関数を渡すと型エラーになります。
- ハイフンを含む属性名は、TypeScript が検査しません。Solid 2 の `on:button-click` は型検査を通っても、ビルドで失敗します。
- React のラッパーの `Button` に `className` を渡すと型エラーになります([#69](https://github.com/Logta/lzt/issues/69) で修正済み)。

## ライブラリ側で見つかった不具合

どちらも修正済み。検証した時点の記録で、まとめた入口の `/wc` は、その後に無くした。

- `@logta/lzt/wc` と `@logta/lzt/react/*` を両方 import すると、要素の二重登録で例外になります([#78](https://github.com/Logta/lzt/issues/78))。この検証の React アプリは、`react` の入口だけを使っています。[#83](https://github.com/Logta/lzt/pull/83) で修正済みです。
- `options` 属性が JSON の配列でないと、`lzt-dropdown` が描画されません([#79](https://github.com/Logta/lzt/issues/79))。[#82](https://github.com/Logta/lzt/pull/82) で修正済みです。

## CI で確かめていること

ビルドしたパッケージを Solid 1.9 と 2 のアプリから使い、次が届くことを確かめています(`packages/test-solid-1`、`packages/test-solid-2`)。書き方は README のものだけです。

- 値: TextField の `value` と `readOnly`、Switch の `checked`、Dialog の `open`、Select の `value` と `options`(配列のまま)、Button の `disabled`(真偽値)
- イベント: `click`、`input`、`change`、`openchange`
- slot の文字の変更
- `name` と `form` が属性に入ること

ブラウザではなく happy-dom で動かすので、一覧の位置、日本語入力、フォームの送信、`form` 属性から所属フォームが見つかることは見ていません。フォームとの関連付けは、ライブラリ自身のテストが Chromium で確かめています。React は `packages/test-jsdom` と `packages/lit-components/dist-test` にあります。

Dependabot が Solid を上げてこのテストが落ちたら、受け渡しの動きが変わったものとして扱います。

## 確かめ方

1. `pnpm build` と `pnpm pack` の成果物を、リポジトリの外に作った3つの最小アプリに入れる
2. 同じ JSX を各版でビルドし、Chromium で開く
3. 確認用の要素に `dispatchEvent` して、どのハンドラーが呼ばれたかと、プロパティと属性のどちらに値が入ったかを記録する
4. 型は、使い方を1行ずつ書いたファイルを `tsc --noEmit` にかける

この検証のアプリと実行スクリプトは、リポジトリに入れていません。確認用の要素は次のものです。

イベントと props には、プロパティを宣言しただけの要素を使いました。

```js
const PROPS = ['label', 'active', 'items', 'config', 'maxLength', 'value']
class XProbe extends HTMLElement {
  constructor() {
    super()
    this._v = {}
    // 定義より前に代入された値を引き継ぐ(Lit と同じ)
    for (const k of PROPS) if (Object.hasOwn(this, k)) { const v = this[k]; delete this[k]; this[k] = v }
  }
}
for (const k of PROPS) {
  Object.defineProperty(XProbe.prototype, k, { get() { return this._v[k] }, set(v) { this._v[k] = v } })
}
customElements.define('x-probe', XProbe)
```

フォーム内の値には、フォーム連携を持つ要素を、`name` プロパティの有無と反映の違いで3つ使いました。

```js
// name プロパティを持たない
class XField extends HTMLElement {
  static formAssociated = true
  static observedAttributes = ['value']
  constructor() {
    super()
    this.internals = this.attachInternals()
  }
  set value(v) { this._value = v; this.internals.setFormValue(v) }
  get value() { return this._value }
  attributeChangedCallback(_, __, v) { this.value = v }
}
customElements.define('x-field', XField)

// 属性に反映する name プロパティを持つ
customElements.define('x-field-reflect', class extends XField {
  set name(v) { this.setAttribute('name', v) }
  get name() { return this.getAttribute('name') ?? '' }
})

// 属性に反映しない name プロパティを持つ
customElements.define('x-field-nameprop', class extends XField {
  set name(v) { this._name = v }
  get name() { return this._name }
})
```

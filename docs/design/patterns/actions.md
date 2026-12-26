# 主となる操作

例: Storybook の「Patterns/主となる操作と画面の出し方」

## いつ使うか

ボタンが2つ以上ある画面・ダイアログ・フォーム。どれか1つを、次にすることとして強く見せる。

## 使う部品

`lzt-button`。場面ごとの `variant` と `tone` は [Button の使い分け](../component-api.md#button-の使い分け) にある。

## 決まり

**「1つの場面」の数え方**

- ページ、ダイアログ、ペインを、それぞれ1つの場面と数える。ダイアログを開いている間は、後ろのページの主となる操作は数えない
- 一覧の行は場面と数えない。行ごとの操作に塗りのボタンを使わない
- どれが主か決められないときは、塗りを使わず、画面の目的が1つに絞れているかを見直す

**置く位置**

| 場面 | 位置 |
| --- | --- |
| 一覧などのページ全体への操作 | 見出しと同じ行の、行末 |
| フォーム・ダイアログ | 内容の最後の、行末 |
| 空の一覧 | 空であることの説明のすぐ下 |

**並び順**

- 横に並べるときは、主となる操作を行末(左から右に書く言語では右端)に置く。「キャンセル」「保存」の順になる
- 縦に並べるときは、主となる操作を上に置く
- HTML の順番と見た目の順番を同じにする。`order` や `row-reverse` で入れ替えると、Tab の順番と見た目がずれる。画面の幅によって並び順は変えない。横の並びが折り返して2段になったときも、そのままでよい

**文言**

- 「対象 + 動詞」か動詞で書く(「請求書を作成」「保存」)。「はい」「OK」は使わない
- 押せない理由は、ボタンの近くに文字で書く

並び順は [SmartHR Design System の Button](https://smarthr.design/products/components/button/) を参考にした。

## 例

```html
<div class="actions">
  <lzt-button>キャンセル</lzt-button>
  <lzt-button variant="solid" tone="accent">保存</lzt-button>
</div>
```

```css
.actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: var(--lzt-space-sm);
}
```

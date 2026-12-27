# ダークモード

例: Storybook の「Patterns/レスポンシブとダークモード」

## いつ使うか

light と dark の両方の画面を持つアプリ。片方しか無いアプリは、`data-lzt-theme` で固定する。属性の意味と、色の変え方は [light / dark](../tokens.md#light--dark) にある。

## 使う部品

`lzt-dropdown`([#66](https://github.com/Logta/lzt/issues/66) の後は `lzt-select`)。

## 決まり

- 最初は OS の設定に従う
- 手動の切り替えは、「OS の設定に合わせる」「ライト」「ダーク」の3つから選べるようにする。2つだけの切り替えにすると、OS に従う状態へ戻せない
- 置く場所は設定の画面にする。よく使うアプリなら、共通のメニューにも置く
- 選んだ値は端末ごとに保存する。明るさの好みは、端末や場所で変わる
- 保存した値は、最初の描画より前に付ける。後から付けると、開いた瞬間に別の色が見える
- 画面の色は `tokens.css` の色から取る。生の色を書くと、片方のテーマで読めなくなる
- 画像や図は、両方の背景で見えるか確かめる

## 例

```html
<head>
  <script>
    // 最初の描画より前に動くように、head に直接書く。保存が使えない設定では OS に従う
    try {
      const theme = localStorage.getItem('theme')
      if (theme === 'light' || theme === 'dark') document.documentElement.dataset.lztTheme = theme
    } catch {}
  </script>
</head>
```

```js
function setTheme(theme) {
  if (theme === 'system') {
    delete document.documentElement.dataset.lztTheme
    localStorage.removeItem('theme')
  } else {
    document.documentElement.dataset.lztTheme = theme
    localStorage.setItem('theme', theme)
  }
}
```

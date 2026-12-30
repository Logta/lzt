# 切り替えの並び

例: Storybook の「Patterns/切り替えの並び」

## いつ使うか

2〜5個くらいの短い選択肢を並べ、どれを選んでいるかを見せたまま切り替える場面。一覧と図の切り替え、期間の選択など。

- 選択肢が多いか、長いときは `lzt-select` にする
- 入か切かの1つだけなら `lzt-switch` にする
- 選んだものを外せる条件の並び(絞り込みなど)にも使える。複数を選んでよいかは、押したときにアプリが決める

## 使う部品

`lzt-button`。選んでいるボタンに `aria-pressed="true"`、ほかに `aria-pressed="false"` を付ける。専用の部品は無い。

## 決まり

**見せ方**

- `variant` は `outline`(既定)か `ghost` にし、並びの中で揃える。選んでいるボタンは、地に色が付き、枠が太くなる
- `solid` は使わない。塗りと `accent` は、[主となる操作](actions.md) だけのものにする。選択中を塗りにすると、次にすることと見分けられない
- 選んでも文言とアイコンを変えない。読み上げでは「一覧、選択中」のように、名前と状態の両方が伝わる。文言まで変えると、逆の意味に聞こえる

**並びの名前**

- 画面の見せ方を切り替えるなら `role="group"` と `aria-label`
- フォームで送る値を選ぶなら `<fieldset>` と `<legend>`。値は `<input type="hidden">` などでアプリが送る

**動き**

- 押したらすぐに切り替え、フォーカスは押したボタンに残す
- 1つを選ぶ並びでは、選んでいるボタンをもう一度押しても何もしない
- Tab で1つずつ移る。矢印キーでは移らない

## 例

```html
<div class="toggles" role="group" aria-label="表示">
  <lzt-button aria-pressed="true">一覧</lzt-button>
  <lzt-button aria-pressed="false">合計</lzt-button>
</div>
```

```html
<fieldset class="toggles">
  <legend>書き出す期間</legend>
  <lzt-button aria-pressed="true">1か月</lzt-button>
  <lzt-button aria-pressed="false">3か月</lzt-button>
  <input type="hidden" name="period" value="1か月">
</fieldset>
```

```css
.toggles {
  display: flex;
  flex-wrap: wrap;
  gap: var(--lzt-space-xs);
}
```

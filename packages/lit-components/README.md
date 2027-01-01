# @logta/lzt

Lit で作った Web Components の部品集です。React、Solid 1.9 / 2、素の HTML で同じ部品を使えます。

- 部品: Button、TextField、Textarea、Select、Combobox、Switch、Checkbox、Slider、Dialog、Tooltip、Badge、Card、Icon、Table、Tabs、Tree、Split
- 色と書体は CSS 変数で変えられ、light / dark に対応しています
- 必要な部品だけを読み込みます

```bash
pnpm add @logta/lzt
```

React:

```tsx
import { Button } from '@logta/lzt/react/button'

<Button variant="solid" tone="accent" onClick={save}>保存</Button>
```

Solid と素の HTML:

```ts
import '@logta/lzt/wc/button'
```

```html
<lzt-button variant="solid" tone="accent">保存</lzt-button>
```

```css
:root {
  --lzt-color-accent: #7c3aed;
  --lzt-color-on-accent: #ffffff;
}
```

- [使い方と部品の一覧](https://github.com/Logta/lzt#使用方法)
- [変更履歴](https://github.com/Logta/lzt/blob/main/CHANGELOG.md)
- [不具合の報告](https://github.com/Logta/lzt/issues)

0.x の間は、真ん中の数字が上がる版に、壊れる変更が入ることがあります。

## ライセンス

[MITNC-1.1](https://github.com/Logta/lzt/blob/main/LICENSE)(MIT + No Capture License)。OSI の定義するオープンソースのライセンスではありません。使えない条件があるので、本文を読んでください。

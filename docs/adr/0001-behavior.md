# ADR 0001: 部品の振る舞いは、ネイティブの要素と小さな自前の処理で作る

- 状態: 提案([#51](https://github.com/Logta/lzt/issues/51))。PR のマージで採用とする
- 日付: 2026-12-27
- 対象: M4 の部品

## 決めること

キーボード操作、フォーカス、重なり、フォーム連携を、何を土台にして作るか。利用側には Ark UI・Zag.js・Radix を使うアプリがあり、置き換え先には同じ水準の操作性が要る。

## 決定

1. ネイティブの要素で足りる部品は、それを Shadow DOM の中に置く
2. 足りない部品は、`popover` と CSS の anchor positioning に、小さな自前の処理を足して作る
3. **M4 では Zag.js を使わない。** ネイティブに土台が無い複雑な部品を足すときに、部品ごとに見直す

| 部品 | 土台 | 自前で書くもの |
| --- | --- | --- |
| Button | `<button>` | フォームの送信とリセット(実装済み) |
| TextField、Textarea | `<input>`、`<textarea>` | フォーム連携(実装済み) |
| Switch | `<input type="checkbox" role="switch">` | フォーム連携(実装済み) |
| Slider | `<input type="range">` | 現在値の表示、フォーム連携 |
| Dialog | `<dialog>` の `showModal()` | 見出しの関連付け、背景を押したときの扱い |
| Tooltip | `popover="manual"`、anchor positioning | 出すきっかけと消すきっかけ、説明としての関連付け |
| Select | `<button>`、`popover`、anchor positioning | `listbox` / `option` の role、キーボード操作、文字での移動、フォーム連携 |
| Badge、Card | 振る舞いは無い | 提供の形は [#50](https://github.com/Logta/lzt/issues/50) で決める |

## 比べた案

判断が分かれるのは Select なので、Lit で3通りを試作し、Chromium 159 と Firefox 159 で同じ操作をした。

| | A: ネイティブの `<select>` | B: `popover` と自前の処理 | C: Zag.js 1.49.5 |
| --- | --- | --- | --- |
| Lit だけのときからの増加(minify + gzip) | 0.4KB | 1.3KB | 32.8KB |
| 開く・選ぶ・文字で移動 | ブラウザが受け持つ | できた | できた |
| [決めたキー操作](../design/accessibility.md#部品ごとのキーボード操作) | ブラウザによって違う | 満たした | Tab で閉じない |
| `overflow: hidden` の親、下に余白が無い位置、スクロール | ブラウザが受け持つ | 切れず、上に開き、ずれなかった | 同じ(`popover` の中に置いた場合) |
| `showModal()` の中 | ブラウザが受け持つ | できた | できた |
| 開いた状態での axe の違反 | 無し | 無し | 無し |
| 一覧の見た目 | OS とブラウザごとに違う | 揃う | 揃う |

### A を選ばない理由

最も小さく、スマートフォンでは OS の選択画面を使える。ただし、一覧の見た目を揃えられない。「どのアプリでも部品が同じ形で揃う」に反する。

一覧にも CSS を当てられる `appearance: base-select` は、Chrome 135 と Safari 27 からで、Firefox では設定で有効にしないと使えない。**すべての主要ブラウザで使えるようになったら、A に置き換えられるかを見直す。**

### C を選ばない理由

Lit から動かせることは確かめた。`getRootNode` に Shadow DOM の根を渡し、状態が変わるたびに属性を写せば動く。それでも使わないのは、次のため。

- 決めた操作は、B の小さな処理で満たせた
- 大きさの差が、部品全体に対して大きい。Tooltip だけでも、Lit だけのときから 20.6KB 増える
- 重なりは、どちらにしても `popover` が要る。Zag.js だけでは、`overflow: hidden` の親と `z-index` の影響を受ける
- 要素の属性を、Lit と Zag.js の両方が書き換えることになる

### Slider・Dialog・Tooltip

ネイティブの機能だけで試作し、2つのブラウザで次を確かめた。

- **Slider**: 矢印・PageUp / PageDown・Home / End で動き、操作中は `input`、確定時は `change` が出る。ドラッグ中の `change` は、離したときの1回だけ
- **Dialog**: slot に入れた中身の間を Tab で移動し、Escape で閉じると、開いたボタンへフォーカスが戻る。後ろのページの要素には移らない
- **Tooltip**: ホバーとフォーカスで出て、ポインターを上に移しても消えず、Escape で消える。`overflow: hidden` の親でも切れない。`ariaDescribedByElements` を使うと、別の部品の Shadow DOM の中にあるボタンにも説明が付く(Chromium のアクセシビリティツリーで確認)

## 対応するブラウザ

| 機能 | Chrome | Firefox | Safari | 使えないとき |
| --- | --- | --- | --- | --- |
| `popover` | 114 | 125 | 17 | 対応しない |
| anchor positioning(`position-area`) | 129 | 147 | 26 | JavaScript で位置を計算する |
| `ariaDescribedByElements` | 2025年4月に主要ブラウザで揃った | 同じ | 同じ | 見た目には出るが、読み上げでは伝わらない |

版は [MDN の互換性データ](https://github.com/mdn/browser-compat-data) と MDN による(2026-12-27 に確認)。

## 影響

- 実行時の依存は `lit` だけのまま
- キーボード操作と ARIA の正しさは、ライブラリが自分で保証する。Select と Tooltip は、[確認項目](../design/accessibility.md#確認項目)のテストが無ければ公開しない
- つまみが2つの Slider は、ネイティブに無い。要るとわかったら([#65](https://github.com/Logta/lzt/issues/65))、この ADR を見直す

## 見直すとき

- Combobox、複数選択、日付の選択のように、状態の多い部品を足すとき。Zag.js を候補に入れる
- Select や Tooltip の自前の処理が、実機やスクリーンリーダーの不具合で膨らんできたとき
- `appearance: base-select` を、主要ブラウザのすべてで使えるようになったとき

## 確かめていないこと

- Safari と、スクリーンリーダーの実機
- anchor positioning が無いブラウザでの、JavaScript による位置の計算(試した2つのブラウザは、どちらも対応している)
- スマートフォンでのタッチ操作
- ネイティブの `<select>` の Firefox での一覧(画面を出さない実行では、OS の一覧の動きを確かめられない)

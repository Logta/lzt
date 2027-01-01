# ADR 0001: 部品の振る舞いは、ネイティブの要素を基本にし、Combobox には Zag.js を使う

- 状態: 提案([#51](https://github.com/Logta/lzt/issues/51))。PR のマージで採用とする
- 日付: 2026-12-27
- 対象: M4 の部品と Combobox

## 決めること

キーボード操作、フォーカス、重なり、フォーム連携を、何を土台にして作るか。利用側には Ark UI・Zag.js・Radix を使うアプリがあり、置き換え先には同じ水準の操作性が要る。

## 決定

1. ネイティブの要素で足りる部品は、それを Shadow DOM の中に置く
2. 足りない部品は、`popover` と CSS の anchor positioning に、小さな自前の処理を足して作る
3. **Combobox は [Zag.js](https://zagjs.com/) で作る。** 入力・絞り込み・候補の強調・読み上げが絡み、自前では処理も確認も大きくなる
4. ほかに状態の多い部品を足すときは、部品ごとに Zag.js を候補に入れて決める

| 部品 | 土台 | 自前で書くもの |
| --- | --- | --- |
| Button | `<button>` | フォームの送信とリセット(実装済み) |
| TextField、Textarea | `<input>`、`<textarea>` | フォーム連携(実装済み) |
| Switch | `<input type="checkbox" role="switch">` | フォーム連携(実装済み) |
| Checkbox | `<input type="checkbox">` | フォーム連携(Switch と共通) |
| Slider | `<input type="range">` | 現在値の表示、フォーム連携 |
| Dialog | `<dialog>` の `showModal()` | 見出しの関連付け、背景を押したときの扱い |
| Tooltip | `popover="manual"`、anchor positioning | 出すきっかけと消すきっかけ、説明としての関連付け |
| Select | `<button>`、`popover`、anchor positioning | `listbox` / `option` の role、キーボード操作、文字での移動、フォーム連携 |
| Combobox | `<input>`、`popover`、Zag.js(`@zag-js/combobox`、`@zag-js/vanilla`) | 候補の絞り込み、フォーム連携、Lit とのつなぎ |
| Table | `display: grid` の行と `content-visibility: auto`([ADR 0003](0003-delivery.md#table-の決まり)) | `role`、行を押す操作、固定した見出しの高さの分のスクロール、行を動かす操作(ポインターのイベントで書く。HTML の `draggable` は、タッチで動かないブラウザがある) |
| Tabs | `tablist` / `tab` の role | 矢印キーでの移動と選択、閉じた後のフォーカスの行き先 |
| Tree | `tree` / `treeitem` の role。子の項目は slot で入れ子にする | 開閉、矢印キーと文字での移動 |
| Split | `display: grid`、`separator` の role、ポインターのイベント、`popover` | ドラッグ、矢印キー、押すだけで動かすボタン |
| Badge、Card、Icon | 振る舞いは無い | 見た目だけ([ADR 0003](0003-delivery.md)) |

## 比べた案

Select は判断が分かれるので、Lit で3通りを試作し、Chromium 159 と Firefox 159 で同じ操作をした。

| | A: ネイティブの `<select>` | B: `popover` と自前の処理 | C: Zag.js 1.49.5 |
| --- | --- | --- | --- |
| Lit だけのときからの増加(minify + gzip) | 0.4KB | 1.3KB | 32.8KB |
| 開く・選ぶ・文字で移動 | ブラウザが受け持つ | できた | できた |
| [決めたキー操作](../design/accessibility.md#部品ごとのキーボード操作) | ブラウザによって違う | 満たした | Tab で閉じない |
| `overflow: hidden` の親、下に余白が無い位置、スクロール | ブラウザが受け持つ | 切れず、上に開き、ずれなかった | 同じ(`popover` の中に置いた場合) |
| `showModal()` の中 | ブラウザが受け持つ | できた | できた |
| 開いた状態での axe の違反 | 無し | 無し | 無し |
| 一覧の見た目 | OS とブラウザごとに違う | 揃う | 揃う |

### Select で A を選ばない理由

最も小さく、スマートフォンでは OS の選択画面を使える。ただし、一覧の見た目を揃えられない。「どのアプリでも部品が同じ形で揃う」に反する。

一覧にも CSS を当てられる `appearance: base-select` は、Chrome 135 と Safari 27 からで、Firefox では設定で有効にしないと使えない。**すべての主要ブラウザで使えるようになったら、A に置き換えられるかを見直す。**

### Select で C を選ばない理由

Lit から動かせることは確かめた。`getRootNode` に Shadow DOM の根を渡し、状態が変わるたびに属性を写せば動く。それでも Select に使わないのは、次のため。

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

- 実行時の依存に、Combobox のための Zag.js が加わる。使わないアプリは、部品ごとの入口(`@logta/lzt/wc/select` など)から読み込めば含まずに済む
- Zag.js を使う部品でも、`<input>` などの要素・フォーム連携・見た目は、ほかの部品と同じ土台に載せる。Zag.js の名前や型は公開しない
- キーボード操作と ARIA の正しさは、ライブラリが自分で保証する。Select と Tooltip は、[確認項目](../design/accessibility.md#確認項目)のテストが無ければ公開しない
- つまみが2つの Slider は、ネイティブに無い。[#65](https://github.com/Logta/lzt/issues/65) で公開アプリ3つを調べ、どのスライダーも値が1つだったので作らない。要るとわかったら、この ADR を見直す

## 見直すとき

- 複数選択や日付の選択のように、状態の多い部品を足すとき。Zag.js を候補に入れる
- Zag.js の更新が止まるか、Shadow DOM で動かなくなったとき
- Select や Tooltip の自前の処理が、実機やスクリーンリーダーの不具合で膨らんできたとき
- `appearance: base-select` を、主要ブラウザのすべてで使えるようになったとき

## 確かめていないこと

- Safari 本体と、スクリーンリーダーの実機(部品のテストは、CI で Playwright の WebKit でも動かしている。[Safari と同じではない](../design/scope.md#ブラウザ))
- anchor positioning が無いブラウザでの、JavaScript による位置の計算(CI の3つのブラウザは、どれも対応している)
- スマートフォンでのタッチ操作
- ネイティブの `<select>` の Firefox での一覧(画面を出さない実行では、OS の一覧の動きを確かめられない)

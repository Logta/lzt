# アクセシビリティ・フォーカス・フォーム連携のパターン

部品が WCAG 2.2 AA を満たし、ネイティブの要素と同じように動くための作り方を定める。考え方は [デザイン原則と設計方針](principles.md)、色の組み合わせは [デザイントークン](tokens.md) にある。

## 基本

- ネイティブの要素で足りるなら、それを Shadow DOM の中に置く。role とキーボード操作を自分で作るのは、ネイティブに無いときだけにする。部品ごとの土台は [ADR 0001](../adr/0001-behavior.md) にある
- 状態は、色だけで伝えない。文字・形・`aria-*` のどれかを必ず併せる
- 押せる範囲は 24×24px 以上にする
- 高さは最小値で指定し、文字を200%に拡大しても、行間や文字の間隔を広げても切れないようにする

## フォーカス

### 見た目

```css
button:focus-visible {
  outline: 2px solid var(--_color-focus);
  outline-offset: 2px;
}
```

- `:focus` ではなく `:focus-visible` に付ける。マウスで押しただけのときは出さない(文字の入力欄は、マウスでも出る)
- **`box-shadow` ではなく `outline` で描く。** Windows のハイコントラストなど、色を強制する設定では `box-shadow` が消える
- 部品の外側に出し、`bg` か `surface` に接するようにする。内側に出すときは、接する背景との比を 3:1 以上にする
- 親の `overflow: hidden` や、固定したヘッダーで隠れないようにする

### `delegatesFocus`

| 部品 | 使うか |
| --- | --- |
| フォーカスの当たる要素が1つだけ(Button、TextField、Textarea、Switch、Checkbox、Slider、Select) | 使う |
| 中に複数ある、または利用側の中身を入れる(Dialog、Card、Table、Tabs、Tree、Split) | 使わない |
| フォーカスを受けない(Badge、Icon、Tooltip) | 使わない |

使うと、`host.focus()`、外側の `<label>` のクリック、検証エラー時のフォーカスが、中の要素に届く。使わないと、外側の `<label>` を押してもフォーカスは移らない。

### フォーカスを失わせない

- 処理中になっただけの要素を `disabled` にしない。`loading` と `aria-busy` を使う
- フォーカスのある要素を消すときは、先に次の行き先へ移す。一覧の項目なら隣の項目、オーバーレイなら開いた元の要素

## ラベル・補足・エラー文

### 部品の中で関連付ける

Shadow DOM の内と外では、`for` や `aria-labelledby` の ID がつながらない。見出し・補足・エラー文は、部品が `label` / `help` / `error` で受け取り、同じ Shadow DOM の中で関連付ける。

```html
<!-- 部品の Shadow DOM の中 -->
<label for="control"><slot name="label">宛先</slot></label>
<input id="control" aria-describedby="help error" aria-invalid="true" required>
<div id="help"><slot name="help">会社名でも探せます</slot></div>
<div id="error"><slot name="error">宛先を入力してください</slot></div>
```

### 外側の `<label>` にも対応する

```html
<label for="to">宛先</label>
<lzt-text-field id="to" name="to"></lzt-text-field>
```

クリックでフォーカスが移るだけでは足りず、中の `<input>` には名前が付かない。`ElementInternals.labels` から文言を集め、中の要素の `aria-label` に写す。部品自身の `label` があれば、そちらを優先する。

ホストに付けた `aria-label` も中の要素には届かないので、同じように写す。

### 書き方

- 必須であることは、`required` と、見出しの横の「必須」の文字の両方で示す。`placeholder` には書かない(入力すると消える)
- エラー文には、何が問題で、どう直すかを書く
- `placeholder` を見出しの代わりにしない

## フォーム連携

値を持つ部品と、送信・リセットをするボタンは、`static formAssociated = true` と `ElementInternals` でフォームに参加する。

| 場面 | 実装 |
| --- | --- |
| 値を送る | 値が変わるたびに `setFormValue()` を呼ぶ。`disabled` のときと `name` が無いときは、ブラウザが送信から除く |
| `name` | 属性に反映する |
| リセット | `formResetCallback()` で、`value` 属性にある初期値へ戻し、エラーの表示も消す。`change` は出さない |
| `<fieldset disabled>` | `formDisabledCallback()` の値を、`disabled` とは別に持つ。`disabled` を書き換えると、fieldset が戻ったときに元へ戻せない |
| 復元(戻る操作、自動入力) | `formStateRestoreCallback()` で値を戻す |
| 検証 | `setValidity(flags, message, 中の要素)`。3つ目を渡すと、送信に失敗したときのフォーカスとブラウザの吹き出しが、中の要素に向く |

### 検証の見せ方

- 触っていない欄を、最初からエラーにしない。入力を確定したとき(`change`)か、送信しようとしたとき(`invalid`)から出す
- エラーが出た後は、`input` のたびに検証し直し、直ったらすぐに消す
- `aria-invalid` は、エラーを見せているときだけ付ける
- アプリが調べたエラー(サーバーからの返答など)は、`invalid` と `error` で渡せるようにする

誤りは、誰が見つけたかで出し方と消し方を分ける。見た目は同じにする。利用者がすること(その欄を直す)は変わらないため。

| | 入力の検証の誤り | アプリが見つけた誤り | 送信そのものの失敗 |
| --- | --- | --- | --- |
| 例 | 未入力、形式の違い | 登録済みのメールアドレス | 通信の切断、サーバーの障害 |
| 出すもの | 部品が自動で出す | アプリが `invalid` と `error` を指定する | 欄には出さず、アプリが送信ボタンのすぐ上に出す([フォーム](patterns/forms.md)) |
| 文言 | `error`、無ければブラウザの文言 | `error` | 何が起きたかと、次にできる操作 |
| 送信 | 止める | 止めない(直した値を送って調べ直せる) | もう一度送れるようにする |
| 消えるとき | 直したらすぐ | アプリが `invalid` を戻したとき | 次に送信したとき |

欄の誤りは、`danger` の太い枠、アイコン、`danger` の文字のエラー文で示す。色が見分けられなくても、枠の太さ・アイコン・文で分かる。

### Enter での送信

Shadow DOM の中の `<input>` で Enter を押しても、外側のフォームは送信されない。1行の入力欄は、フォームに送信を頼む。

- 送信ボタンがあれば、それを押す。ネイティブの入力欄と同じで、ボタンが無効なら送信されない
- 送信ボタンが無ければ、`form.requestSubmit()` を呼ぶ
- 部品がするのは頼むことだけにする。検証・`submit` イベント・取り消しはフォームが受け持ち、送る処理はアプリが書く
- `keydown` で `preventDefault()` されたら、何もしない
- 複数行の入力欄の Enter は改行だけにする

日本語入力の変換中のキー(確定の Enter、取り消しの Escape など)では、部品のキー操作を動かさない。送信、選択の確定、フォーカスの移動、一覧やダイアログを閉じる処理のどれもしない。キーを受け取る処理の最初で抜ける。

```js
// Safari は、確定の Enter で isComposing が false になるので、keyCode も見る
if (event.isComposing || event.keyCode === 229) return
```

## オーバーレイ

| | 使うもの | 例 |
| --- | --- | --- |
| 後ろを操作させない | `<dialog>` の `showModal()` | Dialog |
| 後ろも操作できる | `popover` 属性 | Select と Combobox の一覧、Tooltip |

どちらも最前面の層(top layer)に出るので、アプリの `z-index` や `overflow: hidden` の影響を受けない。`z-index` で重なりを作らない。

| | Dialog | Select の一覧 | Tooltip |
| --- | --- | --- | --- |
| 開いたとき | 中の最初の操作へ。取り消せない操作の確認では、取り消す側のボタンへ | 選択中の項目へ。無ければ最初の項目へ | 動かさない |
| Escape | 閉じる | 選ばずに閉じる | 閉じる |
| 外側を押す | 既定では閉じない(入力を失わせない) | 選ばずに閉じる | 閉じる |
| 閉じた後 | 開いた元の要素へ戻す | ボタンへ戻す | 動かさない |

- 開いた元の要素が消えているときは、行き先をアプリが決める
- Dialog は、`autofocus` の付いた要素、本文の最初の操作、下のボタン、右上の「×」の順に、最初のフォーカスを決める。短い本文を飛ばしてボタンへ移るときは、本文を `aria-describedby` で読ませる
- Dialog の外側を押して閉じるのは、`closedby="any"` のときだけにする。処理を実行している間は `closedby="none"` で閉じられなくする。「×」は `disabled` にせず、フォーカスを残す
- Dialog を開いている間は、後ろのページをスクロールさせない。`showModal()` は、後ろの操作は止めるが、スクロールは止めない。重ねた Dialog では、最後の1つが閉じるまで止める
- Dialog には必ず見出しを付け、`aria-labelledby` で関連付ける
- Tooltip は、ホバーとキーボードフォーカスの両方で出す。ポインターを Tooltip の上に移しても消さない。操作できるものと、読めないと困る内容は入れない。タッチにはホバーが無いので出さない
- 開いた Tooltip の Escape は、Tooltip だけを閉じる。外側の Dialog は、次の Escape で閉じる

## 動き

```css
@media (prefers-reduced-motion: reduce) {
  * { transition-duration: 0s; animation: none; }
  button:active { transform: none; }
}
```

- 動きを減らす設定では、移動・拡大・縮小を止める。色の変化は残してよい
- 処理中の表示は、回転を止めても処理中と分かるように、文字か `aria-busy` を併せる
- 押している間の表現で、当たり判定を動かさない。`button:active` で縮めると、端を押したときに指やポインターがボタンの外に出て、クリックが起きない

## 部品ごとのキーボード操作

[WAI-ARIA APG](https://www.w3.org/WAI/ARIA/apg/) に沿う。Tab と Shift+Tab での移動は、どの部品でも同じなので省く。

| 部品 | role | キー | 動き |
| --- | --- | --- | --- |
| Button | `button` | Enter、Space | 押す |
| Switch | `switch` | Space | 切り替える |
| Checkbox | `checkbox` | Space | 切り替える。一部だけ選んだ状態からは、選んでいる・いないのどちらかになる |
| Slider | `slider` | → ↑ / ← ↓ | 1段階増やす / 減らす |
| | | PageUp / PageDown | 大きく増やす / 減らす |
| | | Home / End | 最小 / 最大にする |
| Select(閉じている) | `combobox`(要素は `<button>`) | Enter、Space、↓ | 開き、選択中か最初の項目へ |
| | | ↑ | 開き、選択中か最後の項目へ |
| Select(開いている) | `listbox` / `option` | ↑ ↓ | 前 / 次の項目へ |
| | | Home / End | 最初 / 最後の項目へ |
| | | 文字 | その文字で始まる項目へ |
| | | Enter、Space | 選んで閉じる |
| | | Escape、Tab | 選ばずに閉じる |
| Combobox(閉じている) | `combobox` | 文字 | 開き、絞り込んで最初の候補を強調する |
| | | ↓ / ↑ | 開き、選択中か、最初 / 最後の項目を強調する |
| | | Enter | 外側のフォームを送信する |
| Combobox(開いている) | `listbox` / `option` | ↑ ↓ | 前 / 次の項目を強調する |
| | | Home / End | 最初 / 最後の項目を強調する |
| | | Enter | 強調した項目を選んで閉じる。フォームは送信しない |
| | | Escape、Tab | 選ばずに閉じ、選択中の文言に戻す |
| TextField | `textbox` | Enter | 外側のフォームを送信する |
| Textarea | `textbox` | Enter | 改行する |
| Dialog | `dialog` | Tab | 中だけを移動する |
| | | Escape | 閉じる |
| Tooltip | `tooltip` | Escape | 閉じる |
| Table | `table` | (スクロールするとき)矢印、PageUp / PageDown、Home / End | スクロールする |
| Table のソートできる見出し | `columnheader` の中の `button` | Enter、Space | 並べ替えをアプリに頼む |
| Table の行を動かすボタン(`reorderable`) | `button` | Enter、Space | 「先頭へ」「上へ」「下へ」「末尾へ」を開く。もう一度押すと閉じる |
| 行を動かすボタンを押して開いたもの | `group` の中の `button` | Enter、Space | 行を動かす。開いたままなので、続けて押せる |
| | | Tab、Escape | 端のボタンから Tab で出るか、Escape で閉じ、行のボタンへ戻る |
| 行をつかんでいる間 | — | Escape | 取り消す |
| Tabs | `tablist` / `tab` | → / ← | 次 / 前のタブへ移り、選ぶ。端では反対の端へ回る |
| | | Home / End | 最初 / 最後のタブへ移り、選ぶ |
| | | Enter、Space | 選ぶ |
| | | Delete | 閉じるのをアプリに頼む(`closable` のタブだけ) |
| Tree | `tree` / `treeitem` | ↑ ↓ | 見えている前 / 次の項目へ |
| | | → | 閉じていれば開く。開いていれば最初の子へ |
| | | ← | 開いていれば閉じる。そうでなければ親へ |
| | | Home / End | 見えている最初 / 最後の項目へ |
| | | 文字 | その文字で始まる項目へ |
| | | Enter、Space | 開閉するか、押したことをアプリに伝える |
| Split の境目 | `separator` | → ← (上下に並べるときは ↓ ↑) | 2% ずつ動かす |
| | | Home / End | 下限 / 上限まで動かす |
| 境目を押して開いたもの | `group` の中の `button` | Enter、Space | 動かす。開いたままなので、続けて押せる |
| | | Tab、Escape | 端のボタンから Tab で出るか、Escape で閉じ、境目へ戻る |

Select のボタンの role を `combobox` にするのは、`button` では必須であることと選択中の値を伝えられないため。ネイティブの `<select>` も同じ role になる。

Table は `grid` にしない。読むための表なので、セルの間を矢印キーで動く操作は要らない。スクロールする枠は、表の外側で名前の付いた `group` にし、フォーカスを受ける。行を押す操作は、行の中のリンクかボタンの代わりとしてポインターだけに付ける。

Table の行を動かす操作には、ドラッグと、押すだけの操作の両方を付ける(WCAG 2.2 の [2.5.7](https://www.w3.org/TR/WCAG22/#dragging-movements))。キーボードの操作は、押すだけの操作が兼ねる。`menu` にしないのは、`menu` は選ぶと閉じるもので、続けて押す使い方に合わないため。端に着いたときの「上へ」などは `aria-disabled` にし、フォーカスを失わせない。結果は `role="status"` で「3行目に移動しました」と伝える。

Combobox のフォーカスは入力欄に置いたままにし、強調した項目を `aria-activedescendant` で伝える。

Tabs の「×」は、`tab` の中に操作できる要素を置けないので、読み上げには出さない。代わりに Delete で閉じられることを `aria-keyshortcuts` で伝える。

Split の境目にも、Table の行と同じ理由で、ドラッグと押すだけの操作の両方を付ける。境目を押すと、動かすボタンが出る。今の大きさは、ボタンの隣に `role="status"` で出す。境目は細い線のままにし、押せる範囲は、マウスでは約 9px、タッチでは約 25px にしている。24px に広げると、隣の中身やスクロールバーを押せなくなるため、マウスでは基本の 24×24px を満たさない。

右から左に書く言語では、左右の矢印を見た目の向きに合わせる。Tabs・Tree・Split はこの向きで動く。ほかの部品は、対応するときに直す。

## 確認項目

新しい部品と、作り直した部品の PR に写して使う。当てはまらない項目は、理由を書いて消す。

```markdown
**キーボードとフォーカス**
- [ ] キーボードだけで全操作ができ、操作表のキーをテストしている
- [ ] フォーカスの表示が `:focus-visible` と `outline` で出て、接する色との比が 3:1 以上ある
- [ ] `host.focus()` と、外側の `<label>` のクリックで、中の要素にフォーカスが移る
- [ ] 閉じる・消す・処理中になる操作で、フォーカスを失わない

**名前と状態**
- [ ] 部品の `label`、外側の `<label>`、ホストの `aria-label` のどれでも名前が付く
- [ ] 補足とエラー文が `aria-describedby` で読まれる
- [ ] 状態を色だけで伝えていない
- [ ] 通常・ホバー・フォーカス・開いた状態・エラーで、axe の違反が無い

**フォーム**(値を持つ部品)
- [ ] `name` を固定でも式でも渡せて、`FormData` に値が入る
- [ ] リセットで初期値に戻る
- [ ] `disabled` と `<fieldset disabled>` で無効になり、戻すと元に戻る
- [ ] 必須の検証で送信が止まり、中の要素にフォーカスが移る
- [ ] 日本語の変換中の Enter と Escape で、送信・確定・フォーカスの移動・閉じる処理が起きない

**表示**
- [ ] 文字を200%に拡大しても、文字の間隔を広げても切れない
- [ ] 色を強制する設定(forced-colors)で、輪郭とフォーカスが見える
- [ ] 動きを減らす設定で、移動と拡大縮小が止まる
- [ ] 押せる範囲が 24×24px 以上ある

**実機**(自動テストでは分からないもの。確かめた OS・ブラウザ・読み上げソフトの版を書く)
- [ ] 文字を入力する部品: Safari の日本語入力で、変換を確定する Enter を押しても送信・確定・フォーカスの移動・閉じる処理が起きない
- [ ] スクリーンリーダーで、名前・役割・状態・補足・エラー文が読まれ、操作できる
```

axe で分かるのは一部だけなので、キーボード・フォーカス・フォームは個別にテストを書く。実機で確かめられなかった項目は、消さずに未確認と書く。

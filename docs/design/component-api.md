# 部品の API とイベントの規約

部品の属性・プロパティ・イベント・slot に付ける名前と、その振る舞いを定める。新しい部品と、作り直す部品([#63](https://github.com/Logta/lzt/issues/63)、[#66](https://github.com/Logta/lzt/issues/66))はこの規約に従う。

- 根拠: [デザイン原則と設計方針](principles.md)、[Solid 1.9 / Solid 2 / React 19 での検証結果](framework-interop.md)
- フォーカス・キーボード・フォーム連携の作り方は [アクセシビリティ](accessibility.md) にある
- 非推奨の Dropdown は、この規約に沿っていない。違いは[旧い名前との差分](#旧い名前との差分)にある

## 例

```html
<lzt-button variant="outline" tone="danger" size="sm">
  <lzt-icon slot="prefix" name="trash"></lzt-icon>
  請求書を削除
</lzt-button>
```

```js
button.addEventListener('click', () => { /* … */ })
select.addEventListener('change', event => { console.log(event.currentTarget.value) })
```

## 属性とプロパティ

### 共通の名前

同じ意味には、どの部品でも同じ名前と値を使う。部品に要らないものは持たない。

| 名前 | 意味 | 値 | 既定 |
| --- | --- | --- | --- |
| `variant` | 形 | `solid` / `outline` / `ghost` | 部品ごとに決める |
| `tone` | 意味 | `neutral` / `accent` / `danger` / `success`。Badge だけ `warning` もある | `neutral` |
| `size` | 大きさ | `sm` / `md` / `lg` | `md` |
| `padding` | 中身の余白(Card) | `none` / `sm` / `md` / `lg` | `md` |
| `disabled` | 操作できない | 真偽値 | `false` |
| `loading` | 処理中 | 真偽値 | `false` |
| `invalid` | 入力に誤りがある | 真偽値 | `false` |
| `required` | 入力が必須 | 真偽値 | `false` |
| `open` | 開いている | 真偽値 | `false` |
| `closedby` | 利用者が閉じられる方法(HTML の `<dialog>` と同じ) | `closerequest` / `any` / `none` | `closerequest` |
| `name` / `value` | フォームでの名前と値 | 文字列 | 空文字列 |
| `label` / `help` / `error` | 入力部品の見出し・補足・エラー文 | 文字列 | 空文字列 |
| `align` | 中身を寄せる向き(Table のセル) | `start` / `center` / `end` | `start` |
| `sort` | この列での行の順(Table の見出し。`aria-sort` と同じ) | `none` / `ascending` / `descending` | 指定なし(並べ替えられない) |
| `current` | 今いる所(Table の行。`aria-current` と同じ) | 真偽値 | `false` |
| `reorderable` | 利用者が行の順番を変えられる(Table) | 真偽値 | `false` |
| `placeholder` | 未入力・未選択のときの表示 | 文字列 | 空文字列 |

- 形と意味は分ける。`variant="danger"` のように、1つの属性に両方を持たせない
- HTML に同じ意味の属性があれば、その名前と値を使う(`type`、`min`、`max`、`step`、`checked` など)
- Icon の `name` だけは、フォームでの名前ではなく図形の名前にする。Icon はフォームに値を持たないので、混同しない。`label` は、画面に出さず読み上げにだけ使う
- `placeholder` は見出しの代わりにしない。入力部品には `label` を付ける

### Button の使い分け

Button の既定は `variant="outline" tone="neutral"` にする。何も指定しなければ通常の操作になり、強く見せたいときだけ指定する。

| 場面 | 書き方 | 決まり |
| --- | --- | --- |
| 主となる操作(保存、送信など) | `solid` + `accent` | 1つの場面に1つまで。目立たせるためだけには使わない |
| 通常の操作(キャンセル、編集など) | `outline` + `neutral`(既定) | 数の制限は無い。多すぎるときは、画面の構成を見直すかメニューにまとめる |
| 補助的な操作。または、枠線が並ぶとうるさい場所の通常の操作(部品の中、ボタンが多く並ぶ所) | `ghost` + `neutral` | 単独で置くときは `prefix` か `suffix` にアイコンを付ける |
| 取り消しにくい操作の実行(削除の確認など) | `solid` + `danger` | 確認の画面で使い、そこでの主となる操作として数える |
| 確認の画面を開く操作(一覧の「削除」など) | `outline` + `danger` | まだ実行しないので、塗りにしない |

- 選んでいるボタンは `aria-pressed="true"` で示し、`variant` は変えない。並べ方は [切り替えの並び](patterns/toggles.md) にある
- `ghost` は背景も枠線も無く、文字だけではボタンと気づきにくい。色の違いだけに頼らないよう、アイコンで補う
- `danger` の色だけに頼らず、「請求書を削除」のように文言でも何が起きるかを伝える
- `solid` + `success` を使うときも、主となる操作として数える
- `solid` + `neutral` は、今の見た目を残すための移行先とする。新しい画面では使わない
- ほかの画面へ移動するだけなら、ボタンではなくリンク(`<a>`)を使う

区分は [SmartHR Design System の Button](https://smarthr.design/products/components/button/) を参考にした。同じ点と違う点は次のとおり。

| SmartHR | lzt |
| --- | --- |
| Primary | `solid` + `accent` |
| Secondary(既定) | `outline` + `neutral`(既定) |
| Tertiary と Text | どちらも `ghost` + `neutral`。見た目が近く、違いは使う場面なので、値は分けない |
| Danger | `solid` + `danger`。確認の画面を開く `outline` + `danger` は lzt で足した |

### 型と受け渡し

| 決まり | 理由 |
| --- | --- |
| 文字列・数値・真偽値は、属性とプロパティのどちらでも渡せるようにする | 固定の値を Solid は属性、React 19 はプロパティで渡す |
| 真偽値の既定は必ず `false` にする | HTML では属性の有無で表すので、既定が `true` だと素の HTML で切れない |
| `undefined` / `null` は、指定が無いのと同じ扱いにする | ラッパーは省略した props を `undefined` のまま渡す |
| 知らない値は、既定値と同じ扱いにし、例外にしない | 属性の値は型で守れない。1つの誤りで画面を壊さない |
| 配列・オブジェクトはプロパティだけで受け取り、子要素で書く方法も用意する | 属性にすると文字列になる。Solid 2 は `prop:` を付けない値を属性で渡す |
| `name` は属性に反映する | 反映しないと、React 19 と Solid 1.9 で `FormData` に入らない書き方がある |
| 名前は1語にする。2語以上になるなら、属性はハイフン無しの小文字、プロパティは camelCase にする(HTML の `maxlength` / `maxLength` と同じ) | 版ごとに、名前の大文字とハイフンの扱いが違う |

### 値と状態の持ち方

ネイティブの `<input>` と同じにする。

- 利用者が操作したら、部品が自分で `value` や `open` を更新し、その後でイベントを出す
- アプリがプロパティを変えたときは、イベントを出さない
- アプリは、必要なら値を入れ直す。入れ直さなくても、部品は動き続ける
- **例外は、Table の `sort` と行の順番。** 部品は書き換えず、`sortchange` と `rowmove` でアプリに頼む。行はアプリのものなので、部品が先に印だけを変えたり、行を動かしたりすると、アプリの持つ順と食い違う

### `disabled` と `loading`

| | `disabled` | `loading` |
| --- | --- | --- |
| 押したとき | 何も起きない | 何も起きない |
| フォーカス | 当たらない | 当たる(処理が始まった瞬間に、フォーカスを失わせない) |
| 伝え方 | ネイティブの `disabled` | `aria-busy` と、処理中と分かる表示 |

## イベント

### 名前の決め方

1. ネイティブに同じ意味のイベントがあれば、それを使う。同じ意味の独自イベントは足さない
2. 無ければ、**ハイフンの無い小文字**の名前を付ける(例: `openchange`)

| イベント | いつ出すか | 種類 | 値の読み方 |
| --- | --- | --- | --- |
| `click` | 押したとき | ネイティブ | — |
| `input` | 値を変えている途中(文字の入力、つまみの移動) | `Event` | `event.currentTarget.value` |
| `change` | 値が確定したとき | `Event` | `event.currentTarget.value` |
| `openchange` | 利用者の操作で開閉した後 | `CustomEvent` | `event.detail.open` |
| `sortchange` | Table の見出しを押したとき。値はまだ変わっていない | `CustomEvent` | `event.detail.sort`(次の向き) |
| `rowmove` | Table の行を、利用者が動かし終えたとき。行はまだ動いていない | `CustomEvent` | `event.detail.from` と `event.detail.to`(動かす行を除いた並びでの位置) |

`click`・`input`・`change` は、3つの版すべてで `onClick`・`onInput`・`onChange` と書ける。独自イベントは、版ごとに書き方が変わる。

| `openchange` の受け方 | 書き方 |
| --- | --- |
| Solid 1.9 / Solid 2 | `onOpenChange={…}` |
| React 19 | `onopenchange={…}` |
| 素の JavaScript | `addEventListener('openchange', …)` |

ほかの名前を選ばない理由は次のとおり。

- **大文字を含む名前(`openChange`)**: Solid 2 では宣言的に受けられない
- **ハイフンを含む名前(`open-change`)**: 3つの版で受けられるが、TypeScript がハイフンを含む属性名を検査しないので、書き間違いに気づけない

### 出し方

- `input` / `change` には `detail` を付けず、値は要素から読む。ネイティブの要素と同じ書き方になり、React の合成イベント(`e.detail` が無い)でも動く。`CustomEvent` にすると、`onChange` の型とも合わない
- 独自イベントの `detail` は、変わったプロパティと同じ名前を持つオブジェクトにする(`open` なら `{ open }`、値なら `{ value }`)
- `bubbles: true` にする。バブルしないと、`onClick` / `onInput` などの書き方では届かない版がある
- 独自イベントは `composed: false` にする。部品はホスト要素から出すので、アプリには届く
- 中のネイティブの `change` は Shadow DOM の外に出ない。値を持つ部品は、ホストから出し直す。`input` はそのまま外に出るので、二重に出さない
- バブルするので、入れ子にした部品(Dialog の中の Select など)の `openchange` は外側にも届く。受ける側は `event.target === event.currentTarget` で見分ける
- 取り消しは、ネイティブのイベントの `preventDefault()` に任せる。独自イベントは、起きた後の通知だけに使う(`sortchange` は、アプリへの依頼なので例外)

## 差し込み

| slot | 用途 |
| --- | --- |
| (既定) | 中身。ボタンの文言など |
| `prefix` / `suffix` | 文字の前後のアイコンや単位 |
| `content` | Tooltip の文言 |
| `header` | Card の見出し。要素の段階(`<h2>` など)はアプリが選ぶ。Table では見出しの行 |
| `footer` | Dialog と Card の下に並べるボタン |
| `label` / `help` / `error` | 同じ名前の属性では足りないとき(リンクや強調を含む場合)に使う。両方あれば slot を優先する |

- `::part()` は原則として公開しない。色と書体のトークンでは足りない例が出たら、個別に検討する
- slot 名も公開した名前として扱う
- Icon の図形の名前も同じ。Lucide が名前を変えても合わせず、変えるときは[非推奨にする手順](#非推奨にする手順)を踏む

## 名前の接頭辞

- タグは `lzt-`、トークンは `--lzt-` で始める
- 属性・イベント・slot には接頭辞を付けない

## 旧い名前との差分

### Button([#63](https://github.com/Logta/lzt/issues/63) で移行済み)

旧い名前は非推奨として動く。0.2.0 で消す([#133](https://github.com/Logta/lzt/issues/133))。

| 旧 | 規約 | 見た目 |
| --- | --- | --- |
| `variant` の指定なし | 指定なし(`variant="outline" tone="neutral"` と同じ) | 変わる(灰色の塗り → 枠線) |
| `variant="default"` と明示 | `variant="solid" tone="neutral"` | 同じ |
| `variant="primary"` | `variant="solid" tone="accent"` | 同じ |
| `variant="secondary"` | `variant="outline" tone="neutral"` | 変わる(濃い灰色の塗り → 枠線) |
| `variant="success"` | `variant="solid" tone="success"` | 同じ |
| `variant="danger"` | `variant="solid" tone="danger"` | 同じ |
| `size="small"` / `medium` / `large` | `size="sm"` / `md` / `lg` | 高さが 32 / 40 / 48px になる |
| `label="保存"` | 中身に書く: `<lzt-button>保存</lzt-button>` | 同じ |
| `button-click` | `click` | — |
| (無い) | `loading`、`prefix` / `suffix` の slot | — |

`variant` を指定していないボタンは、通常の操作に合わせて枠線に変わる。旧い値が使われたわけではないので、`console.warn` では知らせられない。変更履歴に、見た目が変わることと、今の見た目を残す書き方(`variant="solid"`)を書く。

`secondary` の濃い塗りに当たる組み合わせは用意しない。主となる操作と同じ強さに見え、「主となる操作は1つだけ強く見せる」に反するため。

`button-click` を `click` に変えると、取り消し方も `event.preventDefault()` だけになる。

### Dropdown([#66](https://github.com/Logta/lzt/issues/66) で `lzt-select` に移行済み)

| 旧 | 規約 |
| --- | --- |
| `lzt-dropdown` / `lzt-dropdown-item` | `lzt-select` / `lzt-option` |
| `label`(未選択のときの表示) | `placeholder`。`label` は見出しに使う |
| `change` の `detail.value` | `event.currentTarget.value` |
| `change` の `detail.previousValue` / `detail.label` | 無くす。必要ならアプリが前の値を持つ |
| `options`(属性の JSON も読む) | プロパティだけで受け取る |
| `lzt-dropdown-item` の `selected` | 無くす(一覧の表示に使われていない)。選択は `value` で表す |
| (無い) | `name`、`disabled`、`required`、`invalid`、`help`、`error`、`open`、`openchange` |

`lzt-dropdown` の動きは変えずに非推奨とし、0.2.0 で消す。新しい規約は `lzt-select` だけに適用する。同じタグのまま `label` の意味を変えると、既存の画面が黙って壊れる。

## 非推奨にする手順

公開した名前(タグ・属性・属性の値・プロパティ・イベント・slot・トークン)を変えるときは、次の順に進める。

1. 新しい名前を足し、旧い名前もそのまま動くようにする。両方が指定されたら、新しい方を優先する
2. 旧い名前を、型定義の `@deprecated`・README・変更履歴で、移行先とともに示す。README と変更履歴には、消す版も書く
3. 旧い名前が使われたら、`console.warn` で移行先を知らせる。同じ名前については、ページごとに1回だけにする
4. 消すのは、非推奨にした版より後の版にする。0.x の間は次のマイナー以降、1.0 以降は次のメジャー以降

`button-click` のように部品が出すイベントは、使われているかを部品から判断できないので、警告は出さず、2 だけを行う。

版の付け方は [ADR 0002](../adr/0002-distribution.md#版の付け方) にある。

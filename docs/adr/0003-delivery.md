# ADR 0003: 部品はすべて Web Components で提供し、レイアウトと文字組みは提供しない

- 状態: 提案([#50](https://github.com/Logta/lzt/issues/50))。PR のマージで採用とする
- 日付: 2026-12-27
- 対象: 部品の提供の仕方

## 決めること

lzt は Lit の Web Components で、部品の中身は Shadow DOM にある。アプリの Panda CSS や Tailwind のクラスは、その内側に届かない。React・Solid・素の HTML で同じ部品を使うには共通の核が要るが、Badge や Card のように振る舞いの無いものまで、Web Components にするか。

## 決定

| 区分 | 部品 | 提供の仕方 |
| --- | --- | --- |
| 部品 | Button、入力部品、Select、Combobox、Switch、Slider、Dialog、Tooltip、**Badge、Card** | Web Components(`<lzt-badge>`)。React にはラッパーも出す |
| レイアウトと文字組み | Box、Stack、Heading、Text | 提供しない。トークンを CSS 変数・Panda CSS・Tailwind のテーマで渡す |

見た目だけの部品も、CSS クラスでは提供しない。

## 比べた案

| | (a) すべて Web Components(決定) | (b) Solid 版と React 版を別に実装し、トークンと CSS だけ共有 | (c) 見た目だけの部品は CSS クラス |
| --- | --- | --- | --- |
| 実装の数 | 1つ | 部品ごとに2つ以上。素の HTML 用も要る | 1つ |
| 操作とアクセシビリティの揃いやすさ | 揃う | 実装ごとにずれうる。テストも実装の数だけ要る | 揃う |
| 形を守れるか | 仕組みで守れる | 守れない | CSS クラスの分は、約束で守るしかない |
| 書き方 | どの部品も同じ。`tone` などに型が付く | 仕組みごとにいちばん自然 | Badge と Card だけ違う。クラス名の間違いに気づけない |
| スクリプトが動くまで | 中に書いた文字だけが見える | 仕組みによる | Badge と Card は、すぐに形になる |
| 要素の選び方 | 意味のある要素で外側を包む | 自由 | 好きな要素に付けられる |

- **(b) を選ばない理由**: 利用側が React・Solid 1.9・Solid 2・素の HTML に分かれていて、同じ部品を何度も作ることになる。型とイベントの受け渡しの手当ては、[検証](../design/framework-interop.md)で足りるとわかっている
- **(c) を選ばない理由**: [「アプリが変えるのは色と書体だけ」](../design/principles.md#アプリが変えるのは色と書体だけ形と振る舞いはライブラリが持つ)を、Badge と Card だけ仕組みで守れない。スクリプトを待たずに形になる利点はあるが、同じ画面のほかの部品も待つので、効果は小さい

## Badge と Card の決まり

- ホスト要素に role を付けない。意味が要るときは、アプリが外側の要素で付ける

  ```html
  <ul>
    <li><lzt-card>…</lzt-card></li>
  </ul>
  ```

- 部品は外側に margin を持たない
- Badge は、色だけで意味を伝えない。必ず文字を入れる
- 一覧に多く並ぶので、数百個を並べたときの描画の時間を、[#64](https://github.com/Logta/lzt/issues/64) で測る

属性と slot、カード全体を押せるようにするときの書き方は、[#64](https://github.com/Logta/lzt/issues/64) で決める。

## Shadow DOM のために、アプリからできなくなること

| できないこと | 代わりの手段 |
| --- | --- |
| クラスや CSS で、部品の中身(高さ・余白・角丸)を変える | 変えられないのは意図したもの。大きさは `size`、見せ方は `variant` と `tone` から選ぶ |
| アプリ全体の CSS(`button { … }` やリセット)を、部品の中に効かせる | 色と書体をトークンで指定する。`--lzt-*` は Shadow DOM の内側にも届く |
| 部品の中の要素を、`querySelector` で直接触る | プロパティ・イベント・slot を使う |
| 外側の要素の `id` を、部品の中から `aria-labelledby` などで指す | `label`・`help`・`error` か、`aria-label` を使う。外側の `<label>` は使える |

部品の**外側**の余白・幅・配置は、アプリのクラスで自由に決めてよい。slot に入れた要素も、アプリの CSS で書ける。

## 影響

- 新しい部品は、[採用の基準](../design/scope.md#採用の基準)を満たせば Web Components で作る。提供の仕方を部品ごとに選ばない
- 並べ方や文字の大きさだけのものは、部品にしない

## 見直すとき

- Badge や Card を多く並べる画面で、描画の遅さが問題になったとき
- 利用側が React か Solid のどちらか1つにまとまったとき
- サーバーでの描画に対応するとき

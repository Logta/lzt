# ADR 0004: Solid には型だけを、React にはラッパーを配る

- 状態: 提案([#69](https://github.com/Logta/lzt/issues/69))。PR のマージで採用とする
- 日付: 2026-12-27
- 対象: React と Solid のアプリでの、部品の型と書き方

## 決めること

Web Components は、React でも Solid でもそのまま動く。ただし、型が無いと TypeScript のアプリでは書けず、値の渡し方は版ごとに違う。型だけを配るか、部品を包んだラッパーを配るかを決める。

## 決定

| 対象 | 配るもの | 入口 |
| --- | --- | --- |
| React 19 | ラッパー(`@lit/react`)。今のまま残す | `@logta/lzt/react/部品名` |
| Solid 1.9 | JSX の型 | `@logta/lzt/solid/v1` |
| Solid 2 | JSX の型 | `@logta/lzt/solid/v2` |

### React のラッパーを残す理由

React 19 は、型の宣言さえあれば `<lzt-button>` と直接書いても、値もイベントも届く。それでも残す。

| | ラッパー | 型だけ |
| --- | --- | --- |
| 部品の読み込み忘れ | import しないと書けない | 型は通り、画面では何も起きない |
| 部品の読み込みが描画より遅いとき | 起きない | 最初の配列や関数が失われる([検証](../design/framework-interop.md#props)) |
| `openchange` | `onOpenChange` | `onopenchange` |
| `onChange` の値 | `event.currentTarget` に部品の型が付く | React の合成イベントの型になる |
| 大きさ | `@lit/react` が約 0.8KB(gzip)と、部品ごとに 0.5KB 未満 | 0 |

型だけの入口は足さない。書き方が2つあると、どちらを使うかをアプリごとに決めることになる。

### Solid を型だけにする理由

Solid は、カスタム要素の書き方を JSX の一部として持っていて、`onOpenChange` も `prop:` も使える。ラッパーを作ると、2つの版のコンパイル結果を別々に配ることになる。

入口を版ごとに分けるのは、JSX の型の置き場所が違うため(1.9 は `solid-js`、2 は `@solidjs/web`)。1つにまとめると、使わない版のモジュールが見つからず型エラーになる。

## 型の決まり

- **実際に効く書き方だけを許す。** Solid 1.9 は、式で渡す値の名前を小文字にしたプロパティに入れる。`readonly={…}` や `closedby={…}` は黙って無視されるので型エラーにし、`prop:readOnly` を使わせる
- **部品のクラスから導く。** プロパティを足せば、Solid の型も変わる。手で書く一覧は、タグの名前だけにする
- 非推奨の Dropdown には、Solid の型を付けない

Custom Elements Manifest は作らない。型を導く元はクラスで足り、今の利用側に、ほかの用途が無い。

## ずれの検査

CI で、ビルドした型を使うコードを `tsc` にかける(`packages/types-*`)。通るべき書き方と、エラーになるべき書き方の両方を置く。

| 対象 | 見つけるもの |
| --- | --- |
| Solid 1.9、Solid 2 | 型の誤り。版ごとの書き方の違い |
| React | 部品のプロパティに足したが、ラッパーの props に書き忘れたもの |

値とイベントが実際に届くかは、`packages/test-solid-*` と `packages/test-jsdom` が見る([範囲](../design/framework-interop.md#ci-で確かめていること))。

## 影響

- `solid-js` と `@solidjs/web` を、任意の peer 依存に加える。pnpm では、これが無いとライブラリの型から見つけられない
- 型は、すべてのタグを一度に宣言する。部品の読み込み(`import '@logta/lzt/wc/button'`)を忘れても型は通る

## 見直すとき

- React 18 以前の対応をやめ、React の型だけの書き方がラッパーと同じくらい安全になったとき
- Solid で、読み込み忘れの不具合が繰り返し起きたとき

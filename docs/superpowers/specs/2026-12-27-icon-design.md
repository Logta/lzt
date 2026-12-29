# lzt-icon の設計

- 状態: 承認済み(2026-12-27)
- 日付: 2026-12-27
- 前提: GitHub の `main`(2026-12-27 時点)。Badge・Card・Solid の型が入った版

## 目的

アプリのアイコンを `<lzt-icon>` に寄せ切り、アプリから Lucide への依存を外す。React・Solid 1.9・Solid 2・素の HTML で、同じ書き方・同じ大きさ・同じ読み上げの扱いにする。

今は、Logta の6アプリが `lucide-solid` か `lucide-react` を使い、大きさを 12〜32px で直接書いている。読み上げの対象から外す `aria-hidden` を、コードに書いているアプリと書いていないアプリがある。Solid 2 では別のパッケージ(`@lucide/solid`)が要る。

## 使い方

```html
<lzt-icon name="play"></lzt-icon>
<lzt-button><lzt-icon slot="prefix" name="plus"></lzt-icon>追加</lzt-button>
<lzt-button variant="ghost" aria-label="閉じる"><lzt-icon slot="prefix" name="x"></lzt-icon></lzt-button>
<lzt-icon name="check" label="完了"></lzt-icon>
```

React は `import { Icon } from '@logta/lzt/react/icon'`、Solid は `import '@logta/lzt/wc/icon'` と今の型の入口で使う。

| プロパティ | 値 | 既定 | 動き |
| --- | --- | --- | --- |
| `name` | 下の45種類(`IconName` 型) | 空文字列 | 図形を選ぶ。知らない名前なら何も描かず、`console.warn` で名前ごとに1回知らせる |
| `label` | 文字列 | 空文字列 | 無ければ読み上げの対象外(`aria-hidden="true"`)。あれば `role="img"` と、その名前を付ける |

- **大きさ**: 周りの文字の 1.25 倍(`1.25em`)。Button と TextField の中の `<svg>` と同じ。Badge の中だけは、今の `<svg>` と同じ `1em` にする
- **大きく見せたいとき**: 空の画面などでは、文字と同じように `font-size` で変える。`size` は持たない
- **色**: 周りの文字色(`currentColor`)
- **線の太さ**: Lucide のまま。変える手段は用意しない
- **今の書き方**: slot に `<svg>` を直接置く書き方も、そのまま使える。lzt に無い図形はこれで置く

## 入れるアイコン(45種類)

activity, arrow-left, arrow-left-to-line, arrow-up-down, bird, bookmark, chart-column, check, chevron-down, chevron-right, chevron-up, copy, corner-down-right, disc-3, divide, external-link, house, magnet, mic, mic-off, minus, moon, mouse-pointer, pause, pen-line, play, plus, refresh-cw, rotate-ccw, rotate-cw, save, search, settings, square, step-forward, sun, trash, user, user-plus, users, volume-2, volume-x, vote, x, zap

- 名前は Lucide 1.96.0 の今の名前にする。アプリの旧い名前は、次のように置き換える: `Home` → `house`、`Edit3` → `pen-line`、`BarChart3` → `chart-column`、`Trash2` → `trash`
- 6アプリが使う47種類のうち、次の2つは入れない
  - `loader-circle`: 使っているのは Button の処理中の表示だけで、`lzt-button` の `loading` で足りる
  - `circle`: 使っているのは、ラジオボタンの印と状態を示す点だけ。どちらも塗りつぶした丸で、アイコンにする必要が無い

## 作り方の比較

| 案 | 良い点 | 弱点 |
| --- | --- | --- |
| **使う分だけ同梱(採用。利用者が選択)** | 書き方が1つで済む。素の HTML でも動く。図形のデータは gzip で約2KB | 追加には lzt の更新が要る |
| 全種類を個別に import | 2,212種類を使え、使った分だけが入る | import を忘れると何も出ない。素の HTML では別の手当てが要る |
| Lucide をそのまま使い、書き方だけ決める | lzt に足すものが無い | 版ごとにパッケージが違う。部品の外で大きさが揃わない |

全種類を一度に入れる案は、gzip で約99KBになるので外した。

## 実装の方針

- `lucide` を `devDependencies` に固定の版で入れ、`src/icon/icons.ts` で使う図形だけを import してビルドに含める。図形を写す手順やスクリプトは作らない
- `IconName` は、その一覧から導く。配る型に `lucide` への参照を残さない
- 入口は `wc/icon` と `react/icon`。素の HTML 用のバンドルにも入れる
- Solid の型の一覧(`src/solid/props.d.ts`)に足す。今の `InForm` は `name` を持つ部品をフォームの部品とみなすので、Icon に `form` が付かないように条件を直す
- `name` は、規約ではフォームでの名前を指す。Icon だけは図形の名前に使うことを `component-api.md` に書く

## ライセンス

Lucide は ISC で、一部の図形は Feather 由来の MIT。どちらも、著作権表示と許諾文を配布物に残せば再配布できる。

`dist/*/third-party-licenses.md` に両方の文面が入ることを、`check:package` で確かめる。

## 決まりの変更

- `scope.md`: Icon を部品の表に足す。図形は「汎用的なものなら、使うアプリは1つでもよい。業務に固有の図形とロゴは入れない」とする
- 図形の名前は公開した名前として扱う。Lucide が名前を変えても lzt では変えず、変えるときは非推奨の手順を踏む

## 確かめること

- 一覧の全アイコンが描画される。知らない名前で例外にならない
- `label` の有無で、読み上げの扱いが変わる。axe の違反が無い
- Button(3つの大きさ、アイコンだけ、`loading`)・TextField・Badge の中で、`<svg>` を直接置いたときと同じ大きさになる
- `name` と `label` を後から変えると反映される
- ビルドしたものを、React のラッパーと素の HTML のバンドルで使える
- Solid 1.9 と 2 で、名前の書き間違いが型エラーになる。実際の表示は、手元の最小のアプリで確かめる

## 今回やらないこと

- 各アプリの置き換え。lzt を公開した後に、アプリごとに行う
- 部品の内側にある図形(Select の矢印、Dialog の閉じるボタンなど)の置き換え
- 塗りつぶし・回転・動きの指定。塗りつぶした停止ボタンを使うアプリでは、塗りつぶした四角から枠だけの四角に変わる
- アプリが独自の図形を登録する仕組み

## 文書

README に Icon の節、Storybook に全アイコンの一覧と部品の中での例、変更履歴に追加の項目を書く。README と Storybook の Button の例は `<lzt-icon>` に書き換える。

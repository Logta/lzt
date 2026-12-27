# ADR 0002: `@logta/lzt` という1つのパッケージで、npm の公開レジストリから配る

- 状態: 採用([#52](https://github.com/Logta/lzt/issues/52))
- 日付: 2026-12-27
- 対象: 配布方法、パッケージ名、入口、版の付け方、依存の置き場所

## 決めること

別のリポジトリのアプリが、版を指定して取り込む方法。利用側には、公開と非公開のリポジトリがあり、公開アプリ3つのうち1つが pnpm、2つが bun を使う。

## 決定

1. npm の公開レジストリで配る
2. 名前は **`@logta/lzt`** にする。前の `@lzt/lit-components` は使わない
3. 1つのパッケージにまとめ、部品と版ごとの入口をサブパスで分ける。全部をまとめた入口は作らない
4. 版は semver に従う。0.x の間は、壊れる変更で minor を、それ以外で patch を上げる
5. `lit`・Zag.js は `dependencies`、`@lit/react` はビルドに含め、`react` は任意の `peerDependencies` にする

## 配布方法

| 方式 | 取得の認証 | pnpm | npm | bun | 版の範囲指定 | 判断 |
| --- | --- | --- | --- | --- | --- | --- |
| npm の公開レジストリ | 要らない | ○ | ○ | ○ | できる | 採用 |
| GitHub Packages | 公開のパッケージでもトークンが要る | — | — | — | できる | 不採用 |
| git 依存 | 公開リポジトリなら要らない | △ | × | × | できない | 不採用 |
| GitHub Releases に置いた tarball の URL | 公開リポジトリなら要らない | ○ | ○ | ○ | できない | npm に出す前の試用版に使う |

○と×は、`pnpm pack` で作った公開と同じ形のファイルと、git の URL を、pnpm 12・npm 11・bun 1.4 で実際に入れた結果。レジストリからの取得は試していない。

- **GitHub Packages**: 試用版の置き場所としても検討したが、使わない。利用側のすべての開発環境と CI に、classic の個人用トークンが要る([文書](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-npm-registry))
- **git 依存**: npm と bun の文書には、サブディレクトリを指定する方法が見つからない。リポジトリをそのまま指定すると、部品の無いルート(`lzt-ui`)が入った。pnpm は `#path:/packages/lit-components` で入るが、ビルドした `dist` が無いので読み込めない
- **tarball**: 3つのどれでも入った。**npm に公開する前の試用版は、これで配る**(2026-12-27、所有者が決定)。npm の版は取り消しにくいので、先に実際のアプリで試すため。import の書き方は npm と同じなので、移るときに直すのは `package.json` の1行だけ

npm に出した版は、72時間を過ぎると条件付きでしか取り消せず、同じ版の番号は二度と使えない([規則](https://docs.npmjs.com/policies/unpublish))。

## 名前

`@logta/lzt` に決めた(2026-12-27、所有者が確認)。

`@lzt` は使えない見込み。npm に問い合わせると、存在しないスコープは「Scope not found」になるが、`lzt` は存在する。

| 候補 | 使えるか | 評価 |
| --- | --- | --- |
| `@logta/lzt` | 使える。`@logta` では、所有者が `@logta/vitest-coverage-c2mcc` を公開済み | 採用。準備が要らず、GitHub の所有者名とも同じなので、GitHub Packages へ移っても名前を保てる |
| `@lzt/lit-components` | 使えない見込み | `lit-components` は、React や Solid 向けの入口とトークンも含む中身と合わない |
| `lzt` | 使えない | 別の人のパッケージがある |
| `@lzt-ui/…` など新しい組織 | 今は空いている | 組織を作り、管理する手間が増える。利用者が自分のアプリだけの間は、利点が無い |

タグの `lzt-*` と CSS 変数の `--lzt-*` は変えない。

## 入口

`package.json` の `exports` に1つずつ書く。書いていないパスは読み込めない。

| 入口 | 内容 | 状態 |
| --- | --- | --- |
| `./wc/部品名` | Web Components | ある |
| `./react/部品名` | React のラッパー | ある |
| `./tokens`、`./tokens.css` | トークン(TypeScript、CSS) | ある |
| `./bundle`、`./bundle/es` | 全部品の単体のバンドル(Go のテンプレートなど) | ある |
| `./solid/v1`、`./solid/v2` | Solid 1.9 と 2 の型([ADR 0004](0004-framework-types.md)) | ある |
| `./panda-preset`、`./tailwind.css` | スタイルの仕組み向けのトークン([使い方](../design/tokens.md#tailwind-v4-で使う)) | ある |

- issue の案にあった `.` は作らない。読み込んだ時点でタグを登録するので、使わない部品までアプリに残る
- React 版・Solid 版を別のパッケージに分けない。要素の定義が同じで、版を揃える手間だけが増える。使わない入口はアプリのバンドルに入らない

## 版の付け方

| 変更 | 0.x の間 | 1.0 から |
| --- | --- | --- |
| 壊れる変更 | minor(`0.1.3` → `0.2.0`) | major |
| 機能の追加 | patch | minor |
| 不具合の修正 | patch | patch |

壊れる変更は、公開した名前(タグ・属性・プロパティ・イベント・slot・トークン・入口)を消すか、意味や既定値を変えることと、対応する React や Solid の版を減らすこと。消す前に[非推奨にする手順](../design/component-api.md#非推奨にする手順)を踏む。

`^0.1.0` は `0.2.0` を含まないので、利用側が知らないうちに壊れる変更を受け取ることはない。変更は CHANGELOG に書き、壊れる変更には移行の手順を付ける。

公開は、`v0.1.0` のようなタグを push したときに GitHub Actions から行う。GitHub Releases に置いた後、同じファイルを npm にも公開する([手順](../release.md))。npm の側は、所有者が最初の1回を公開して設定を終えるまで、動かないようにしてある。`pnpm pack` で作ったファイルを公開する。パッケージのディレクトリで `npm publish` をそのまま使うと、`LICENSE` が抜け、`devDependencies` に `catalog:` が残る。npm の [trusted publishing](https://docs.npmjs.com/trusted-publishers) を使い、npm のトークンをリポジトリに置かない。設定はパッケージの設定画面で行うので、最初の1回は所有者が手元から公開する見込み。

## ライセンス

[MITNC-1.1](https://github.com/the-shop/mitnc/tree/v1.1)(MIT + No Capture License)にする(2026-12-27、所有者が決定)。文面は `v1.1` の原文のままで、著作権者だけを変えた。

- 条件に当てはまる AI 企業などを除き、商用を含めて MIT に近い条件で使える。`NC` は非営利(NonCommercial)の意味ではない
- 再配布するときは、同じライセンスを引き継ぐ
- OSI の定義するオープンソースではなく、SPDX の一覧にも無い。`package.json` の `license` は、npm の独自ライセンス用の書き方の `SEE LICENSE IN LICENSE` にする。ライセンスを自動で調べる道具では、未知のものとして扱われることがある
- 発行元は、GPL / AGPL のコードとは組み合わせられないとしている
- 公開するパッケージにも `LICENSE` の本文を入れる。リポジトリのルートにあるので、`pnpm pack` では入るが、`npm pack` では入らない(どちらも作って確かめた)

## 依存の置き場所

| パッケージ | 置き場所 | 理由 |
| --- | --- | --- |
| `lit` | `dependencies` | 利用側は Lit を意識しない。`^3` の範囲なので、アプリに Lit があっても1つにまとまりやすい |
| `@zag-js/*` | `dependencies` | Combobox の内部の部品。使わないアプリのバンドルには入らない |
| `@lit/react` | ビルドに含める(`devDependencies`) | 依存のままだと、Node.js では props を部品に渡さない版が選ばれ、jsdom で画面をテストするアプリで、部品が既定値のまま描画される([#114](https://github.com/Logta/lzt/issues/114))。0.1.0-beta.1 では `dependencies` だった |
| `react` | 任意の `peerDependencies`(18 か 19) | アプリと同じ1つの React を使う必要がある。React を使わないアプリでは要らない |

`@lit/react` を含めても、アプリに入る大きさは変わらない。`@lit-labs/ssr-react` を使った、サーバーでの部品の中身の描画はできなくなる(もともと対応していない)。

ビルドに含めた Lit や Zag.js の著作権表示は、`dist/*/third-party-licenses.md` に残す。圧縮するとコードからは消えるため。

## 影響

採用に合わせて、次を行った。

- 名前を `@logta/lzt` に変えた(入口・README・React のデモ・React 向けのビルド設定)
- `@lit/react` を `dependencies` に移した(後に、ビルドに含めるように変えた)
- `repository` と `publishConfig.access: public` を `package.json` に書いた
- 存在しない `custom-elements.json` を指していた `customElements` を消した
- 配る中身から `src` と、それを指す `.map` を外した。`tokens.css` は `dist` に置く
- `LICENSE` をパッケージのディレクトリにも置いた。公開する形のファイルを作り、`LICENSE`・入口・中身を CI で確かめる(`check:package`)

pnpm 12 は、公開から1日未満の版を既定で入れない。すぐに試す利用側では、`minimumReleaseAgeExclude` に `@logta/lzt` を加える。

## 見直すとき

- 自分のアプリ以外にも使われるようになり、個人のスコープが合わなくなったとき
- 部品に、公開できない内容が入るとき
- React 版か Solid 版だけの変更で、全体の版を何度も上げるようになったとき

## 確かめていないこと

- npm への実際の公開と、trusted publishing の設定
- trusted publishing を、最初の公開から使えるか(文書に記述が見つからない)

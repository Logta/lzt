# 公開の手順

`v` で始まるタグを push すると、[GitHub Actions](../.github/workflows/release.yml) が検査をして、[Releases](https://github.com/Logta/lzt/releases) にパッケージのファイルを置く。npm への公開を有効にすると、同じファイルを npm にも公開する。

1. PR で、次の2つを変えて `main` にマージする
   - `packages/lit-components/package.json` の `version`。上げ方は [ADR 0002](adr/0002-distribution.md#版の付け方)
   - `CHANGELOG.md` に、`## 版 (日付)` の節。Releases の説明文になる
2. `main` の CI が成功したら、そのコミットにタグを付けて push する

   ```bash
   git fetch origin
   git tag v0.1.0-beta.1 origin/main
   git push origin v0.1.0-beta.1
   ```

3. Actions の Release が成功したら、Releases の URL から入れて確かめる

`0.1.0-beta.1` のように `-` を含む版は、試用版(Pre-release)になる。

## npm への公開を始めるとき

npm の [trusted publishing](https://docs.npmjs.com/trusted-publishers/) を使い、npm のトークンはリポジトリに置かない。設定はパッケージの設定画面で行うので、最初の1回だけ、所有者が手元から公開する。

1. npm で、スコープ `@logta` を使えるアカウント(ユーザー名か組織の名前が `logta`)に、2要素認証を付けてログインする
2. Releases にある版のファイルを、そのまま公開する。リポジトリで `npm publish` を引数なしで実行しない。`LICENSE` が抜け、依存の版が書き換わらない

   ```bash
   npm login
   npm publish https://github.com/Logta/lzt/releases/download/v0.1.0/logta-lzt-0.1.0.tgz --access public
   ```

3. npm のパッケージの設定で、Trusted Publisher に GitHub Actions を加える。持ち主は `Logta`、リポジトリは `lzt`、ワークフローは `release.yml`(パスは付けない)。Allowed actions で `npm publish` を許可する。既定では、確認待ちに置く `npm stage publish` しかできない
4. GitHub のリポジトリの設定(Secrets and variables → Actions → Variables)に、`NPM_PUBLISH` を `true` で加える

**3 は、次の版のタグを push する直前に行う。** 登録してから2日以内に最初の公開が成功しないと、期限が切れる。切れたら、消して登録し直す。設定の間違いは、公開するときまで分からない。

次のタグから、npm にも自動で公開される。`-` を含む版には `beta` のタグが付くので、`pnpm add @logta/lzt` では入らない。最初に公開した版だけは、npm が必ず `latest` にする。**最初の公開には、`-` を含まない版を使う。**

## 失敗したとき


次のときは、ファイルを置く前に止まる。

- タグと `package.json` の版が違う
- `CHANGELOG.md` に、その版の節が無い
- タグの付いたコミットが `main` に無い
- テストか、パッケージの中身の検査に失敗した

npm への公開だけが失敗したときは、Actions で失敗したジョブだけをやり直す。

**一度置いたファイルは差し替えない。** 利用側の lockfile にはファイルのハッシュが残り、差し替えると入らなくなる。直すときは、`0.1.0-beta.2` のように次の版を出す。

# 公開の手順

`v` で始まるタグを push すると、[GitHub Actions](../.github/workflows/release.yml) が検査をして、[Releases](https://github.com/Logta/lzt/releases) にパッケージのファイルを置く。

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

## 失敗したとき

次のときは、ファイルを置く前に止まる。

- タグと `package.json` の版が違う
- `CHANGELOG.md` に、その版の節が無い
- タグの付いたコミットが `main` に無い
- テストか、パッケージの中身の検査に失敗した

**一度置いたファイルは差し替えない。** 利用側の lockfile にはファイルのハッシュが残り、差し替えると入らなくなる。直すときは、`0.1.0-beta.2` のように次の版を出す。

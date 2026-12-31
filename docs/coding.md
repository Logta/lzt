# 書き方の決まりと検査

コードの書き方をそろえ、型検査・lint・format を CI で自動で確かめるための決まり。

## 道具とコマンド

| 役割 | 道具 | コマンド | 設定ファイル |
| --- | --- | --- | --- |
| lint | `oxlint` + `oxlint-tsgolint`(`--type-aware`) | `pnpm lint` | `.oxlintrc.json` |
| format | `oxfmt` | `pnpm format` / `pnpm format:check` | `.oxfmtrc.json` |
| 型検査 | TypeScript 7(`tsc`) | `pnpm typecheck` | `{packages,tests}/*/tsconfig*.json` |

- `oxlint` と `oxfmt` を選んだ理由: すでに Vite 8 と TypeScript 7 を使っており、Oxc 系のツールチェインで揃うため。`oxlint --type-aware` で TS7 の型情報を使った lint まで高速に回せる
- 生成物(`tokens.css`・`internal-tokens.css`・`tailwind.css`・`panda-preset.ts`・`tokens.ts`・`dist`・`storybook-static`)は lint・format の対象から外す

## 整形

既存の書き方に合わせて、`.oxfmtrc.json` で次を固定する。

- セミコロンは付けない(`semi: false`)
- 文字列はシングルクォート(`singleQuote: true`)
- 末尾カンマは付けない(`trailingComma: "none"`)
- 引数が1つのアロー関数は括弧を付けない(`arrowParens: "avoid"`)
- 1行の目安は120字(`printWidth: 120`)
- Lit の `html\`...\`` / `css\`...\`` テンプレート内は自動整形しない(`embeddedLanguageFormatting: "off"`。空白の追加で `textContent` やレイアウトが変わるのを防ぐため)

## TypeScript と型検査

`pnpm typecheck` で、すべてのパッケージを TypeScript 7 で検査する。ビルドした型を読むパッケージがあるので、先に `pnpm build` を実行する。

- `packages/lit-components/tsconfig.json`: ライブラリ本体(`src` からテスト・Storybook・`for-react.ts` を除いた範囲)を検査する。`strict` に加え、`noUnusedLocals`・`noUnusedParameters`・`noImplicitOverride`・`noFallthroughCasesInSwitch`・`noUncheckedIndexedAccess` を有効にする
- `packages/lit-components/tsconfig.check.json`: テスト・`*.stories.ts`・`for-react.ts`・`dist-test`・`.storybook`・`vitest*.config.ts` を含めて検査する(`src/solid/v1.d.ts` は `tests/types-solid-1` で検査する)。`lib` はここだけ `ES2023` にする。本体は `ES2020` のままにして、新しい API が配布物に混じるのを型で防ぐ
- `tests/test-*`・`tests/types-*`: ビルドしたライブラリを使う側として検査する
- `any` は使わない(`typescript/no-explicit-any: error`)。外部ライブラリの型が合わないときは `unknown` と型ガードで絞る
- 継承先のメソッドや `static styles` には `override` を付ける

## コメントの言語

| 場所 | 言語 | 例 |
| --- | --- | --- |
| TypeScript の公開 API の JSDoc(クラス・プロパティ・イベント・Storybook の説明) | 日本語 | `/** 処理中。押しても何も起きないが、フォーカスは失わない */` |
| TypeScript の実装コメント(`//`・内部ヘルパーの JSDoc) | 英語 | `// On the host, so that click() works like on a native button` |
| CSS のコメント(`/* ... */`) | 日本語 | `/* 端まで広げた画像などを、角丸で切る */` |
| 文書(`docs/`・`README.md`) | 日本語 | — |

CSS のコメントは、部品の見た目の意図や制約を設計文書(`docs/design/`)と同じ言葉で追えるように、新しく書く分は日本語に揃える。既存の英語コメントは、該当箇所を直したついでに揃えてよい。

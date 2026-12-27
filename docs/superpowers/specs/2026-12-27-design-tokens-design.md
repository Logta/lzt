# デザイントークンの設計(寸法と色)

状態: 確認待ち(寸法は 2026-12-27 に承認済み。色・dark・フォーカス表示を追加)

## 目的

部品の余白・高さ・文字サイズ・行の高さ・角丸をトークンから取り、横に並べたボタンと選択欄が揃うようにする。色は用途ごとのトークンにし、アプリが安全に変えられるようにする。
[デザイン原則](../../design/principles.md)の「揃える。崩すなら理由を持つ」と、設計方針の「部品の CSS に、生の色や寸法を書かない」を実装に反映する。

## 範囲

- 対象: `lzt-button` と `lzt-dropdown`(項目を含む)
- 対象外: 文字の太さ・影・動きのトークン、dropdown への `size` 追加、デモ画面の余白の置き換え
- 避けること: アプリの Tailwind の設定で部品の余白が変わること、使う予定のないトークンを増やすこと

作業中の Tailwind への移行を前提にする。移行の変更が固まってから着手する。

## 検討した案

| 案 | 内容 | 判断 |
| --- | --- | --- |
| A. 共通の段階だけ | 全部品が共通の段階から直接選ぶ | 部品ごとに別の段を選んでも、ずれに気づけない |
| **B. 共通の段階＋部品用** | A に加え、操作部品で共有する余白と高さを置く | **採用**。サイズごとの寸法を1か所で決められる |
| C. 用途別に細かく | card・section などの用途も用意する | 部品が2つの今は早い |

## トークン

### 共通の段階

padding・gap・margin で共有する。今の部品で使う値だけを置き、必要になったら足す。

| 名前 | 値 |
| --- | --- |
| `--lzt-space-1` | `0.25rem` |
| `--lzt-space-1-5` | `0.375rem` |
| `--lzt-space-2` | `0.5rem` |
| `--lzt-space-3` | `0.75rem` |
| `--lzt-space-4` | `1rem` |
| `--lzt-space-6` | `1.5rem` |

### 操作部品用

ボタン・選択欄と、今後足す入力欄で共有する。余白は共通の段階を参照する。

| サイズ | `--lzt-control-padding-x-*` | `--lzt-control-padding-y-*` | `--lzt-control-min-height-*` |
| --- | --- | --- | --- |
| `sm` | `space-3` | `space-1` | `2rem` |
| `md` | `space-4` | `space-1-5` | `2.5rem` |
| `lg` | `space-6` | `space-2` | `3rem` |

文字と角丸も、今と同じ値でトークンにする。

| 名前 | 値 |
| --- | --- |
| `--lzt-control-font-size-sm / md / lg` | `0.875rem / 1rem / 1.125rem` |
| `--lzt-control-line-height` | `1.5`。文字の拡大に合わせて伸びるよう、倍率で持つ |
| `--lzt-radius-md` | `0.375rem` |

行の高さと文字サイズは高さの一部なので、余白だけを固定してもアプリの設定で高さがずれる。余白だけを直した試作では、アプリが `--leading-normal: 3` と `--text-base: 2rem` を指定すると、ボタン medium が 110px、dropdown が 62px になった。

高さは最小値で決め、文字の拡大や折り返しでは伸びるようにする。上下の余白は、文字と枠線を足しても最小の高さに収まるよう、今より1段ずつ小さくする。

### 色

用途ごとに名前を付ける。色名(`blue-600` など)のトークンは持たない。寸法と違い、アプリが変えてよい。

| 用途 | `--lzt-color-` に続く名前と既定値 |
| --- | --- |
| 主な操作 | `primary` `#2563eb` / `primary-hover` `#1d4ed8` / `on-primary` `#ffffff` |
| 控えめ(`default`) | `neutral` `#e5e7eb` / `neutral-hover` `#d1d5db` / `on-neutral` `#1f2937` |
| 濃い控えめ(`secondary`) | `neutral-strong` `#4b5563` / `neutral-strong-hover` `#374151` / `on-neutral-strong` `#ffffff` |
| 成功 | `success` `#15803d` / `success-hover` `#166534` / `on-success` `#ffffff` |
| 危険 | `danger` `#dc2626` / `danger-hover` `#b91c1c` / `on-danger` `#ffffff` |
| 面 | `surface` `#ffffff` / `surface-hover` `#f3f4f6` / `surface-selected` `#eff6ff` |
| 文字 | `text` `#111827` / `text-selected` `#2563eb` |
| 線・フォーカス | `border` `#6b7280` / `border-hover` `#374151` / `focus` `#2563eb` |

WCAG 2.2 AA を満たすため、次の色を変える。ほかの色の組み合わせは、今の色のままで基準を満たす。

| 箇所 | 今 | 変更後 | 目安 |
| --- | --- | --- | --- |
| success の文字と背景 | 3.30 | 5.02(ホバーは 7.13) | 4.5 |
| dropdown の枠線と白 | 1.47 | 4.83(ホバーは 10.31) | 3 |
| フォーカス枠と白 | success で 2.28 | 5.17(全部品で共通) | 3 |

#### dark

次の色だけ、dark 用の既定値を持つ。ほかは light と同じ値を使う。

| 名前 | dark |
| --- | --- |
| `neutral` / `neutral-hover` / `on-neutral` | `#374151` / `#4b5563` / `#f9fafb` |
| `neutral-strong` / `neutral-strong-hover` | `#6b7280` / `#4b5563` |
| `surface` / `surface-hover` / `surface-selected` | `#111827` / `#1f2937` / `#172554` |
| `text` / `text-selected` | `#f9fafb` / `#60a5fa` |
| `border-hover` / `focus` | `#9ca3af` / `#60a5fa` |

切り替えは CSS の `color-scheme` に従う。部品に専用の属性やクラスは足さない。

| アプリの指定 | 部品 |
| --- | --- |
| 指定なし | light のまま。今のアプリの見た目が、OS の設定で急に変わらない |
| `color-scheme: dark` | dark。ページの一部の範囲だけにも指定できる |
| `color-scheme: light dark` | OS の設定に従う |

検討したほかの方法:

- `.dark` クラスや `data-theme` で切り替える: Shadow DOM の中から祖先のクラスを見る必要があり、アプリごとに名前も違う
- OS の設定だけに従う(`prefers-color-scheme`): dark に対応していないアプリの中で、部品だけが暗くなる

### フォーカス表示

影で描く枠をやめ、`outline` の 2px を部品から 2px 離して描く。ハイコントラスト表示では影が描かれず、標準の枠線も消しているため、今の作りではフォーカスが見えなくなる。表示の条件は `:focus-visible` にし、マウスで押したボタンには出さない。

## 見た目の変化

文字の大きさが既定(1rem = 16px)で、1行のときの計算値。

| 部品 | 今 | 変更後 |
| --- | --- | --- |
| ボタン small | 33px | 32px |
| ボタン medium | 40px | 40px |
| ボタン large | 51px | 48px |
| dropdown | 行の高さが未指定のため、環境で変わる | 40px |

色は、success のボタンが濃い緑に、dropdown の枠線が濃い灰色になる。フォーカス枠は、全部品で同じ青の線になる。

## 作り

- **定義:** `src/styles/tokens.css` を新しく作り、`:root, :host { ... }` に寸法のトークンを書く。文書に読み込めば `:root`、部品に埋め込めば `:host` に効くので、値の定義は1か所で済む
- **部品への埋め込み:** `BaseElement` の共通スタイルに含める。`:host` に値を持つため、アプリが `:root` で変えても部品には影響しない。`lzt-button { --lzt-space-4: ... }` のような直接の上書きは防げないため、対象外の使い方として文書に書く
- **色の既定値:** `:host` には定義せず、`@theme inline reference` に `var(--lzt-color-primary, #2563eb)` の形で書く。`:host` に置くと、アプリが `:root` などで変えた値が届かなくなる。dark を持つ色は `light-dark(light の値, dark の値)` にする
- **色は `tokens.css` に入れない:** Vite の既定のビルドは `light-dark()` を別の書き方に変換する。色を配ると、アプリ側のビルドで変換され、部品の背景が透明になることを試作で確認した。部品と同じ色を画面でも使いたいアプリは、`--lzt-color-*` を自分で定義し、部品と画面の両方に効かせる
- **ビルドの対象:** 同じ変換を防ぐため、4つの Vite の設定と Storybook で `build.cssTarget` を `chrome123`・`edge123`・`firefox120`・`safari17.5` にする。これが対応ブラウザの下限になるため、README に書く
- **Tailwind の既定の色:** 無効にする。アプリの `--color-*` は部品に影響しなくなる
- **動き:** ボタンの `transition-all` を背景色と拡大縮小だけに絞り、フォーカス枠をすぐに出す
- **配布:** `package.json` の `exports` に `./tokens.css` を足し、アプリが自分の画面の余白を揃えるときに参照できるようにする
- **Tailwind:** `tailwind.css` で既定の余白・文字サイズ・行の高さ・角丸を無効にし、上のトークンだけを `@theme inline reference` で登録する。`px-4` は `var(--lzt-space-4)`、`px-control-x-md` は `var(--lzt-control-padding-x-md)` になる
- **部品:** ボタンと dropdown の開閉ボタンを、操作部品用のトークンに置き換える。両方とも行の高さを 1.5、枠線を 1px にする(ボタンの枠線は透明)。dropdown は `md` を使う
- **dropdown の項目:** 左右は `control-x-md` で開閉ボタンの文字と揃え、上下は `space-2` のままにする
- **既定の `--spacing` に頼るほかのクラス:** `size-0`・`inset-x-0` のために `0` を登録する。一覧の最大の高さ `max-h-60` は余白ではないため、`max-h-[15rem]` と書く
- **旧トークン:** `--spacing-*` は部品のどこからも参照されておらず、作業中の Tailwind への移行ですでに削除されている。部品の中に置いた要素からは参照できたため、変更の説明に移行先を書く

## 余白の決まり

`principles.md` の設計方針に足す。

- 部品は外側に margin を持たない。部品同士の間隔は、置く側が `gap` などで決める
- 余白に `px-[13px]` のような直接の値を書かない。段階にないクラスは CSS が生成されず、エラーも出ないため、検査で見つける

## 確認方法

CSS の出力は `node:test` の小さな検査で、高さは実際の画面で確かめる。検査は依存を増やさない。

- 型検査と3種類のビルドが通る
- 出力した CSS に、Tailwind の既定の余白・文字サイズ・行の高さ・角丸の変数が残っていない
- 部品で使っている寸法のクラスが、すべて CSS に出力されている
- ボタン medium と dropdown を並べ、高さがどちらも 40px になる。行の高さを変えたページでも同じになる
- ページの `:root` で、Tailwind の既定の寸法と `--lzt-*` の寸法を変えても、部品の寸法が変わらない
- `:root` と、ページの一部の範囲のどちらで色のトークンを変えても、部品に反映される。`--color-*` を変えても影響しない
- light と dark の両方で、既定の色の組み合わせが上のコントラストの目安を満たすことを検査で確かめる
- `color-scheme` の指定なし・`light`・`dark`・`light dark` で、上の表のとおりに切り替わる。`tokens.css` を読み込まなくても同じになる
- 出力した CSS で `light-dark()` が変換されていない
- ハイコントラスト表示で、フォーカス枠とボタンの輪郭が見える
- 文字を 200% に拡大しても、文字が切れない

## 実装時に決めてよいこと

- CSS ファイルの読み込み方と、Tailwind での登録の書き方
- Storybook にトークンの一覧を載せるかどうか

// tokens/tokens.json から、CSS と TypeScript を生成する。
//   node scripts/tokens.mjs           生成する
//   node scripts/tokens.mjs --check   生成物が最新でなければ失敗する(CI 用)
import { existsSync, globSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const source = JSON.parse(readFileSync(resolve(root, 'tokens/tokens.json'), 'utf8'))

const outputs = {
  publicCss: 'src/styles/tokens.css',
  internalCss: 'src/styles/internal-tokens.css',
  typescript: 'src/tokens.ts',
  tailwind: 'src/styles/tailwind.css',
  panda: 'src/panda-preset.ts'
}

const toCss = {
  color: value => value,
  dimension: ({ value, unit }) => `${value}${unit}`,
  duration: ({ value, unit }) => `${value}${unit}`,
  number: value => String(value),
  fontWeight: value => String(value),
  fontFamily: value =>
    [value]
      .flat()
      .map(name => (/^[\w-]+$/.test(name) ? name : `'${name}'`))
      .join(', '),
  cubicBezier: value => `cubic-bezier(${value.join(', ')})`,
  shadow: value =>
    [value]
      .flat()
      .map(({ offsetX, offsetY, blur, spread, color }) =>
        [
          ...[offsetX, offsetY, blur, spread].map(length => (length.value === 0 ? '0' : toCss.dimension(length))),
          color
        ].join(' ')
      )
      .join(', ')
}

const tokens = Object.entries(source).flatMap(([group, { $type, $description: _description, ...members }]) =>
  Object.entries(members).map(([name, { $value, $extensions }]) => {
    if (!toCss[$type]) throw new Error(`${group}.${name}: 未対応の $type です: ${$type}`)
    const { dark, mix, internal = false } = $extensions?.lzt ?? {}
    if (group === 'color' && !dark) throw new Error(`color.${name}: dark の値がありません`)
    return { group, name, value: toCss[$type]($value), dark, mix, internal }
  })
)
const publicTokens = tokens.filter(token => !token.internal)

/**
 * 色の値は color-scheme で切り替える。
 * この条件の中に置くと、light-dark() を使えないブラウザでは light のままになる。
 * 古いブラウザ向けに変換するツール(Vite の既定など)も、条件の中は書き換えない。
 * 書き換えられると、ページの一部だけのテーマが効かなくなる。
 */
const themed = 'color: light-dark(#fff, #000)'
const mixWith = (base, { with: other, percent }) => `color-mix(in srgb, ${base}, var(--_color-${other}) ${percent}%)`
const lightDark = ({ value, dark, mix }) => {
  // ホバーの色の既定値は light だけにある。dark では、アプリの色と同じように混ぜて作る
  const other = mix ? mixWith(`var(--_color-${mix.base})`, mix) : dark
  return other ? `light-dark(${value}, ${other})` : value
}

/** 部品の CSS が使う --_ の名前と、その宣言。 */
const declareInternal = valueOf =>
  new Map(
    tokens.flatMap(token => {
      const { group, name, mix } = token
      const value = valueOf(token)
      if (mix) {
        const mixed = mixWith(`var(--lzt-color-${mix.base})`, mix)
        return [
          [`--_mix-${name}`, mixed],
          [`--_color-${name}-hover`, `var(--_mix-${name}, ${value})`]
        ]
      }
      // 色と書体だけは、アプリの指定を読む
      const overridable = group === 'color' || group === 'font'
      return [[`--_${group}-${name}`, overridable ? `var(--lzt-${group}-${name}, ${value})` : value]]
    })
  )
const internalDeclarations = declareInternal(token => token.value)
const themedInternalDeclarations = declareInternal(lightDark)

/** 部品が実際に使う名前だけを、参照先もたどって集める。 */
function usedInternalNames() {
  const references = text => [...text.matchAll(/var\(\s*(--_[\w-]+)/g)].map(match => match[1])
  const generated = Object.values(outputs)
  const files = globSync('src/**/*.{css,ts}', { cwd: root }).filter(
    file => !generated.includes(file.replaceAll('\\', '/')) && !/\.(test|stories)\.ts$/.test(file)
  )
  const used = new Set()
  const add = (name, from) => {
    if (used.has(name)) return
    if (!themedInternalDeclarations.has(name)) throw new Error(`${from}: ${name} に当たるトークンがありません`)
    used.add(name)
    references(themedInternalDeclarations.get(name)).forEach(reference => add(reference, name))
  }
  for (const file of files) references(readFileSync(resolve(root, file), 'utf8')).forEach(name => add(name, file))
  return used
}

const notice = '生成物。tokens/tokens.json を変えて `pnpm --filter @logta/lzt tokens` を実行する。'

function publicCss() {
  // inherit は「指定しない」という意味なので、宣言しない
  const declared = publicTokens.filter(({ value }) => value !== 'inherit')
  const lines = declared.map(({ group, name, value }) => `  --lzt-${group}-${name}: ${value};`)
  const themedLines = declared
    .filter(({ dark }) => dark)
    .map(token => `    --lzt-${token.group}-${token.name}: ${lightDark(token)};`)
  return `/* ${notice} */

/* 詳細度を 0 にして、アプリの :root の指定が読み込み順によらず優先されるようにする */
:where(:root) {
  color-scheme: light dark;
${lines.join('\n')}
}

/* light / dark の色。使う要素の color-scheme で決まるので、:root に1度だけ宣言する */
@supports (${themed}) {
  :where(:root) {
${themedLines.join('\n')}
  }
}

${readFileSync(resolve(root, 'src/styles/themes.css'), 'utf8')}`
}

function internalCss() {
  const used = usedInternalNames()
  const lines = [...internalDeclarations]
    .filter(([name]) => used.has(name))
    .map(([name, value]) => `  ${name}: ${value};`)
  const themedLines = [...themedInternalDeclarations]
    .filter(([name, value]) => used.has(name) && value !== internalDeclarations.get(name))
    .map(([name, value]) => `    ${name}: ${value};`)
  return `/* ${notice} */

/*
 * 部品の CSS は、ここにある --_ で始まる名前だけを参照する。部品が使う名前だけを出力している。
 * :host ではなく中の要素に宣言するので、アプリは内部の名前を上書きできない。
 *
 * --_mix-* は、アプリが元の色を指定したときのホバーの色。
 * 指定が無いと無効な値になり、--_color-*-hover の後ろの既定値が使われる。
 */
*,
*::before,
*::after {
${lines.join('\n')}
}

/* light / dark の色。:host の color-scheme(base.css)で決まる */
@supports (${themed}) {
  *,
  *::before,
  *::after {
${themedLines.join('\n')}
  }
}
`
}

function typescript() {
  const key = name => (/^[a-z][a-z\d]*$/.test(name) ? name : quote(name))
  const groups = Object.entries(Object.groupBy(publicTokens, token => token.group)).map(([group, members]) => {
    const lines = members.map(({ name, value, dark }) => {
      const values = dark ? `light: ${quote(value)}, dark: ${quote(dark)}` : `value: ${quote(value)}`
      return `    ${key(name)}: { name: ${quote(`--lzt-${group}-${name}`)}, ${values} }`
    })
    return `  ${key(group)}: {\n${lines.join(',\n')}\n  }`
  })
  return `// ${notice}

/** 公開しているトークンの、CSS 変数の名前と既定値。用途は docs/design/tokens.md にある。 */
export const tokens = {
${groups.join(',\n')}
} as const

export type TokenGroup = keyof typeof tokens

/** 公開しているトークンの CSS 変数の名前。例: \`--lzt-color-accent\` */
export type TokenName = {
  [Group in TokenGroup]: \`--lzt-\${Group}-\${Extract<keyof typeof tokens[Group], string>}\`
}[TokenGroup]
`
}

const quote = text => `'${text.replaceAll('\\', '\\\\').replaceAll("'", "\\'")}'`

// tokens.css は inherit のトークンを宣言しないので、参照する側に書く
const reference = ({ group, name, value }) => `var(--lzt-${group}-${name}${value === 'inherit' ? ', inherit' : ''})`

/** 見出し向けの大きい文字サイズ。行の高さは tight、Panda の textStyles は bold にする。 */
const headingTextSizes = new Set(['xl', '2xl', '3xl', '4xl', '5xl'])
const leadingForText = name => (headingTextSizes.has(name) ? 'tight' : 'normal')

/** 仕組みごとの、トークンの種類に当たる名前。control と container と focus は、ほかの寸法と混ざらないように名前へ残す。 */
const tailwindNames = {
  color: 'color-lzt',
  font: 'font-lzt',
  space: 'spacing-lzt',
  radius: 'radius-lzt',
  control: 'spacing-lzt-control',
  container: 'container-lzt',
  text: 'text-lzt',
  leading: 'leading-lzt',
  weight: 'font-weight-lzt',
  shadow: 'shadow-lzt',
  duration: 'transition-duration-lzt',
  easing: 'ease-lzt'
}
const tailwindFocusNames = {
  width: 'outline-width-lzt-focus-width',
  offset: 'outline-offset-lzt-focus-offset'
}
const pandaNames = {
  color: 'colors',
  font: 'fonts',
  space: 'spacing',
  radius: 'radii',
  control: 'sizes',
  container: 'sizes',
  text: 'fontSizes',
  leading: 'lineHeights',
  weight: 'fontWeights',
  shadow: 'shadows',
  duration: 'durations',
  easing: 'easings'
}
const pandaFocusNames = {
  width: 'borderWidths',
  offset: 'spacing'
}
const nameIn = (names, group) =>
  names[group] ??
  (() => {
    throw new Error(`${group}: Tailwind と Panda での名前がありません`)
  })()

function tailwind() {
  const lines = publicTokens.flatMap(token => {
    if (token.group === 'focus') {
      return [`  --${nameIn(tailwindFocusNames, token.name)}: ${reference(token)};`]
    }
    const line = `  --${nameIn(tailwindNames, token.group)}-${token.name}: ${reference(token)};`
    if (token.group === 'text') {
      return [line, `  --text-lzt-${token.name}--line-height: var(--lzt-leading-${leadingForText(token.name)});`]
    }
    return [line]
  })
  return `/* ${notice} */

/* アプリの指定が、@layer base の中でも優先されるように、いちばん弱い層に置く */
@import './tokens.css' layer(theme);

/* inline にすると、クラスが --lzt-* を直接読む。付けないと :root の値で決まり、一部だけのテーマに追従しない */
@theme inline {
${lines.join('\n')}
}
`
}

function panda() {
  const categories = new Map()
  for (const token of publicTokens) {
    const category = token.group === 'focus' ? nameIn(pandaFocusNames, token.name) : nameIn(pandaNames, token.group)
    const tokenKey =
      token.group === 'control' || token.group === 'container' || token.group === 'focus'
        ? `${token.group}-${token.name}`
        : token.name
    const value = quote(reference(token))
    const values =
      token.group === 'color' || token.group === 'font' ? `base: ${value}, _lztTheme: ${value}` : `base: ${value}`
    const entry = `            ${quote(tokenKey)}: { value: { ${values} } }`
    if (!categories.has(category)) categories.set(category, [])
    categories.get(category).push(entry)
  }
  const groups = [...categories].map(
    ([category, lines]) => `        ${category}: {\n          lzt: {\n${lines.join(',\n')}\n          }\n        }`
  )
  const textStyleLines = publicTokens
    .filter(token => token.group === 'text')
    .map(token => {
      const leading = leadingForText(token.name)
      const weight = headingTextSizes.has(token.name) ? 'bold' : 'normal'
      return `          ${quote(token.name)}: { value: { fontSize: ${quote(`lzt.${token.name}`)}, lineHeight: ${quote(`lzt.${leading}`)}, fontWeight: ${quote(`lzt.${weight}`)} } }`
    })
  return `// ${notice}

/**
 * Panda CSS の preset。\`lzt.accent\` のような名前で、トークンを参照できる。
 * 値は CSS 変数なので、アプリで \`@logta/lzt/tokens.css\` も読み込む。
 *
 * Panda は値を :root の変数に写す。色と書体は、テーマが変わる要素でも写し直して、一部だけのテーマに追従させる。
 */
const preset = {
  name: '@logta/lzt',
  conditions: { extend: { lztTheme: '[data-lzt-theme] &' } },
  theme: {
    extend: {
      semanticTokens: {
${groups.join(',\n')}
      },
      textStyles: {
        lzt: {
${textStyleLines.join(',\n')}
        }
      }
    }
  }
}

export default preset
`
}

const contents = {
  [outputs.publicCss]: publicCss(),
  [outputs.internalCss]: internalCss(),
  [outputs.typescript]: typescript(),
  [outputs.tailwind]: tailwind(),
  [outputs.panda]: panda()
}

if (process.argv.includes('--check')) {
  const stale = Object.entries(contents)
    .filter(
      ([file, content]) => !existsSync(resolve(root, file)) || readFileSync(resolve(root, file), 'utf8') !== content
    )
    .map(([file]) => file)
  if (stale.length > 0) {
    console.error(
      `トークンの生成物が最新ではありません: ${stale.join(', ')}\n\`pnpm --filter @logta/lzt tokens\` を実行してください。`
    )
    process.exit(1)
  }
} else {
  for (const [file, content] of Object.entries(contents)) writeFileSync(resolve(root, file), content)
}

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'

const root = new URL('../', import.meta.url)
const bundle = readFileSync(new URL('dist/bundle/lzt-components.js', root), 'utf8').replaceAll('\\\\', '\\')
const sources = readdirSync(new URL('src', root), { recursive: true })
  .filter(f => f.endsWith('.ts') && !f.endsWith('.stories.ts'))
  .map(f => readFileSync(new URL(`src/${f}`, root), 'utf8'))
  .join('\n')

// クラス名を書く場所: 名前が Classes で終わる定数、1行のテンプレート文字列、class 属性
const quoted = text => [...text.matchAll(/(['"])(.*?)\1/g)].map(m => m[2])
const literal = text => text.replace(/\$\{[^}]*\}/g, ' ')
const constants = [...sources.matchAll(/^const \w+Classes\b[^]*?(?=\n\n)/gm)].flatMap(m => quoted(m[0]))
const templates = [...sources.matchAll(/`([^`<\n]*)`/g)].map(m => literal(m[1]))
const attributes = [...sources.matchAll(/class="([^"]*)"/g)].flatMap(m => [literal(m[1]), ...quoted(m[1])])
const classes = [...new Set([...constants, ...templates, ...attributes].join(' ').split(/\s+/).filter(Boolean))]

test('Tailwind の既定の寸法に依存しない', () => {
  assert.doesNotMatch(bundle, /var\(--(?:spacing|text|leading|radius)\b/)
})
test('使っているクラスがすべて CSS に出力される', () => {
  assert.ok(classes.includes('min-h-control-md') && classes.includes('rotate-180'))
  const selector = c => '.' + c.replace(/[^\w-]/g, '\\$&')
  const missing = classes.filter(c => !['{', ':'].some(end => bundle.includes(selector(c) + end)))
  assert.deepEqual(missing, [])
})
test('寸法に直接の値を書かない', () => {
  assert.deepEqual(classes.filter(c => /(?:^|:)-?(?:[pm][xytrblse]?|gap(?:-[xy])?|space-[xy]|text|leading|rounded)-\[/.test(c)), [])
})

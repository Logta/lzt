import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'

const root = new URL('../', import.meta.url)
const bundle = readFileSync(new URL('dist/bundle/lzt-components.js', root), 'utf8').replaceAll('\\\\', '\\')
const sources = readdirSync(new URL('src', root), { recursive: true })
  .filter(f => f.endsWith('.ts') && !f.endsWith('.stories.ts'))
  .map(f => readFileSync(new URL(`src/${f}`, root), 'utf8'))
  .join('\n')

const utility = /(?<=['"\s:])-?(?:[pm][xytrblse]?|gap(?:-[xy])?|space-[xy]|size|inset(?:-[xy])?|min-h|max-h|text|leading|rounded|bg|border|outline|ring)-(?:\[[^\]\s]+\]|[\w.-]+)(?=['"\s])/g
const classes = [...new Set(sources.match(utility))]

test('Tailwind の既定の寸法に依存しない', () => {
  assert.doesNotMatch(bundle, /var\(--(?:spacing|text|leading|radius)\b/)
})
test('使っているクラスがすべて CSS に出力される', () => {
  assert.ok(classes.length > 0)
  const escaped = c => c.replace(/[^\w-]/g, '\\$&')
  const missing = classes.filter(c => !['{', ':'].some(end => ['.', '\\:'].some(start => bundle.includes(start + escaped(c) + end))))
  assert.deepEqual(missing, [])
})
test('寸法に直接の値を書かない', () => {
  assert.deepEqual(classes.filter(c => /^-?(?:[pm][xytrblse]?|gap(?:-[xy])?|space-[xy]|text|leading|rounded)-\[/.test(c)), [])
})

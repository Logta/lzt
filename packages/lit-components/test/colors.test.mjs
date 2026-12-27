import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
const value = String.raw`(#[0-9a-f]{6}|light-dark\(#[0-9a-f]{6}, #[0-9a-f]{6}\))`
const bundle = read('dist/bundle/lzt-components.js')
const colors = Object.fromEntries(
  [...read('src/styles/tailwind.css').matchAll(new RegExp(String.raw`var\(--lzt-color-([\w-]+), ${value}\)`, 'g'))].map(m => [m[1], m[2]])
)

const luminance = hex => {
  const [r, g, b] = [1, 3, 5]
    .map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

const fills = ['primary', 'neutral', 'neutral-strong', 'success', 'danger']
const textPairs = [
  ...fills.flatMap(f => [[`on-${f}`, f], [`on-${f}`, `${f}-hover`]]),
  ['text', 'surface'], ['text', 'surface-hover'], ['text-selected', 'surface-selected']
]
const linePairs = [
  ...['border', 'border-hover', 'primary'].map(c => [c, 'surface']),
  ...['surface', 'surface-hover', 'surface-selected'].map(s => ['focus', s])
]

test('色は23個で、配布用の tokens.css には含めない', () => {
  assert.equal(Object.keys(colors).length, 23)
  assert.doesNotMatch(read('src/styles/tokens.css'), /--lzt-color-/)
})
for (const [mode, index] of [['light', 0], ['dark', 1]]) {
  const color = name => { const c = colors[name].match(/#\w{6}/g); return c[index] ?? c[0] }
  for (const [pairs, min] of [[textPairs, 4.5], [linePairs, 3]]) {
    test(`${mode}: コントラストが ${min} 以上`, () => {
      const low = pairs.map(([a, b]) => [a, b, contrast(color(a), color(b)).toFixed(2)]).filter(p => p[2] < min)
      assert.deepEqual(low, [])
    })
  }
}
test('Tailwind の既定の色に依存しない', () => {
  assert.doesNotMatch(bundle, /var\(--color-/)
})
test('light-dark() がビルドで変換されていない', () => {
  assert.match(bundle, /light-dark\(/)
  assert.doesNotMatch(bundle, /--lightningcss-/)
})

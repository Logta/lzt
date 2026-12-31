// The tables of docs/design/tokens.md, for the tests and for the token pages of Storybook
import tokensDoc from '../../../../docs/design/tokens.md?raw'

export { tokensDoc }

export const colorRows = [
  ...tokensDoc.matchAll(/^\| `--lzt-color-([a-z-]+)` \| ([^|]+) \| `(#[0-9a-f]{6})` \| `(#[0-9a-f]{6})` \|/gm)
].map(([, name, purpose, light, dark]) => ({ name, purpose, light, dark }))

/** The tokens other than colors and typefaces. */
export const fixedRows = [
  ...tokensDoc.matchAll(/^\| `(--lzt-(?!color-|font-)[a-z\d-]+)` \| ([^|]+) \| ([^|]+) \|/gm)
].map(([, name, value, purpose]) => ({ name, value: value.replace(/`/g, '').replace(/ \(\d+px\)$/, ''), purpose }))

/** Pairs of a front and a back color, with the least contrast and the documented one. */
export const pairRows = [
  ...tokensDoc.matchAll(/^\| `([a-z-]+)` \| `([a-z-]+)` \| ([\d.]+) \| ([\d.]+) \| ([\d.]+) \|/gm)
].map(([, front, back, minimum, light, dark]) => ({ front, back, minimum: Number(minimum), light, dark }))

export const fromHex = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)

/** WCAG contrast ratio of two colors, given as channels from 0 to 1. */
export function contrast(a: number[], b: number[]) {
  const luminance = (channels: number[]) => {
    const [r, g, blue] = channels.map(c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * blue
  }
  const [high, low] = [luminance(a), luminance(b)].toSorted((x, y) => y - x)
  return (high + 0.05) / (low + 0.05)
}

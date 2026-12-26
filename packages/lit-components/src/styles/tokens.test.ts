import { beforeEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import tokensDoc from '../../../../docs/design/tokens.md?raw'
import { tokens } from '../tokens'
import publicTokens from './tokens.css?inline'
import { axeViolations, mount, settle } from '../test/utils'
import '../button/button'
import '../dropdown/dropdown'

const variants = ['default', 'primary', 'secondary', 'success', 'danger'] as const

const rgb = (hex: string) =>
  `rgb(${[1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join(', ')})`

/** WCAG contrast ratio of two colors, given as channels from 0 to 1. */
function contrast(a: number[], b: number[]) {
  const luminance = (channels: number[]) => {
    const [r, g, blue] = channels.map(c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
    return 0.2126 * r + 0.7152 * g + 0.0722 * blue
  }
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (high + 0.05) / (low + 0.05)
}

// color-mix() computes to color(srgb 0 0.5 1), the other colors here to rgb(0, 128, 255)
const fromComputed = (color: string) =>
  color.match(/[\d.]+/g)!.map(n => color.startsWith('color(srgb') ? Number(n) : Number(n) / 255)

const shadow = (host: Element, selector: string) => host.shadowRoot!.querySelector<HTMLElement>(selector)!

/** Reads computed styles without waiting for the color transition. */
function styleOf(element: HTMLElement) {
  element.style.transition = 'none'
  return getComputedStyle(element)
}

function addRootStyle(declarations: string) {
  const style = document.head.appendChild(document.createElement('style'))
  style.dataset.test = ''
  style.textContent = `:root { ${declarations} }`
}

// The pointer stays where the last test left it, which would put an element into its hover state
const pointerAway = async () => {
  const away = await mount('<div style="position: fixed; right: 0; bottom: 0; width: 8px; height: 8px"></div>')
  await userEvent.hover(away)
}

beforeEach(async () => {
  document.head.querySelectorAll('style[data-test]').forEach(style => style.remove())
  await pointerAway()
})

const buttons = () => mount(`<div>${variants.map(v => `<lzt-button variant="${v}">${v}</lzt-button>`).join('')}</div>`)

async function openDropdown() {
  const dropdown = await mount(`
    <lzt-dropdown value="a">
      <lzt-dropdown-item value="a">Apple</lzt-dropdown-item>
      <lzt-dropdown-item value="b">Banana</lzt-dropdown-item>
    </lzt-dropdown>`)
  shadow(dropdown, '.dropdown-trigger').click()
  await settle()
  return dropdown
}

/** The background of each variant at rest and while hovered. */
async function buttonColors() {
  const root = await buttons()
  const result: Record<string, { bg: string, fg: string, hover: string }> = {}
  for (const [index, variant] of variants.entries()) {
    const host = root.children[index]
    const button = shadow(host, 'button')
    const { backgroundColor: bg, color: fg } = styleOf(button)
    await userEvent.hover(host)
    result[variant] = { bg, fg, hover: styleOf(button).backgroundColor }
    await userEvent.unhover(host)
  }
  return result
}

describe('tokens: defaults without any --lzt-* value', () => {
  it('colors every button variant', async () => {
    const colors = (bg: string, fg: string, hover: string) => ({ bg: rgb(bg), fg: rgb(fg), hover: rgb(hover) })
    expect(await buttonColors()).toEqual({
      default: colors('#e5e7eb', '#111827', '#d1d5db'),
      primary: colors('#2563eb', '#ffffff', '#1d4ed8'),
      secondary: colors('#4b5563', '#ffffff', '#374151'),
      success: colors('#15803d', '#ffffff', '#166534'),
      danger: colors('#dc2626', '#ffffff', '#b91c1c')
    })
  })

  it('colors the dropdown', async () => {
    const dropdown = await openDropdown()
    expect(styleOf(shadow(dropdown, '.dropdown-trigger')).borderTopColor).toBe(rgb('#3b82f6'))
    expect(styleOf(shadow(dropdown, '.dropdown-trigger-label')).color).toBe(rgb('#111827'))
    expect(styleOf(shadow(dropdown, '.dropdown-content')).backgroundColor).toBe(rgb('#ffffff'))
    const [selected, other] = dropdown.shadowRoot!.querySelectorAll<HTMLElement>('.dropdown-item')
    expect([styleOf(selected).backgroundColor, styleOf(selected).color]).toEqual([rgb('#eff6ff'), rgb('#2563eb')])
    expect(styleOf(other).color).toBe(rgb('#111827'))
  })

  it('has no accessibility violations in the open dropdown', async () => {
    expect(await axeViolations(await openDropdown())).toEqual([])
  })
})

describe('tokens: values given by the app', () => {
  it.each([
    ['on :root', () => addRootStyle('--lzt-color-accent: rgb(1, 2, 3)'), '<div><lzt-button variant="primary">x</lzt-button></div>'],
    ['on an ancestor', () => {}, '<div style="--lzt-color-accent: rgb(1, 2, 3)"><lzt-button variant="primary">x</lzt-button></div>'],
    ['on the element', () => {}, '<div><lzt-button variant="primary" style="--lzt-color-accent: rgb(1, 2, 3)">x</lzt-button></div>']
  ])('applies a color set %s', async (_, arrange, markup) => {
    arrange()
    const root = await mount(markup)
    expect(styleOf(shadow(root.firstElementChild!, 'button')).backgroundColor).toBe('rgb(1, 2, 3)')
  })

  const names = ['bg', 'surface-strong', 'fg', 'fg-subtle', 'border', 'accent', 'accent-soft', 'on-accent',
    'danger', 'on-danger', 'success', 'on-success', 'focus']
  const given = (name: string) => `rgb(${10 + names.indexOf(name) * 15}, 100, 50)`
  const giveAll = () => addRootStyle(names.map(name => `--lzt-color-${name}: ${given(name)}`).join('; '))

  it('uses each color token for its role in the buttons', async () => {
    giveAll()
    const colors = await buttonColors()
    const pairs = Object.fromEntries(Object.entries(colors).map(([variant, { bg, fg }]) => [variant, [bg, fg]]))
    expect(pairs).toEqual({
      default: [given('surface-strong'), given('fg')],
      primary: [given('accent'), given('on-accent')],
      secondary: [given('fg-subtle'), given('bg')],
      success: [given('success'), given('on-success')],
      danger: [given('danger'), given('on-danger')]
    })
    // Hover colors follow the given color instead of staying at the default one
    for (const { bg, hover } of Object.values(colors)) {
      expect(hover).not.toBe(bg)
      expect(hover).toMatch(/^color\(srgb/)
    }
  })

  it('uses each color token for its role in the dropdown and the focus ring', async () => {
    giveAll()
    const dropdown = await openDropdown()
    const trigger = styleOf(shadow(dropdown, '.dropdown-trigger'))
    expect([trigger.backgroundColor, trigger.borderTopColor]).toEqual([given('bg'), given('focus')])
    expect(styleOf(shadow(dropdown, '.dropdown-trigger-label')).color).toBe(given('fg'))
    const content = styleOf(shadow(dropdown, '.dropdown-content'))
    expect([content.backgroundColor, content.borderTopColor]).toEqual([given('bg'), given('border')])
    const [selected, other] = dropdown.shadowRoot!.querySelectorAll<HTMLElement>('.dropdown-item')
    expect([styleOf(selected).backgroundColor, styleOf(selected).color]).toEqual([given('accent-soft'), given('accent')])
    expect(styleOf(other).color).toBe(given('fg'))
    await userEvent.hover(page.getByRole('option', { name: 'Banana' }))
    const halfway = document.body.appendChild(document.createElement('div'))
    halfway.style.backgroundColor = `color-mix(in srgb, ${given('surface-strong')}, ${given('bg')})`
    expect(styleOf(other).backgroundColor).toBe(getComputedStyle(halfway).backgroundColor)

    const root = await buttons()
    for (const host of root.children) {
      const button = shadow(host, 'button')
      button.style.transition = 'none'
      button.focus()
      expect(getComputedStyle(button).boxShadow).toContain(given('focus'))
    }
  })

  it('applies the body typeface, and inherits the surrounding one without it', async () => {
    const inherited = await mount('<div style="font-family: serif"><lzt-button>x</lzt-button></div>')
    expect(styleOf(shadow(inherited.firstElementChild!, 'button')).fontFamily).toBe('serif')

    addRootStyle('--lzt-font-body: monospace')
    const themed = await mount('<div style="font-family: serif"><lzt-button>x</lzt-button></div>')
    expect(styleOf(shadow(themed.firstElementChild!, 'button')).fontFamily).toBe('monospace')
  })

  it('keeps shape and motion, and ignores internal and unprefixed names', async () => {
    addRootStyle(`
      --lzt-radius-ui: 40px; --lzt-control-md: 200px; --lzt-duration-fast: 9s; --lzt-shadow-panel: none;
      --_radius-ui: 40px; --_color-accent: rgb(1, 2, 3);
      --color-blue-600: rgb(1, 2, 3); --color-white: rgb(1, 2, 3); --radius-md: 40px`)
    const root = await mount('<div><lzt-button variant="primary" style="--_radius-ui: 40px">x</lzt-button></div>')
    const button = getComputedStyle(shadow(root.firstElementChild!, 'button'))
    expect(button.borderTopLeftRadius).toBe('6px')
    expect(button.transitionDuration).toBe('0.15s')
    expect(button.backgroundColor).toBe(rgb('#2563eb'))
    expect(button.color).toBe(rgb('#ffffff'))

    const dropdown = await openDropdown()
    expect(getComputedStyle(shadow(dropdown, '.dropdown-content')).boxShadow).not.toBe('none')
  })
})

// The outline of an item is drawn inside it, so it has to stand out from the hover background (WCAG 1.4.11)
describe('tokens: a dropdown item that is hovered and keyboard focused', () => {
  it.each([
    ['without any token', ''],
    ['with the documented defaults set', '--lzt-color-bg: #ffffff; --lzt-color-surface-strong: #e5e7eb; --lzt-color-focus: #3b82f6']
  ])('keeps its focus outline at 3:1 %s', async (_, declarations) => {
    if (declarations) addRootStyle(declarations)
    const dropdown = await openDropdown()
    const [, item] = dropdown.shadowRoot!.querySelectorAll<HTMLElement>('.dropdown-item')
    await userEvent.hover(page.getByRole('option', { name: 'Banana' }))
    await userEvent.keyboard('{ArrowDown}')
    expect([item.matches(':hover'), item.matches(':focus-visible')]).toEqual([true, true])

    const style = styleOf(item)
    expect(contrast(fromComputed(style.outlineColor), fromComputed(style.backgroundColor))).toBeGreaterThanOrEqual(3)
  })

  it('looks as it did before the tokens without any token', async () => {
    const dropdown = await openDropdown()
    const [, item] = dropdown.shadowRoot!.querySelectorAll<HTMLElement>('.dropdown-item')
    await userEvent.hover(page.getByRole('option', { name: 'Banana' }))
    expect(styleOf(item).backgroundColor).toBe(rgb('#f3f4f6'))
  })
})

describe('tokens: tokens.css', () => {
  const addTokensCss = () => {
    const style = document.head.appendChild(document.createElement('style'))
    style.dataset.test = ''
    style.textContent = publicTokens
  }
  const rootValue = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim()

  it('gives the app every token, except the typeface that has no default', () => {
    addTokensCss()
    const all = Object.values(tokens).flatMap(group => Object.values<{ name: string }>(group).map(token => token.name))
    expect(all.length).toBeGreaterThan(40)
    expect(all.filter(name => !rootValue(name))).toEqual(['--lzt-font-body'])
  })

  it('yields to a value the app sets on :root, even when it is loaded later', () => {
    addRootStyle('--lzt-color-accent: rgb(1, 2, 3)')
    addTokensCss()
    expect(rootValue('--lzt-color-accent')).toBe('rgb(1, 2, 3)')
  })

  it('keeps the resting colors of the buttons', async () => {
    const resting = async () => Object.values(await buttonColors()).map(({ bg, fg }) => [bg, fg])
    const without = await resting()
    addTokensCss()
    expect(await resting()).toEqual(without)
  })
})

describe('tokens: docs/design/tokens.md', () => {
  const colorRows = [...tokensDoc.matchAll(/^\| `--lzt-color-([a-z-]+)` \|[^|]*\| `(#[0-9a-f]{6})` \| `(#[0-9a-f]{6})` \|/gm)]
    .map(([, name, light, dark]) => ({ name, light, dark }))
  const pairRows = [...tokensDoc.matchAll(/^\| `([a-z-]+)` \| `([a-z-]+)` \| ([\d.]+) \|/gm)]
    .map(([, front, back, minimum]) => ({ front, back, minimum: Number(minimum) }))

  // A minified build writes #ffffff as #fff
  const longHex = (value: string) => value.replace(/^#(.)(.)(.)$/, '#$1$1$2$2$3$3')
  const themesOf = (value: string) => value.match(/#[0-9a-f]{3,6}/g)!.map(longHex)
  const fromHex = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)

  it('documents the value of every generated token', () => {
    expect(colorRows).toEqual(Object.entries(tokens.color).map(([name, { light, dark }]) => ({ name, light, dark })))

    const { color: _, font, ...fixed } = tokens
    const documented = Object.fromEntries([...tokensDoc.matchAll(/^\| `(--lzt-(?!color-|font-)[a-z\d-]+)` \| ([^|]+) \|/gm)]
      .map(([, name, value]) => [name, value.replace(/`/g, '').replace(/ \(\d+px\)$/, '')]))
    const generated = Object.fromEntries(Object.values(fixed)
      .flatMap(group => Object.values<{ name: string, value: string }>(group).map(({ name, value }) => [name, value])))
    expect(documented).toEqual(generated)
    expect(tokensDoc).toContain(`| \`${font.mono.name}\` | 等幅の文字 | \`${font.mono.value}\``)
  })

  it('documents the same light and dark defaults as the components use', async () => {
    const root = await mount('<div><lzt-button>x</lzt-button></div>')
    const style = getComputedStyle(shadow(root.firstElementChild!, 'button'))
    const used = colorRows.filter(row => style.getPropertyValue(`--_color-${row.name}`))
    expect(used.length).toBeGreaterThan(10)
    expect(used.map(row => [row.name, ...themesOf(style.getPropertyValue(`--_color-${row.name}`))]))
      .toEqual(used.map(row => [row.name, row.light, row.dark]))
  })

  it('documents the same shape and motion values as the components use', async () => {
    const root = await mount('<div><lzt-button>x</lzt-button></div>')
    const style = getComputedStyle(shadow(root.firstElementChild!, 'button'))
    for (const name of ['radius-ui', 'shadow-panel', 'duration-fast']) {
      const cell = tokensDoc.match(new RegExp(`^\\| \`--lzt-${name}\` \\| ([^|]+) \\|`, 'm'))![1]
      expect(style.getPropertyValue(`--_${name}`).trim()).toBe(cell.replace(/`/g, '').replace(/ \(\d+px\)$/, ''))
    }
  })

  it.each(['light', 'dark'] as const)('meets the required contrast for every listed pair: %s', theme => {
    const colors = Object.fromEntries(colorRows.map(row => [row.name, row[theme]]))
    expect(pairRows.length).toBeGreaterThan(20)
    const failing = pairRows.filter(({ front, back, minimum }) => !(contrast(fromHex(colors[front]), fromHex(colors[back])) >= minimum))
    expect(failing).toEqual([])
  })
})

import { beforeEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import tokensDoc from '../../../../docs/design/tokens.md?raw'
import { tokens } from '../tokens'
import publicTokens from './tokens.css?inline'
import { axeViolations, mount, settle } from '../test/utils'
import '../button/button'
import '../dropdown/dropdown'

const variants = ['solid', 'outline', 'ghost'] as const
const tones = ['neutral', 'accent', 'danger', 'success'] as const
const combinations = variants.flatMap(variant => tones.map(tone => ({ variant, tone, name: `${variant} ${tone}` })))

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

const buttons = () => mount(`<div>${combinations.map(({ variant, tone, name }) =>
  `<lzt-button variant="${variant}" tone="${tone}">${name}</lzt-button>`).join('')}</div>`)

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

/** The [background, text, border] of each combination at rest and while hovered. */
async function buttonColors() {
  const root = await buttons()
  const result: Record<string, { rest: string[], hover: string[] }> = {}
  for (const [index, { name }] of combinations.entries()) {
    const host = root.children[index]
    const colors = () => {
      const { backgroundColor, color, borderTopColor } = styleOf(shadow(host, 'button'))
      return [backgroundColor, color, borderTopColor]
    }
    const rest = colors()
    await userEvent.hover(host)
    result[name] = { rest, hover: colors() }
    await userEvent.unhover(host)
  }
  return result
}
const transparent = 'rgba(0, 0, 0, 0)'

describe('tokens: defaults without any --lzt-* value', () => {
  it('colors every button variant and tone', async () => {
    const solid = (bg: string, fg: string, hover: string) =>
      ({ rest: [rgb(bg), rgb(fg), transparent], hover: [rgb(hover), rgb(fg), transparent] })
    const outline = (fg: string, border: string, hoverFg: string, hoverBorder: string) =>
      ({ rest: [rgb('#ffffff'), rgb(fg), rgb(border)], hover: [rgb('#f3f4f6'), rgb(hoverFg), rgb(hoverBorder)] })
    const ghost = (fg: string, hoverFg: string) =>
      ({ rest: [transparent, rgb(fg), transparent], hover: [rgb('#f3f4f6'), rgb(hoverFg), transparent] })
    expect(await buttonColors()).toEqual({
      'solid neutral': solid('#e5e7eb', '#111827', '#d1d5db'),
      'solid accent': solid('#2563eb', '#ffffff', '#1d4ed8'),
      'solid danger': solid('#dc2626', '#ffffff', '#b91c1c'),
      'solid success': solid('#15803d', '#ffffff', '#166534'),
      'outline neutral': outline('#111827', '#6b7280', '#111827', '#6b7280'),
      'outline accent': outline('#2563eb', '#2563eb', '#1d4ed8', '#1d4ed8'),
      'outline danger': outline('#dc2626', '#dc2626', '#b91c1c', '#b91c1c'),
      'outline success': outline('#15803d', '#15803d', '#166534', '#166534'),
      'ghost neutral': ghost('#111827', '#111827'),
      'ghost accent': ghost('#2563eb', '#1d4ed8'),
      'ghost danger': ghost('#dc2626', '#b91c1c'),
      'ghost success': ghost('#15803d', '#166534')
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
    ['on :root', () => addRootStyle('--lzt-color-accent: rgb(1, 2, 3)'), '<div><lzt-button variant="solid" tone="accent">x</lzt-button></div>'],
    ['on an ancestor', () => {}, '<div style="--lzt-color-accent: rgb(1, 2, 3)"><lzt-button variant="solid" tone="accent">x</lzt-button></div>'],
    ['on the element', () => {}, '<div><lzt-button variant="solid" tone="accent" style="--lzt-color-accent: rgb(1, 2, 3)">x</lzt-button></div>']
  ])('applies a color set %s', async (_, arrange, markup) => {
    arrange()
    const root = await mount(markup)
    expect(styleOf(shadow(root.firstElementChild!, 'button')).backgroundColor).toBe('rgb(1, 2, 3)')
  })

  const names = ['bg', 'surface-strong', 'fg', 'border', 'border-strong', 'accent', 'accent-soft', 'on-accent',
    'danger', 'on-danger', 'success', 'on-success', 'focus']
  const given = (name: string) => `rgb(${10 + names.indexOf(name) * 15}, 100, 50)`
  const giveAll = () => addRootStyle(names.map(name => `--lzt-color-${name}: ${given(name)}`).join('; '))

  it('uses each color token for its role in the buttons', async () => {
    giveAll()
    const colors = await buttonColors()
    const rest = Object.fromEntries(Object.entries(colors).map(([name, { rest }]) => [name, rest]))
    expect(rest).toEqual({
      'solid neutral': [given('surface-strong'), given('fg'), transparent],
      'solid accent': [given('accent'), given('on-accent'), transparent],
      'solid danger': [given('danger'), given('on-danger'), transparent],
      'solid success': [given('success'), given('on-success'), transparent],
      'outline neutral': [given('bg'), given('fg'), given('border-strong')],
      'outline accent': [given('bg'), given('accent'), given('accent')],
      'outline danger': [given('bg'), given('danger'), given('danger')],
      'outline success': [given('bg'), given('success'), given('success')],
      'ghost neutral': [transparent, given('fg'), transparent],
      'ghost accent': [transparent, given('accent'), transparent],
      'ghost danger': [transparent, given('danger'), transparent],
      'ghost success': [transparent, given('success'), transparent]
    })
    // Hover colors follow the given color instead of staying at the default one
    for (const { rest: [background], hover: [hovered] } of Object.values(colors)) {
      expect(hovered).not.toBe(background)
      expect(hovered).toMatch(/^color\(srgb/)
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
      await userEvent.keyboard('{Shift}')
      expect(getComputedStyle(button).outlineColor).toBe(given('focus'))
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
    const root = await mount('<div><lzt-button variant="solid" tone="accent" style="--_radius-ui: 40px">x</lzt-button></div>')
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
    const resting = async () => Object.values(await buttonColors()).map(({ rest }) => rest)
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

  it('documents the same light defaults as the components use', async () => {
    const root = await mount('<div><lzt-button>x</lzt-button></div>')
    const style = getComputedStyle(shadow(root.firstElementChild!, 'button'))
    const used = colorRows.filter(row => style.getPropertyValue(`--_color-${row.name}`))
    expect(used.length).toBeGreaterThan(10)
    expect(used.map(row => [row.name, longHex(style.getPropertyValue(`--_color-${row.name}`).trim())]))
      .toEqual(used.map(row => [row.name, row.light]))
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

import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cdp, userEvent } from 'vitest/browser'
import { tokens } from '../tokens'
import publicTokens from './tokens.css?inline'
import { axeViolations, mount, pointerAway, settle } from '../test/utils'
import '../button/button'
import '../dropdown/dropdown'
import '../switch/switch'
import '../text-field/text-field'
import '../textarea/textarea'

const emulate = (features: { name: string, value: string }[]) =>
  (cdp() as unknown as { send(method: string, params: object): Promise<void> }).send('Emulation.setEmulatedMedia', { features })
const system = (scheme: 'light' | 'dark') => emulate([{ name: 'prefers-color-scheme', value: scheme }])

const rgb = (hex: string) => `rgb(${[1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join(', ')})`
const accent = { light: rgb(tokens.color.accent.light), dark: rgb(tokens.color.accent.dark) }
const surface = { light: rgb(tokens.color.surface.light), dark: rgb(tokens.color.surface.dark) }

function addStyle(css: string) {
  const style = document.head.appendChild(document.createElement('style'))
  style.dataset.test = ''
  style.textContent = css
}

const button = '<lzt-button variant="solid" tone="accent">x</lzt-button>'
const background = (host: Element) => {
  const inner = host.shadowRoot!.querySelector('button')!
  inner.style.transition = 'none'
  return getComputedStyle(inner).backgroundColor
}

beforeEach(async () => {
  document.head.querySelectorAll('style[data-test]').forEach(style => style.remove())
  delete document.documentElement.dataset.lztTheme
  await pointerAway()
  await system('light')
})
afterEach(() => {
  delete document.documentElement.dataset.lztTheme
  return emulate([])
})

// An app that uses only the components works like one that also loads tokens.css
describe.each([
  ['without tokens.css', () => {}],
  ['with tokens.css', () => addStyle(publicTokens)]
])('themes %s', (_, load) => {
  beforeEach(load)

  it('follow the setting of the system, also when it changes', async () => {
    const host = await mount(button)
    expect(background(host)).toBe(accent.light)
    await system('dark')
    expect(background(host)).toBe(accent.dark)
  })

  it.each([['light', 'dark'], ['dark', 'light']] as const)('can be fixed to %s on the root', async (theme, scheme) => {
    await system(scheme)
    document.documentElement.dataset.lztTheme = theme
    expect(background(await mount(button))).toBe(accent[theme])
  })

  it('can differ for a part of the page, nested both ways', async () => {
    const root = await mount(`
      <div data-lzt-theme="light">${button}
        <div data-lzt-theme="dark">${button}
          <div data-lzt-theme="light">${button}</div>
        </div>
      </div>`)
    for (const scheme of ['light', 'dark'] as const) {
      await system(scheme)
      expect([...root.querySelectorAll('lzt-button')].map(background)).toEqual([accent.light, accent.dark, accent.light])
    }
  })

  it('can be fixed on the element itself', async () => {
    expect(background(await mount('<lzt-button variant="solid" tone="accent" data-lzt-theme="dark">x</lzt-button>'))).toBe(accent.dark)
  })

  it('reach native controls in the part', async () => {
    const root = await mount('<div><p data-lzt-theme="dark"><input></p><p data-lzt-theme="light"><input></p></div>')
    expect([...root.querySelectorAll('input')].map(input => getComputedStyle(input).colorScheme)).toEqual(['dark', 'light'])
  })

  it('leave a color of the app in place on the root, an ancestor and the element', async () => {
    addStyle(':root { --lzt-color-accent: rgb(1, 2, 3) }')
    const root = await mount(`
      <div data-lzt-theme="dark">
        ${button}
        <div style="--lzt-color-accent: rgb(4, 5, 6)">${button}</div>
        <lzt-button variant="solid" tone="accent" style="--lzt-color-accent: rgb(7, 8, 9)">x</lzt-button>
      </div>`)
    expect([...root.querySelectorAll('lzt-button')].map(background)).toEqual(['rgb(1, 2, 3)', 'rgb(4, 5, 6)', 'rgb(7, 8, 9)'])
  })

  // The example of docs/design/tokens.md
  it('let the app define a color for each theme', async () => {
    addStyle(`
      :root, [data-lzt-theme='light'] { --lzt-color-accent: rgb(1, 1, 1) }
      [data-lzt-theme='dark'] { --lzt-color-accent: rgb(2, 2, 2) }
      @media (prefers-color-scheme: dark) { :root:not([data-lzt-theme]) { --lzt-color-accent: rgb(2, 2, 2) } }`)
    const root = await mount(`<div>${button}<div data-lzt-theme="dark">${button}<div data-lzt-theme="light">${button}</div></div></div>`)
    const colors = () => [...root.querySelectorAll('lzt-button')].map(background)
    expect(colors()).toEqual(['rgb(1, 1, 1)', 'rgb(2, 2, 2)', 'rgb(1, 1, 1)'])
    await system('dark')
    expect(colors()).toEqual(['rgb(2, 2, 2)', 'rgb(2, 2, 2)', 'rgb(1, 1, 1)'])
    document.documentElement.dataset.lztTheme = 'light'
    expect(colors()).toEqual(['rgb(1, 1, 1)', 'rgb(2, 2, 2)', 'rgb(1, 1, 1)'])
  })

  it.each(['light', 'dark'] as const)('have no accessibility violations at rest and hovered: %s', async theme => {
    const variants = ['solid', 'outline', 'ghost'].flatMap(variant =>
      ['neutral', 'accent', 'danger', 'success'].map(tone => `variant="${variant}" tone="${tone}"`))
    const page = theme === 'dark' ? tokens.color.bg.dark : tokens.color.bg.light
    const root = await mount(`
      <main data-lzt-theme="${theme}" style="background: ${page}">
        ${variants.map(attributes => `<lzt-button ${attributes}>Label</lzt-button>`).join('')}
        <lzt-dropdown value="a"><lzt-dropdown-item value="a">Apple</lzt-dropdown-item><lzt-dropdown-item value="b">Banana</lzt-dropdown-item></lzt-dropdown>
      </main>`)
    for (const host of root.querySelectorAll('lzt-button')) {
      background(host)
      await userEvent.hover(host)
      expect(await axeViolations(host)).toEqual([])
    }
    const dropdown = root.querySelector('lzt-dropdown')!
    dropdown.shadowRoot!.querySelector<HTMLElement>('.dropdown-trigger')!.click()
    await settle()
    const items = dropdown.shadowRoot!.querySelectorAll<HTMLElement>('.dropdown-item')
    items.forEach(item => { item.style.transition = 'none' })
    await userEvent.hover(items[1])
    expect(await axeViolations(dropdown)).toEqual([])
  })
})

describe('themes: form controls', () => {
  it.each(['light', 'dark'] as const)('have no accessibility violations with a help and an error: %s', async theme => {
    const attributes = 'label="Label" help="Help" error="Error" invalid required'
    const root = await mount(`
      <main data-lzt-theme="${theme}" style="background: ${tokens.color.bg[theme]}">
        <lzt-text-field ${attributes} placeholder="Placeholder"></lzt-text-field>
        <lzt-textarea ${attributes} placeholder="Placeholder"></lzt-textarea>
        <lzt-switch ${attributes}></lzt-switch>
        <lzt-switch ${attributes} checked></lzt-switch>
      </main>`)
    expect(await axeViolations(root)).toEqual([])
  })
})

describe('themes: tokens.css on the page of the app', () => {
  it('gives the color of the theme that applies at the element', async () => {
    addStyle(publicTokens)
    const root = await mount(`<div>${['', 'data-lzt-theme="dark"', 'data-lzt-theme="light"']
      .map(theme => `<p ${theme}><b style="background: var(--lzt-color-surface)">x</b></p>`).join('')}</div>`)
    const colors = () => [...root.querySelectorAll('b')].map(b => getComputedStyle(b).backgroundColor)
    expect(colors()).toEqual([surface.light, surface.dark, surface.light])
    await system('dark')
    expect(colors()).toEqual([surface.dark, surface.dark, surface.light])
  })
})

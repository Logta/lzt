import { describe, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import { axeViolations, mount, settle } from '../test/utils'
import { TreeItem, type ItemPressEvent, type Tree } from './tree'

const files = `
  <lzt-tree label="ファイル">
    <lzt-tree-item value="assets" label="assets" expandable></lzt-tree-item>
    <lzt-tree-item value="styles" label="styles" expandable open>
      <lzt-tree-item value="styles/print.css" label="print.css"></lzt-tree-item>
      <lzt-tree-item value="styles/slides.css" label="slides.css" current></lzt-tree-item>
    </lzt-tree-item>
    <lzt-tree-item value="index.html" label="index.html"></lzt-tree-item>
  </lzt-tree>
`
const item = (host: Element, value: string) => host.querySelector<TreeItem>(`[value="${value}"]`)!
const row = (host: Element, value: string) => item(host, value).shadowRoot!.querySelector<HTMLElement>('.row')!
const focused = () => (document.activeElement as TreeItem).value
const reachable = (host: Element) =>
  [...host.querySelectorAll('lzt-tree-item')]
    .filter(({ value }) => row(host, value).tabIndex === 0)
    .map(({ value }) => value)

function record(host: Tree) {
  const seen: string[] = []
  host.addEventListener('itempress', event => seen.push(`press ${(event as ItemPressEvent).detail.value}`))
  host.addEventListener('openchange', event =>
    seen.push(`${(event as CustomEvent).detail.open ? 'open' : 'close'} ${(event.target as TreeItem).value}`)
  )
  return seen
}

describe('lzt-tree', () => {
  it('tells assistive technology the structure, the open items and the current one', async () => {
    const host = await mount<Tree>(files)
    expect([host.role, host.ariaLabel]).toEqual(['tree', 'ファイル'])
    const look = (value: string) => {
      const { role, textContent, ariaLevel, ariaExpanded, ariaCurrent } = row(host, value)
      return [role, textContent.trim(), ariaLevel, ariaExpanded, ariaCurrent]
    }
    expect(look('assets')).toEqual(['treeitem', 'assets', '1', 'false', null])
    expect(look('styles')).toEqual(['treeitem', 'styles', '1', 'true', null])
    expect(look('styles/slides.css')).toEqual(['treeitem', 'slides.css', '2', null, 'true'])
    expect(await axeViolations(host)).toEqual([])
  })

  it('shows the children of open items only, further in', async () => {
    const host = await mount<Tree>(files)
    const child = item(host, 'styles/print.css')
    expect(child.checkVisibility()).toBe(true)
    const text = (value: string) => row(host, value).querySelector('.label')!.getBoundingClientRect().left
    expect(text('styles/print.css')).toBeGreaterThan(text('styles'))
    item(host, 'styles').open = false
    await settle()
    expect(child.checkVisibility()).toBe(false)
  })

  it('tells which item was pressed, and opens and closes those that can', async () => {
    const host = await mount<Tree>(files)
    const seen = record(host)
    await userEvent.click(row(host, 'styles/print.css'))
    await userEvent.click(row(host, 'assets'))
    await userEvent.click(row(host, 'assets'))
    expect(seen).toEqual(['press styles/print.css', 'open assets', 'close assets'])
  })

  it('tells a press on the current item too, so that the app can try again', async () => {
    const host = await mount<Tree>(files)
    const seen = record(host)
    await userEvent.click(row(host, 'styles/slides.css'))
    expect(seen).toEqual(['press styles/slides.css'])
  })

  it('does not tell what the app opens', async () => {
    const host = await mount<Tree>(files)
    const seen = record(host)
    item(host, 'assets').open = true
    await settle()
    expect([row(host, 'assets').ariaExpanded, seen]).toEqual(['true', []])
  })

  it('is one stop for the Tab key, at the current item', async () => {
    const host = await mount<Tree>(files)
    expect(reachable(host)).toEqual(['styles/slides.css'])
    await userEvent.keyboard('{Tab}')
    expect(focused()).toBe('styles/slides.css')
    await userEvent.keyboard('{ArrowDown}')
    expect(reachable(host)).toEqual(['index.html'])
  })

  it('moves through the items that are shown', async () => {
    const host = await mount<Tree>(files)
    item(host, 'assets').focus()
    const walk = []
    for (const key of ['{ArrowUp}', '{ArrowDown}', '{ArrowDown}', '{End}', '{ArrowDown}', '{Home}']) {
      await userEvent.keyboard(key)
      walk.push(focused())
    }
    expect(walk).toEqual(['assets', 'styles', 'styles/print.css', 'index.html', 'index.html', 'assets'])
  })

  it('opens, enters, leaves and closes with the arrow keys', async () => {
    const host = await mount<Tree>(files)
    const seen = record(host)
    item(host, 'styles').focus()
    await userEvent.keyboard('{ArrowRight}')
    expect(focused()).toBe('styles/print.css')
    await userEvent.keyboard('{ArrowRight}{ArrowLeft}')
    expect(focused()).toBe('styles')
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}{ArrowRight}')
    expect([focused(), seen]).toEqual(['styles', ['close styles', 'open styles']])
  })

  it('presses with Enter and Space, and finds an item by its first letters', async () => {
    const host = await mount<Tree>(files)
    const seen = record(host)
    item(host, 'assets').focus()
    await userEvent.keyboard('{Enter}in')
    expect(focused()).toBe('index.html')
    await userEvent.keyboard('{Enter} ')
    expect(seen).toEqual(['open assets', 'press index.html', 'press index.html'])
  })

  it('leaves the keys with a modifier to the app', async () => {
    const host = await mount<Tree>(files)
    const seen = record(host)
    item(host, 'index.html').focus()
    await userEvent.keyboard('{Control>}s{Enter}{/Control}')
    expect([focused(), seen]).toEqual(['index.html', []])
  })

  it('can be reached when the current item is hidden or there is none', async () => {
    const host = await mount<Tree>(files)
    item(host, 'styles').open = false
    await settle()
    expect(reachable(host)).toEqual(['assets'])
    item(host, 'styles/slides.css').remove()
    await settle()
    expect(reachable(host)).toEqual(['assets'])
  })

  it('follows items that come later', async () => {
    const host = await mount<Tree>('<lzt-tree label="x"></lzt-tree>')
    host.innerHTML = '<lzt-tree-item value="a" label="a" expandable open></lzt-tree-item>'
    await settle()
    item(host, 'a').innerHTML = '<lzt-tree-item value="b" label="b"></lzt-tree-item>'
    await settle()
    expect([reachable(host), row(host, 'b').ariaLevel]).toEqual([['a'], '2'])
  })

  it('highlights the whole width, and has rows of at least 24px', async () => {
    const host = await mount<Tree>(files)
    const rows = ['styles', 'styles/print.css'].map(value => row(host, value).getBoundingClientRect())
    expect(rows[0].left).toBe(rows[1].left)
    expect(Math.min(...rows.map(({ height }) => height))).toBeGreaterThanOrEqual(24)
  })

  it('skips hidden items', async () => {
    const host = await mount<Tree>(files)
    item(host, 'styles/print.css').hidden = true
    item(host, 'assets').focus()
    const walk = []
    for (const key of ['{ArrowDown}', '{ArrowRight}', '{ArrowUp}', 'p']) {
      await userEvent.keyboard(key)
      walk.push(focused())
    }
    expect(walk).toEqual(['styles', 'styles/slides.css', 'styles', 'styles'])
    item(host, 'styles').hidden = true
    item(host, 'assets').focus()
    await userEvent.keyboard('{ArrowDown}')
    expect(focused()).toBe('index.html')
  })

  it('can be reached when the first item is hidden, also later', async () => {
    const host = await mount<Tree>(
      '<lzt-tree label="x"><lzt-tree-item value="a" label="a" hidden></lzt-tree-item><lzt-tree-item value="b" label="b"></lzt-tree-item></lzt-tree>'
    )
    expect(reachable(host)).toEqual(['b'])
    item(host, 'a').hidden = false
    await settle()
    expect(reachable(host)).toEqual(['a'])
    item(host, 'a').hidden = true
    await settle()
    expect(reachable(host)).toEqual(['b'])
  })

  it('goes through its items a few times to show them, not once for each', async () => {
    const visits = vi.spyOn(TreeItem.prototype, 'setReachable')
    const count = 200
    const host = await mount<Tree>(
      `<lzt-tree label="x">${Array.from({ length: count }, (_, i) => `<lzt-tree-item value="${i}" label="${i}"></lzt-tree-item>`).join('')}</lzt-tree>`
    )
    const { length } = visits.mock.calls
    visits.mockRestore()
    expect(length).toBeLessThanOrEqual(count * 5)
    expect(reachable(host)).toEqual(['0'])
  })

  it('opens and closes the other way in a right-to-left page', async () => {
    const page = await mount(`<div dir="rtl">${files}</div>`)
    const host = page.querySelector('lzt-tree')!
    const seen = record(host)
    item(host, 'assets').focus()
    await userEvent.keyboard('{ArrowLeft}{ArrowRight}')
    expect(seen).toEqual(['open assets', 'close assets'])
  })
})

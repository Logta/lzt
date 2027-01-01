import { describe, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import { axeViolations, mount, settle } from '../test/utils'
import './tabs'
import type { TabCloseEvent, Tabs } from './tabs'

const files = `
  <lzt-tabs label="開いているファイル" value="b">
    <lzt-tab value="a" closable>index.html</lzt-tab>
    <lzt-tab value="b" closable>slides.css</lzt-tab>
    <lzt-tab value="c">slides.js</lzt-tab>
  </lzt-tabs>
`
const tabsOf = (host: Element) => [...host.querySelectorAll('lzt-tab')]
const selected = (host: Element) =>
  tabsOf(host)
    .filter(tab => tab.ariaSelected === 'true')
    .map(tab => tab.value)
const reachable = (host: Element) =>
  tabsOf(host)
    .filter(tab => tab.tabIndex === 0)
    .map(tab => tab.value)
const closeMark = (tab: Element) => tab.shadowRoot!.querySelector<HTMLElement>('.close')

function record(host: Tabs) {
  const seen: string[] = []
  host.addEventListener('change', () => seen.push(`change ${host.value}`))
  host.addEventListener('tabclose', event => seen.push(`close ${(event as TabCloseEvent).detail.value}`))
  return seen
}

describe('lzt-tabs', () => {
  it('tells assistive technology which tab is selected', async () => {
    const host = await mount<Tabs>(files)
    expect([host.role, host.ariaLabel]).toEqual(['tablist', '開いているファイル'])
    expect(tabsOf(host).map(tab => [tab.role, tab.ariaSelected])).toEqual([
      ['tab', 'false'],
      ['tab', 'true'],
      ['tab', 'false']
    ])
    expect(await axeViolations(host)).toEqual([])
  })

  it('selects the pressed tab, and tells it once', async () => {
    const host = await mount<Tabs>(files)
    const seen = record(host)
    await userEvent.click(tabsOf(host)[0])
    await userEvent.click(tabsOf(host)[0])
    expect([selected(host), seen]).toEqual([['a'], ['change a']])
  })

  it('follows the app without an event', async () => {
    const host = await mount<Tabs>(files)
    const seen = record(host)
    host.value = 'c'
    await settle()
    expect([selected(host), reachable(host), seen]).toEqual([['c'], ['c'], []])
  })

  it('is one stop for the Tab key, and moves with the arrow keys around the ends', async () => {
    const host = await mount<Tabs>(files)
    await userEvent.keyboard('{Tab}')
    expect(document.activeElement).toBe(tabsOf(host)[1])
    expect(reachable(host)).toEqual(['b'])
    const seen = record(host)
    await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowLeft}{Home}{End}')
    expect(seen).toEqual(['change c', 'change a', 'change c', 'change a', 'change c'])
    expect(document.activeElement).toBe(tabsOf(host)[2])
  })

  it('leaves the keys with a modifier to the app', async () => {
    const host = await mount<Tabs>(files)
    tabsOf(host)[1].focus()
    const seen = record(host)
    await userEvent.keyboard('{Control>}{ArrowRight}{/Control}')
    expect(seen).toEqual([])
  })

  it('can be reached when no tab has the value', async () => {
    const host = await mount<Tabs>(files)
    host.value = 'unknown'
    await settle()
    expect([selected(host), reachable(host)]).toEqual([[], ['a']])
  })

  it('asks the app to close a tab, without selecting or removing it', async () => {
    const host = await mount<Tabs>(files)
    const seen = record(host)
    await userEvent.click(closeMark(tabsOf(host)[0])!)
    tabsOf(host)[0].dispatchEvent(new MouseEvent('auxclick', { button: 1, bubbles: true }))
    expect([seen, selected(host), tabsOf(host).length]).toEqual([['close a', 'close a'], ['b'], 3])
  })

  it('closes with the Delete key only what is closable', async () => {
    const host = await mount<Tabs>(files)
    const seen = record(host)
    tabsOf(host)[1].focus()
    await userEvent.keyboard('{Delete}{ArrowRight}{Delete}')
    expect(seen).toEqual(['close b', 'change c'])
    expect(closeMark(tabsOf(host)[2])).toBeNull()
    expect(tabsOf(host).map(tab => tab.getAttribute('aria-keyshortcuts'))).toEqual(['Delete', 'Delete', null])
  })

  it('keeps the focus in the tabs when the app removes the closed one', async () => {
    const host = await mount<Tabs>(files)
    host.addEventListener('tabclose', () => {
      tabsOf(host)[1].remove()
      host.value = 'c'
    })
    tabsOf(host)[1].focus()
    await userEvent.keyboard('{Delete}')
    await settle()
    expect((document.activeElement as HTMLElement).textContent).toBe('slides.js')
  })

  it('follows tabs that are added later, and a value that changes', async () => {
    const host = await mount<Tabs>(files)
    host.value = 'd'
    host.append(Object.assign(document.createElement('lzt-tab'), { value: 'd', textContent: 'd' }))
    await settle()
    expect(selected(host)).toEqual(['d'])
    tabsOf(host)[3].value = 'e'
    await settle()
    expect(selected(host)).toEqual([])
  })

  it('scrolls to the selected tab when they do not fit', async () => {
    const host = await mount<Tabs>(
      `<lzt-tabs label="x" value="0" style="width: 200px">${Array.from({ length: 20 }, (_, i) => `<lzt-tab value="${i}">file-${i}.html</lzt-tab>`).join('')}</lzt-tabs>`
    )
    host.value = '19'
    await settle()
    const tab = tabsOf(host)[19].getBoundingClientRect()
    const box = host.getBoundingClientRect()
    expect(tab.left).toBeGreaterThanOrEqual(box.left)
    expect(tab.right).toBeLessThanOrEqual(box.right + 1)
  })

  it('has targets of at least 24px', async () => {
    const host = await mount<Tabs>(files)
    const { width, height } = closeMark(tabsOf(host)[0])!.getBoundingClientRect()
    expect(Math.min(width, height)).toBeGreaterThanOrEqual(24)
  })

  it('takes only its own mark for closing, not a class of the app', async () => {
    const page = await mount(`<div class="close">${files}</div>`)
    const host = page.querySelector('lzt-tabs')!
    const seen = record(host)
    const [first] = tabsOf(host)
    first.innerHTML = '<span class="close">index.html</span>'
    await userEvent.click(first.querySelector('span')!)
    expect(seen).toEqual(['change a'])
  })

  it('skips hidden tabs', async () => {
    const host = await mount<Tabs>(files)
    const seen = record(host)
    tabsOf(host)[2].hidden = true
    tabsOf(host)[1].focus()
    await userEvent.keyboard('{ArrowRight}{End}')
    expect(seen).toEqual(['change a', 'change b'])
  })

  it('can be reached when the first or the selected tab is hidden', async () => {
    const host = await mount<Tabs>(files)
    tabsOf(host)[1].hidden = true
    await settle()
    expect([selected(host), reachable(host)]).toEqual([['b'], ['a']])
    tabsOf(host)[0].hidden = true
    await settle()
    expect(reachable(host)).toEqual(['c'])
    tabsOf(host)[1].hidden = false
    await settle()
    expect(reachable(host)).toEqual(['b'])
  })

  it.each(['remove', 'hide'])('keeps the focus in the tabs when a press on the mark makes the app %s it', async way => {
    const host = await mount<Tabs>(files)
    host.addEventListener('tabclose', () => {
      if (way === 'hide') tabsOf(host)[1].hidden = true
      else tabsOf(host)[1].remove()
      host.value = 'c'
    })
    await userEvent.click(closeMark(tabsOf(host)[1])!)
    await settle()
    expect((document.activeElement as HTMLElement).textContent).toBe('slides.js')
  })

  it('leaves the focus alone when a tab goes away later, after the app did not close it', async () => {
    const page = await mount(`<div>${files}<p style="margin-top: 50px">blank</p></div>`)
    const host = page.querySelector('lzt-tabs')!
    await userEvent.click(closeMark(tabsOf(host)[1])!)
    await userEvent.click(page.querySelector('p')!)
    expect(document.activeElement).toBe(document.body)
    tabsOf(host)[1].remove()
    await settle()
    expect(document.activeElement).toBe(document.body)
  })

  it('keeps the focus after the app asked in a dialog first', async () => {
    const page = await mount(`<div>${files}<dialog><button>ok</button></dialog></div>`)
    const host = page.querySelector('lzt-tabs')!
    const dialog = page.querySelector('dialog')!
    host.addEventListener('tabclose', () => dialog.showModal())
    dialog.querySelector('button')!.addEventListener('click', () => {
      dialog.close()
      tabsOf(host)[1].remove()
      host.value = 'c'
    })
    await userEvent.click(closeMark(tabsOf(host)[1])!)
    await userEvent.click(dialog.querySelector('button')!)
    await settle()
    expect((document.activeElement as HTMLElement).textContent).toBe('slides.js')
  })
})

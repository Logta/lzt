import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cdp, page, userEvent } from 'vitest/browser'
import { axeViolations, hasAccessibilityTree, mount, pointerAway, settle } from '../test/utils'
import '../button/button'
import '../dialog/dialog'
import '../text-field/text-field'
import './tooltip'
import type { Tooltip } from './tooltip'

const markup =
  '<lzt-tooltip><lzt-button id="trigger">Save</lzt-button><span slot="content">Saves right now</span></lzt-tooltip>'
const tip = (el: Tooltip) => el.shadowRoot!.querySelector<HTMLElement>('[role=tooltip]')!
const shown = (el: Tooltip) => tip(el).matches(':popover-open')
const later = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

async function render(content = markup) {
  const root = await mount(`<main style="padding: 100px">${content}<button id="after">after</button></main>`)
  await settle()
  const el = root.querySelector('lzt-tooltip')!
  return { root, el, trigger: root.querySelector<HTMLElement>('#trigger')! }
}

interface AXNode {
  ignored?: boolean
  role?: { value?: string }
  name?: { value?: string }
  description?: { value?: string }
}

/** The description of a node with a role, as a screen reader gets it. */
async function description(role: string) {
  const client = cdp() as unknown as {
    send(method: 'Page.getFrameTree'): Promise<{ frameTree: { childFrames: { frame: { id: string } }[] } }>
    send(method: 'Accessibility.getFullAXTree', params: { frameId: string }): Promise<{ nodes: AXNode[] }>
  }
  const { frameTree } = await client.send('Page.getFrameTree')
  const { nodes } = await client.send('Accessibility.getFullAXTree', { frameId: frameTree.childFrames[0].frame.id })
  return nodes.find(node => node.role?.value === role && !node.ignored && node.name?.value !== 'after')?.description
    ?.value
}

beforeEach(async () => {
  await page.viewport(1000, 700)
  await pointerAway()
})
afterEach(() => pointerAway())

describe('lzt-tooltip', () => {
  describe('hover', () => {
    it('shows after a moment, stays while the pointer is on the text, and hides after it left', async () => {
      const { el, trigger, root } = await render()
      await userEvent.hover(trigger)
      expect(shown(el)).toBe(false)
      await expect.poll(() => shown(el)).toBe(true)
      await userEvent.hover(root.querySelector('span')!)
      await later(300)
      expect(shown(el)).toBe(true)
      await userEvent.hover(root.querySelector('#after')!)
      await expect.poll(() => shown(el)).toBe(false)
    })

    it('does not show when the pointer only passes by', async () => {
      const { el, trigger, root } = await render()
      await userEvent.hover(trigger)
      await userEvent.hover(root.querySelector('#after')!)
      await later(500)
      expect(shown(el)).toBe(false)
    })

    it('ignores a touch, which has no hover', async () => {
      const { el } = await render()
      el.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'touch' }))
      await later(500)
      expect(shown(el)).toBe(false)
    })
  })

  describe('focus', () => {
    it('shows at once for the keyboard, and hides when the focus leaves', async () => {
      const { el } = await render()
      await userEvent.keyboard('{Tab}')
      expect([document.activeElement?.id, shown(el)]).toEqual(['trigger', true])
      await userEvent.keyboard('{Tab}')
      expect([document.activeElement?.id, shown(el)]).toEqual(['after', false])
    })

    it('stays for the focus when the pointer leaves', async () => {
      const { el, trigger, root } = await render()
      await userEvent.keyboard('{Tab}')
      expect(document.activeElement?.id).toBe('trigger')
      await userEvent.hover(trigger)
      await userEvent.hover(root.querySelector('#after')!)
      await later(300)
      expect(shown(el)).toBe(true)
    })

    it('hides with a press, and does not come back for the focus of it', async () => {
      const { el, trigger } = await render()
      await userEvent.hover(trigger)
      await expect.poll(() => shown(el)).toBe(true)
      await userEvent.click(trigger)
      await later(500)
      expect([document.activeElement?.id, shown(el)]).toEqual(['trigger', false])
    })
  })

  it.each(['', '<span slot="content"> </span>'])('does not show without a text: "%s"', async content => {
    const { el } = await render(`<lzt-tooltip><button id="trigger">x</button>${content}</lzt-tooltip>`)
    await userEvent.keyboard('{Tab}')
    expect([document.activeElement?.id, shown(el)]).toEqual(['trigger', false])
  })

  describe('Escape', () => {
    it('hides the text without moving the focus', async () => {
      const { el } = await render()
      await userEvent.keyboard('{Tab}{Escape}')
      expect([document.activeElement?.id, shown(el)]).toEqual(['trigger', false])
    })

    it('hides a hovered text, wherever the focus is', async () => {
      const { el, trigger } = await render()
      await userEvent.hover(trigger)
      await expect.poll(() => shown(el)).toBe(true)
      await userEvent.keyboard('{Escape}')
      expect(shown(el)).toBe(false)
    })

    it('leaves a dialog around it open until the next one', async () => {
      const root = await mount(
        `<main><lzt-dialog label="x" open><button id="first" autofocus>first</button>${markup}</lzt-dialog></main>`
      )
      await settle()
      const dialog = root.querySelector('lzt-dialog')!
      const el = root.querySelector('lzt-tooltip')!
      await userEvent.keyboard('{Tab}')
      expect([document.activeElement?.id, shown(el)]).toEqual(['trigger', true])
      await userEvent.keyboard('{Escape}')
      await settle()
      expect([shown(el), dialog.open]).toEqual([false, true])
      await userEvent.keyboard('{Escape}')
      await settle()
      expect(dialog.open).toBe(false)
    })

    it('ignores the keys of an input method', async () => {
      const { el } = await render()
      await userEvent.keyboard('{Tab}')
      expect(document.activeElement?.id).toBe('trigger')
      for (const init of [{ isComposing: true }, { keyCode: 229 }]) {
        document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, ...init }))
      }
      expect(shown(el)).toBe(true)
    })
  })

  describe('description', () => {
    it.runIf(hasAccessibilityTree)('is given to a component, although it is in another shadow root', async () => {
      await render()
      expect(await description('button')).toBe('Saves right now')
    })

    it.runIf(hasAccessibilityTree)('is given to a native element', async () => {
      await render('<lzt-tooltip><a id="trigger" href="#x">x</a><span slot="content">Tip</span></lzt-tooltip>')
      expect(await description('link')).toBe('Tip')
    })

    it.runIf(hasAccessibilityTree)('is added to the one that the element has', async () => {
      const { root } = await render(
        '<lzt-tooltip><lzt-text-field id="trigger" label="a" help="Help"></lzt-text-field><span slot="content">Tip</span></lzt-tooltip>'
      )
      expect(await description('textbox')).toBe('Help Tip')
      Object.assign(root.querySelector('#trigger')!, { invalid: true, error: 'Wrong' })
      await settle()
      root.querySelector<HTMLElement>('#trigger')!.focus()
      expect(await description('textbox')).toBe('Help Wrong Tip')
    })

    it.runIf(hasAccessibilityTree)('follows a changed text and a changed element', async () => {
      const { el, trigger, root } = await render()
      root.querySelector('span')!.textContent = 'Other'
      expect(await description('button')).toBe('Other')
      const link = Object.assign(document.createElement('a'), { href: '#x', textContent: 'x' })
      trigger.replaceWith(link)
      await settle()
      expect(await description('link')).toBe('Other')
      root.append(trigger)
      expect(trigger.shadowRoot!.querySelector('button')!.ariaDescribedByElements ?? []).toEqual([])
      expect(el.contains(link)).toBe(true)
    })
  })

  describe('place', () => {
    const boxes = async (before: number) => {
      const root =
        await mount(`<main><div style="height: ${before}px"></div><div style="overflow: hidden; position: relative; z-index: 0; width: 200px">${markup}</div>
        <div style="position: fixed; inset: 0; z-index: 2147483647; pointer-events: none"></div></main>`)
      await settle()
      const el = root.querySelector('lzt-tooltip')!
      await userEvent.keyboard('{Tab}')
      expect([document.activeElement?.id, shown(el)]).toEqual(['trigger', true])
      return [root.querySelector('#trigger')!, tip(el)].map(element => element.getBoundingClientRect())
    }

    it('is above the element in its middle, and below without room', async () => {
      const [trigger, above] = await boxes(200)
      expect(trigger.top - above.bottom).toBeCloseTo(4, 0)
      expect(above.left + above.width / 2).toBeCloseTo(
        Math.max(trigger.left + trigger.width / 2, 8 + above.width / 2),
        0
      )
      const [first, below] = await boxes(0)
      expect(below.top - first.bottom).toBeCloseTo(4, 0)
    })

    it('is computed the same without CSS anchor positioning', async () => {
      const expected = [await boxes(200), await boxes(0)]
      const supports = CSS.supports
      CSS.supports = () => false
      try {
        const actual = [await boxes(200), await boxes(0)]
        const round = (rects: DOMRect[][]) =>
          rects.map(pair => pair.map(({ left, top }) => [Math.round(left), Math.round(top)]))
        expect(round(actual)).toEqual(round(expected))
      } finally {
        CSS.supports = supports
      }
    })

    it('stays in the window with a long text at the edge, also at 320px', async () => {
      await page.viewport(320, 500)
      const root = await mount(
        `<main style="padding-top: 200px; text-align: right"><lzt-tooltip><button id="trigger">x</button><span slot="content">${'long text '.repeat(20)}</span></lzt-tooltip></main>`
      )
      await userEvent.keyboard('{Tab}')
      expect(document.activeElement?.id).toBe('trigger')
      const { left, right } = tip(root.querySelector('lzt-tooltip')!).getBoundingClientRect()
      expect(left).toBeGreaterThanOrEqual(8)
      expect(right).toBeLessThanOrEqual(312)
    })

    it('does not change the layout of the element', async () => {
      const root = await mount(
        '<main style="display: flex; width: 300px"><lzt-tooltip><button style="flex: 1">x</button><span slot="content">t</span></lzt-tooltip></main>'
      )
      expect(root.querySelector('button')!.getBoundingClientRect().width).toBe(300)
    })
  })

  it('works again after it was moved, and leaves nothing open', async () => {
    const { el, root } = await render()
    await userEvent.keyboard('{Tab}')
    root.prepend(el)
    await settle()
    expect(shown(el)).toBe(false)
    document.querySelector<HTMLElement>('#after')!.focus()
    await userEvent.keyboard('{Shift>}{Tab}{/Shift}')
    expect([document.activeElement?.id, shown(el)]).toEqual(['trigger', true])
  })

  it.each(['light', 'dark'])('has no accessibility violations: %s', async theme => {
    const { root, el } = await render()
    // The colors that WebKit gives to a native button in the dark theme are too close
    root.querySelector<HTMLElement>('#after')!.style.cssText = 'color: black; background: white'
    root.dataset.lztTheme = theme
    expect(await axeViolations(root)).toEqual([])
    await userEvent.keyboard('{Tab}')
    expect([document.activeElement?.id, shown(el)]).toEqual(['trigger', true])
    expect(await axeViolations(root)).toEqual([])
  })
})

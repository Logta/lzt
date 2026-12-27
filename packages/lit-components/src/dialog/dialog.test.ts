import { afterEach, describe, expect, it, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { axeViolations, mount, settle } from '../test/utils'
import '../button/button'
import '../select/select'
import '../text-field/text-field'
import './dialog'
import type { Dialog } from './dialog'

const markup = (attributes = '', body = '<p>body</p>') => `
  <lzt-dialog label="Title" ${attributes}>
    ${body}
    <lzt-button slot="footer" id="cancel">Cancel</lzt-button>
    <lzt-button slot="footer" id="ok">OK</lzt-button>
  </lzt-dialog>`

const inner = (el: Dialog) => el.shadowRoot!.querySelector('dialog')!
const body = (el: Dialog) => el.shadowRoot!.querySelector<HTMLElement>('#body')!
const closeButton = (el: Dialog) => el.shadowRoot!.querySelector<HTMLElement>('header button')!
const focusedId = () => document.activeElement?.id
const record = (el: Dialog) => {
  const seen: unknown[] = []
  el.addEventListener('openchange', event => seen.push([(event as CustomEvent).detail.open, el.open, inner(el).open]))
  return seen
}

/** A page with a button that opens the dialog. */
async function render(attributes = '', content?: string) {
  const root = await mount(`<main><button id="opener">open</button>${markup(attributes, content)}<button id="after">after</button></main>`)
  const el = root.querySelector('lzt-dialog')!
  const opener = root.querySelector<HTMLElement>('#opener')!
  opener.addEventListener('click', () => { el.open = true })
  return { root, el, opener }
}

async function renderOpen(attributes = '', content?: string) {
  const rendered = await render(attributes, content)
  await userEvent.click(rendered.opener)
  await settle()
  return rendered
}

const backdrop = (el: Dialog) => {
  const { left, top } = inner(el).getBoundingClientRect()
  return { x: left / 2, y: top / 2 }
}
const press = (el: Dialog, down: { x: number, y: number }, up = down) => {
  const send = (type: string, { x, y }: { x: number, y: number }) =>
    document.elementsFromPoint(x, y)[0] && inner(el).dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, bubbles: true, composed: true }))
  send('pointerdown', down)
  send('click', up)
}

afterEach(async () => {
  await page.viewport(1000, 700)
})

describe('lzt-dialog', () => {
  describe('focus', () => {
    it('goes to the first control of the body, stays inside, and goes back to the opener', async () => {
      const { el } = await renderOpen('', '<h3 tabindex="-1">x</h3><button disabled>x</button><input id="field">')
      expect([el.open, inner(el).matches(':modal'), focusedId()]).toEqual([true, true, 'field'])
      const seen: unknown[] = []
      for (let i = 0; i < 6; i++) {
        await userEvent.keyboard('{Tab}')
        seen.push(focusedId())
      }
      expect(seen).toContain('ok')
      expect(seen).not.toContain('after')
      expect(seen).not.toContain('opener')
      await userEvent.keyboard('{Escape}')
      await settle()
      expect([el.open, inner(el).open, focusedId()]).toEqual([false, false, 'opener'])
    })

    it('goes to the footer without a control in the body, to autofocus first, and to the close button without any', async () => {
      await renderOpen()
      expect(focusedId()).toBe('cancel')
      await renderOpen('', '<input><lzt-text-field id="auto" autofocus></lzt-text-field>')
      expect(focusedId()).toBe('auto')
      const el = await mount<Dialog>('<lzt-dialog open label="x"><p>text</p></lzt-dialog>')
      await settle()
      expect(el.shadowRoot!.activeElement).toBe(closeButton(el))
      expect(inner(el).getAttribute('aria-describedby')).toBe('body')
    })

    it('waits for components that are rendered together with the dialog', async () => {
      const el = document.createElement('lzt-dialog')
      el.innerHTML = '<lzt-text-field id="new"></lzt-text-field>'
      el.open = true
      document.body.replaceChildren(el)
      await settle()
      expect(focusedId()).toBe('new')
    })

    it('can be moved by the app right after it closed the dialog', async () => {
      const { el, root } = await renderOpen()
      el.open = false
      root.querySelector<HTMLElement>('#after')!.focus()
      await settle()
      expect(focusedId()).toBe('after')
    })

    it('goes back when the open dialog is removed', async () => {
      const { el } = await renderOpen()
      el.remove()
      await settle()
      expect(focusedId()).toBe('opener')
    })
  })

  describe('closing', () => {
    it('tells the app after the user closed it, but not when the app did', async () => {
      const { el } = await renderOpen()
      const seen = record(el)
      await userEvent.keyboard('{Escape}')
      await settle()
      expect(seen.splice(0)).toEqual([[false, false, false]])
      el.open = true
      await settle()
      el.open = false
      expect(inner(el).open).toBe(false)
      await settle()
      expect(seen).toEqual([])
    })

    it('has a close button, which is named and large enough', async () => {
      const { el } = await renderOpen()
      const seen = record(el)
      const button = page.getByRole('button', { name: '閉じる' })
      const { width, height } = button.element().getBoundingClientRect()
      expect(Math.min(width, height)).toBeGreaterThanOrEqual(24)
      await userEvent.click(button)
      expect([el.open, focusedId(), seen]).toEqual([false, 'opener', [[false, false, false]]])
    })

    it('keeps the focus on the close button when closedby becomes none, but does not close', async () => {
      const { el } = await renderOpen()
      closeButton(el).focus()
      el.closedBy = 'none'
      await settle()
      expect([closeButton(el).ariaDisabled, el.shadowRoot!.activeElement]).toEqual(['true', closeButton(el)])
      await userEvent.keyboard('{Enter}')
      closeButton(el).click()
      expect(el.open).toBe(true)
      expect(await axeViolations(el)).toEqual([])
    })

    it('ignores the backdrop unless closedby is any', async () => {
      const { el } = await renderOpen()
      press(el, backdrop(el))
      expect(el.open).toBe(true)
      el.closedBy = 'any'
      await settle()
      const seen = record(el)
      const { left, top } = inner(el).getBoundingClientRect()
      const inside = { x: left + 5, y: top + 5 }
      press(el, inside)
      // Selecting text may end or start outside
      press(el, inside, backdrop(el))
      press(el, backdrop(el), inside)
      expect(el.open).toBe(true)
      press(el, backdrop(el))
      expect([el.open, seen]).toEqual([false, [[false, false, false]]])
    })

    it('closes with a real click on the backdrop', async () => {
      const { el } = await renderOpen('closedby="any"')
      await userEvent.click(document.documentElement, { position: { x: 5, y: 5 }, force: true })
      await settle()
      expect(el.open).toBe(false)
    })

    it('cannot be closed by the user while closedby is none', async () => {
      const { el } = await renderOpen('closedby="none"')
      const seen = record(el)
      for (let i = 0; i < 3; i++) await userEvent.keyboard('{Escape}')
      press(el, backdrop(el))
      await settle()
      expect([el.open, inner(el).open, seen]).toEqual([true, true, []])
      el.closedBy = 'closerequest'
      await settle()
      await userEvent.keyboard('{Escape}')
      await settle()
      expect(el.open).toBe(false)
    })

    it('treats an unknown closedby like the default', async () => {
      const { el } = await renderOpen('closedby="x"')
      press(el, backdrop(el))
      expect(el.open).toBe(true)
      await userEvent.keyboard('{Escape}')
      await settle()
      expect(el.open).toBe(false)
    })

    it.each([{ isComposing: true }, { keyCode: 229 }])('keeps open for an Escape of an input method: %o', async init => {
      const { root } = await renderOpen('', '<input>')
      const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, composed: true, cancelable: true, ...init })
      root.querySelector('input')!.dispatchEvent(event)
      expect(event.defaultPrevented).toBe(true)
    })

    it('closes only an open list inside with the first Escape', async () => {
      const { el, root } = await renderOpen('', '<lzt-select label="s"><lzt-option>a</lzt-option></lzt-select>')
      await userEvent.keyboard('{ArrowDown}')
      expect(root.querySelector('lzt-select')!.open).toBe(true)
      await userEvent.keyboard('{Escape}')
      await settle()
      expect([root.querySelector('lzt-select')!.open, el.open]).toEqual([false, true])
      await userEvent.keyboard('{Escape}')
      await settle()
      expect(el.open).toBe(false)
    })

    it('is not closed by a cancel or close event of its content', async () => {
      const { el, root } = await renderOpen('', '<input type="file">')
      for (const type of ['cancel', 'close']) root.querySelector('input')!.dispatchEvent(new Event(type, { bubbles: true }))
      expect(el.open).toBe(true)
    })
  })

  it('stays open when it is moved, and is modal again', async () => {
    const { el, root } = await renderOpen()
    const seen = record(el)
    root.append(el)
    await settle()
    await settle()
    expect([el.open, inner(el).matches(':modal'), seen]).toEqual([true, true, []])
  })

  it('opens from the attribute, and with a name of the app', async () => {
    const el = await mount<Dialog>('<lzt-dialog open><b slot="label">Rich</b>text</lzt-dialog>')
    await settle()
    expect(inner(el).matches(':modal')).toBe(true)
    await expect.element(page.getByRole('dialog', { name: 'Rich' })).toBeVisible()
    await expect.element(page.getByRole('heading', { name: 'Rich' })).toBeVisible()
  })

  describe('description', () => {
    it('reads a short text that the focus skips', async () => {
      const { el } = await renderOpen()
      expect(inner(el).getAttribute('aria-describedby')).toBe('body')
    })

    it('is left out for a form or a long text', async () => {
      expect(inner((await renderOpen('', '<input>')).el).hasAttribute('aria-describedby')).toBe(false)
      expect(inner((await renderOpen('', '<p style="height: 3000px">x</p>')).el).hasAttribute('aria-describedby')).toBe(false)
    })
  })

  describe('layout', () => {
    it('scrolls only the body, which the keyboard can reach', async () => {
      const { el, root } = await renderOpen('', '<p style="height: 3000px">long</p>')
      const box = inner(el).getBoundingClientRect()
      expect(box.top).toBeGreaterThanOrEqual(16)
      expect(box.bottom).toBeLessThanOrEqual(innerHeight - 16)
      expect(inner(el).scrollHeight).toBeLessThanOrEqual(inner(el).clientHeight)
      expect(body(el).scrollHeight).toBeGreaterThan(body(el).clientHeight)
      const button = root.querySelector('#ok')!.getBoundingClientRect()
      expect(button.bottom).toBeLessThan(box.bottom)
      expect(body(el).tabIndex).toBe(0)
      expect(await axeViolations(el)).toEqual([])
    })

    it('leaves the body out of the tab order when it fits, also after it changed', async () => {
      const { el, root } = await renderOpen('', '<p style="height: 3000px">long</p>')
      root.querySelector('p')!.style.height = '20px'
      await expect.poll(() => body(el).tabIndex).toBe(-1)
    })

    it('scrolls as a whole when the window is too low for a body of its own', async () => {
      await page.viewport(320, 256)
      const { el } = await renderOpen('', '<p style="height: 600px">long</p>')
      const { left, right } = inner(el).getBoundingClientRect()
      expect([left, right].map(Math.round)).toEqual([16, 304])
      expect(inner(el).scrollHeight).toBeGreaterThan(inner(el).clientHeight)
      expect(body(el).scrollHeight).toBe(body(el).clientHeight)
    })

    it('has three widths, md for others', async () => {
      const width = async (size: string) => Math.round(inner((await renderOpen(`size="${size}"`)).el).getBoundingClientRect().width)
      expect([await width('sm'), await width('md'), await width('lg'), await width('x')]).toEqual([384, 512, 768, 512])
    })

    it('is above any z-index and not cut off', async () => {
      const root = await mount(`<main><div style="position: relative; z-index: 0; overflow: hidden; height: 10px">${markup('open')}</div>
        <div style="position: fixed; inset: 0; z-index: 2147483647; background: red"></div></main>`)
      await settle()
      const el = root.querySelector('lzt-dialog')!
      const { left, top } = inner(el).getBoundingClientRect()
      expect(document.elementFromPoint(left + 5, top + 5)).toBe(el)
    })

    it('takes no room and shows no footer without buttons', async () => {
      const root = await mount('<main style="display: flex; gap: 10px"><i>a</i><lzt-dialog label="x">text</lzt-dialog></main>')
      const el = root.querySelector('lzt-dialog')!
      expect(root.querySelector('i')!.getBoundingClientRect().height).toBe(root.getBoundingClientRect().height)
      el.open = true
      await settle()
      expect(el.shadowRoot!.querySelector('footer')!.checkVisibility()).toBe(false)
      expect(inner(el).checkVisibility()).toBe(true)
    })

    it('does not take over the text style of its place', async () => {
      const root = await mount(`<main style="white-space: nowrap; text-align: right; color: red; font-size: 40px">${markup('open')}</main>`)
      await settle()
      const { whiteSpace, textAlign, color, fontSize } = getComputedStyle(body(root.querySelector('lzt-dialog')!))
      expect({ whiteSpace, textAlign, color, fontSize }).toEqual({ whiteSpace: 'normal', textAlign: 'start', color: 'rgb(17, 24, 39)', fontSize: '16px' })
    })
  })

  it('submits a form in the body with a button in the footer', async () => {
    const root = await mount(`<main><lzt-dialog label="x" open><form id="f"><input name="a" value="1"></form>
      <lzt-button slot="footer" type="submit" form="f">Save</lzt-button></lzt-dialog></main>`)
    const onSubmit = vi.fn((event: Event) => event.preventDefault())
    root.querySelector('form')!.addEventListener('submit', onSubmit)
    await settle()
    root.querySelector('lzt-button')!.click()
    await settle()
    expect(onSubmit).toHaveBeenCalledOnce()
  })

  it.each(['light', 'dark'])('has no accessibility violations: %s', async theme => {
    const root = await mount(`<main data-lzt-theme="${theme}">${markup('open')}</main>`)
    await settle()
    expect(await axeViolations(root)).toEqual([])
  })
})

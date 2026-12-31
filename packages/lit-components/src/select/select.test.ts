import { afterEach, describe, expect, it, vi } from 'vitest'
import { cdp, userEvent } from 'vitest/browser'
import { axeViolations, hasAccessibilityTree, mount, settle } from '../test/utils'
import './select'
import type { Option } from '../option/option'
import type { Select } from './select'

const markup = (attributes = '') => `
  <lzt-select label="Fruit" placeholder="pick" ${attributes}>
    <lzt-option value="a">Apple</lzt-option>
    <lzt-option value="b">Banana</lzt-option>
    <lzt-option value="d" disabled>Durian</lzt-option>
    <lzt-option value="m">Mango</lzt-option>
    <lzt-option value="me">Melon</lzt-option>
  </lzt-select>`

const render = (attributes = '') => mount<Select>(markup(attributes))
const button = (el: Select) => el.shadowRoot!.querySelector<HTMLButtonElement>('#control')!
const list = (el: Select) => el.shadowRoot!.querySelector<HTMLElement>('#list')!
const shown = (el: Select) => list(el).matches(':popover-open')
const text = (el: Select) => button(el).innerText.trim()
const options = (el: Select) => [...el.shadowRoot!.querySelectorAll<HTMLElement>('[role="option"]')]
const labels = (el: Select) => options(el).map(option => option.innerText.trim())
const focused = (el: Select) => (el.shadowRoot!.activeElement as HTMLElement | null)?.innerText.trim()
const child = (el: Select, index: number) => el.querySelectorAll('lzt-option')[index]
const press = async (...keys: string[]) => {
  for (const key of keys) await userEvent.keyboard(key)
  await settle()
}
const openWith = async (el: Select, key = '{Enter}') => {
  el.focus()
  await press(key)
}

afterEach(() => vi.restoreAllMocks())

describe('lzt-select', () => {
  // #39
  describe('the shown value', () => {
    it('is the option of the initial value, and the placeholder without one', async () => {
      expect(text(await render('value="b"'))).toBe('Banana')
      expect(text(await render())).toBe('pick')
      expect(text(await render('value="unknown"'))).toBe('pick')
    })

    it('follows value set by the app, including back to none', async () => {
      const el = await render()
      el.value = 'm'
      await settle()
      expect(text(el)).toBe('Mango')
      el.value = ''
      await settle()
      expect(text(el)).toBe('pick')
    })

    it('treats a number as its text, as Solid 1 and plain JavaScript may give one', async () => {
      const form = await mount<HTMLFormElement>(
        '<form><lzt-select name="x"><lzt-option value="1">One</lzt-option></lzt-select></form>'
      )
      const el = form.querySelector<Select>('lzt-select')!
      Object.assign(el, { value: 1 })
      await settle()
      expect([el.value, text(el), new FormData(form).get('x')]).toEqual(['1', 'One', '1'])
    })

    it('treats null and undefined as none', async () => {
      const el = await render('value="b"')
      for (const value of [null, undefined]) {
        Object.assign(el, { value })
        expect(el.value).toBe('')
      }
    })
  })

  // #42
  describe('options', () => {
    it('follow children added, removed and renamed while open', async () => {
      const el = await render('value="b"')
      await openWith(el)
      el.insertAdjacentHTML('beforeend', '<lzt-option value="w">Watermelon</lzt-option>')
      await settle()
      expect(labels(el)).toEqual(['Apple', 'Banana', 'Durian', 'Mango', 'Melon', 'Watermelon'])
      child(el, 5).remove()
      ;(child(el, 1).firstChild as Text).data = 'Renamed'
      child(el, 0).textContent = 'Replaced'
      await settle()
      expect(labels(el)).toEqual(['Replaced', 'Renamed', 'Durian', 'Mango', 'Melon'])
      expect(text(el)).toBe('Renamed')
      expect(focused(el)).toBe('Renamed')
    })

    it.each([
      [
        'property',
        (option: Option) => {
          option.value = 'later'
        }
      ],
      ['attribute', (option: Option) => option.setAttribute('value', 'later')]
    ])('follow the value of a child changed as %s', async (_name, change) => {
      const el = await render('value="later"')
      change(child(el, 1))
      await settle()
      expect(text(el)).toBe('Banana')
    })

    it('that arrive after the value show it, and the form has it all along', async () => {
      const form = await mount<HTMLFormElement>('<form><lzt-select name="x" value="b"></lzt-select></form>')
      const el = form.querySelector('lzt-select')!
      expect(new FormData(form).get('x')).toBe('b')
      el.options = [{ value: 'b', label: 'B' }]
      await settle()
      expect(text(el)).toBe('B')
    })

    it('come from the property before the children, unless it is not a filled array', async () => {
      const el = await render()
      el.options = [
        { value: 'o', label: 'O' },
        { value: 'p', label: 'P', disabled: true }
      ]
      await settle()
      expect(labels(el)).toEqual(['O', 'P'])
      expect(options(el)[1].getAttribute('aria-disabled')).toBe('true')
      for (const value of [null, undefined, [], {}]) {
        Object.assign(el, { options: value })
        await settle()
        expect(labels(el)).toHaveLength(5)
      }
      // What Solid 2 passes for an array without prop:
      expect(labels(await render('options="[object Object]"'))).toHaveLength(5)
    })

    it('without a value have their text as the value', async () => {
      const el = await mount<Select>('<lzt-select label="x"><lzt-option> Red </lzt-option></lzt-select>')
      await openWith(el)
      await press('{Enter}')
      expect(el.value).toBe('Red')
    })

    it('move the focus on when the focused one is removed', async () => {
      const el = await render('value="me"')
      await openWith(el)
      child(el, 4).remove()
      await settle()
      expect(focused(el)).toBe('Mango')
      el.replaceChildren()
      await settle()
      expect(el.shadowRoot!.activeElement).toBe(button(el))
    })
  })

  // #40
  describe('keyboard', () => {
    it.each(['{Enter}', ' ', '{ArrowDown}'])('opens with %j on the first option, or the selected one', async key => {
      const el = await render()
      await openWith(el, key)
      expect([shown(el), focused(el)]).toEqual([true, 'Apple'])
      const selected = await render('value="m"')
      await openWith(selected, key)
      expect(focused(selected)).toBe('Mango')
    })

    it('opens with ArrowUp on the last option, or the selected one', async () => {
      const el = await render()
      await openWith(el, '{ArrowUp}')
      expect(focused(el)).toBe('Melon')
      const selected = await render('value="a"')
      await openWith(selected, '{ArrowUp}')
      expect(focused(selected)).toBe('Apple')
    })

    it('moves with arrows, Home and End, past disabled options and not beyond the ends', async () => {
      const el = await render()
      await openWith(el)
      const steps: [string, string][] = [
        ['{ArrowUp}', 'Apple'],
        ['{ArrowDown}', 'Banana'],
        ['{ArrowDown}', 'Mango'],
        ['{ArrowUp}', 'Banana'],
        ['{End}', 'Melon'],
        ['{ArrowDown}', 'Melon'],
        ['{Home}', 'Apple']
      ]
      for (const [key, expected] of steps) {
        await press(key)
        expect([key, focused(el)]).toEqual([key, expected])
      }
    })

    it('moves to the option that starts with the typed letters, and on with the same letter', async () => {
      const el = await render()
      await openWith(el)
      await press('m')
      expect(focused(el)).toBe('Mango')
      await press('m')
      expect(focused(el)).toBe('Melon')
      const again = await render()
      await openWith(again)
      await press('m', 'e')
      expect(focused(again)).toBe('Melon')
      const disabled = await render()
      await openWith(disabled)
      await press('d')
      expect(focused(disabled)).toBe('Apple')
    })

    it('takes a space as a letter while typing', async () => {
      const el = await mount<Select>(
        '<lzt-select label="x"><lzt-option>New Delhi</lzt-option><lzt-option>New York</lzt-option></lzt-select>'
      )
      await openWith(el)
      await press('n', 'e', 'w', ' ', 'y')
      expect([shown(el), focused(el)]).toEqual([true, 'New York'])
    })

    it.each(['{Enter}', ' '])('selects with %j, closes and goes back to the button', async key => {
      const el = await render()
      await openWith(el)
      await press('{ArrowDown}', key)
      expect([el.value, shown(el), el.shadowRoot!.activeElement]).toEqual(['b', false, button(el)])
    })

    it('closes with Escape without selecting, and leaves a dialog around it open', async () => {
      const dialog = await mount<HTMLDialogElement>(`<dialog>${markup()}</dialog>`)
      dialog.showModal()
      const el = dialog.querySelector('lzt-select')!
      await openWith(el)
      await press('{ArrowDown}', '{Escape}')
      expect([el.value, shown(el), el.shadowRoot!.activeElement, dialog.open]).toEqual(['', false, button(el), true])
      await press('{Escape}')
      expect(dialog.open).toBe(false)
    })

    it('closes with Tab without selecting, and moves on', async () => {
      const root = await mount(`<div>${markup()}<button id="next">next</button></div>`)
      const el = root.querySelector('lzt-select')!
      await openWith(el)
      await press('{ArrowDown}', '{Tab}')
      expect([el.value, shown(el), document.activeElement?.id]).toEqual(['', false, 'next'])
    })

    // The keys that end or cancel a conversion
    it.each([{ isComposing: true }, { keyCode: 229 }])('does nothing for keys of an input method: %o', async init => {
      const el = await render()
      await openWith(el)
      for (const key of ['Enter', 'Escape', 'ArrowDown']) {
        options(el)[0].dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, composed: true, ...init }))
      }
      await settle()
      expect([shown(el), el.value, focused(el)]).toEqual([true, '', 'Apple'])
    })
  })

  describe('pointer', () => {
    it('opens and closes with the button, and selects', async () => {
      const el = await render()
      await userEvent.click(button(el))
      expect(shown(el)).toBe(true)
      await userEvent.click(button(el))
      expect(shown(el)).toBe(false)
      await userEvent.click(button(el))
      await userEvent.click(options(el)[3])
      expect([el.value, shown(el), el.shadowRoot!.activeElement]).toEqual(['m', false, button(el)])
    })

    it('does not select a disabled option', async () => {
      const el = await render()
      await userEvent.click(button(el))
      options(el)[2].click()
      expect([el.value, shown(el)]).toEqual(['', true])
    })

    it('closes with a click outside, and keeps the focus unless something else takes it', async () => {
      const root = await mount(`<div>${markup()}<p style="margin-top: 20rem">text</p><button>other</button></div>`)
      const el = root.querySelector('lzt-select')!
      await userEvent.click(button(el))
      await userEvent.click(root.querySelector('p')!)
      await settle()
      expect([shown(el), el.open, el.shadowRoot!.activeElement]).toEqual([false, false, button(el)])
      await userEvent.click(button(el))
      await userEvent.click(root.querySelector('button')!)
      await settle()
      expect([shown(el), document.activeElement]).toEqual([false, root.querySelector('button')])
    })

    it('only focuses the button through the label, like a native select', async () => {
      const el = await render()
      await userEvent.click(el.shadowRoot!.querySelector('label')!)
      expect([shown(el), el.shadowRoot!.activeElement]).toEqual([false, button(el)])
    })
  })

  describe('events', () => {
    it('sends nothing when the selected option is chosen again', async () => {
      const el = await render('value="a"')
      const onChange = vi.fn()
      el.addEventListener('input', onChange)
      el.addEventListener('change', onChange)
      await openWith(el)
      await press('{Enter}')
      expect([shown(el), onChange.mock.calls.length]).toEqual([false, 0])
    })

    it('sends openchange after the user opened or closed it, not after the app did', async () => {
      const root = await mount(`<div>${markup()}<p style="margin-top: 20rem">text</p></div>`)
      const el = root.querySelector('lzt-select')!
      const seen: unknown[] = []
      root.addEventListener('openchange', event => {
        seen.push([(event as CustomEvent).detail, el.open, shown(el), event.composed])
      })
      const opened = [{ open: true }, true, true, false]
      const closed = [{ open: false }, false, false, false]
      await openWith(el)
      await press('{Escape}')
      expect(seen.splice(0)).toEqual([opened, closed])
      await userEvent.click(button(el))
      await userEvent.click(root.querySelector('p')!)
      await settle()
      expect(seen.splice(0)).toEqual([opened, closed])

      el.open = true
      await settle()
      expect(shown(el)).toBe(true)
      el.open = false
      await settle()
      expect([shown(el), seen]).toEqual([false, []])
    })
  })

  describe('open', () => {
    it('can be set from the start, but not while disabled', async () => {
      expect(shown(await render('open'))).toBe(true)
      const el = await render('open disabled')
      expect([shown(el), el.open]).toEqual([false, false])
    })

    it('ends when it is disabled or removed', async () => {
      const el = await render('open')
      el.disabled = true
      await settle()
      expect([shown(el), el.open]).toEqual([false, false])
      el.disabled = false
      el.open = true
      await settle()
      el.remove()
      expect(el.open).toBe(false)
    })
  })

  describe('place of the list', () => {
    const boxes = (el: Select) => [button(el), list(el)].map(element => element.getBoundingClientRect())
    // Browsers without CSS anchor positioning get the place from a script
    describe.each([
      ['CSS', true],
      ['a script', false]
    ])('by %s', (_name, supported) => {
      const inPage = async (before: string) => {
        if (!supported) vi.spyOn(CSS, 'supports').mockReturnValue(false)
        const root = await mount(
          `<div>${before}<div style="overflow: hidden; height: 70px; width: 300px">${markup()}</div><div style="height: 2000px"></div></div>`
        )
        const el = root.querySelector('lzt-select')!
        await openWith(el)
        return el
      }

      it('is below the button, as wide, and not cut off by the parent', async () => {
        const el = await inPage('')
        const [control, popup] = boxes(el)
        expect(popup.top - control.bottom).toBeCloseTo(4, 0)
        expect(popup.left).toBeCloseTo(control.left, 0)
        expect(popup.width).toBeCloseTo(control.width, 0)
        const last = options(el)[4].getBoundingClientRect()
        expect(document.elementFromPoint(last.left + 5, last.bottom - 5)).toBe(el)
      })

      it('is above without room below, and stays at the button while scrolling', async () => {
        const el = await inPage(`<div style="height: ${innerHeight - 90}px"></div>`)
        const [control, popup] = boxes(el)
        expect(control.top - popup.bottom).toBeCloseTo(4, 0)
        scrollTo(0, 20)
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
        const [movedControl, movedPopup] = boxes(el)
        expect(movedControl.top).toBeCloseTo(control.top - 20, 0)
        expect(movedControl.top - movedPopup.bottom).toBeCloseTo(4, 0)
        scrollTo(0, 0)
      })
    })
  })

  describe('accessibility', () => {
    it.each(['light', 'dark'])('has no violations while closed, open and wrong: %s', async theme => {
      const root = await mount(
        `<div data-lzt-theme="${theme}" style="background: ${theme === 'dark' ? '#111827' : '#fff'}">${markup('value="b" required help="help"')}</div>`
      )
      const el = root.querySelector('lzt-select')!
      expect(await axeViolations(el)).toEqual([])
      await openWith(el)
      expect(await axeViolations(el)).toEqual([])
      Object.assign(el, { open: false, invalid: true, error: 'wrong' })
      await settle()
      expect(await axeViolations(el)).toEqual([])
    })

    it.runIf(hasAccessibilityTree)('tells its name, value and states to assistive technology', async () => {
      const el = await render('value="b" required')
      interface AXNode {
        role?: { value?: string }
        name?: { value?: string }
        value?: { value?: string }
        properties?: { name: string; value: { type: string; value: unknown } }[]
      }
      const client = cdp() as unknown as {
        send(method: 'Page.getFrameTree'): Promise<{ frameTree: { childFrames: { frame: { id: string } }[] } }>
        send(method: 'Accessibility.getFullAXTree', params: { frameId: string }): Promise<{ nodes: AXNode[] }>
      }
      // The tests run in a frame
      const { frameTree } = await client.send('Page.getFrameTree')
      const { nodes } = await client.send('Accessibility.getFullAXTree', { frameId: frameTree.childFrames[0].frame.id })
      const node = nodes.find(candidate => candidate.role?.value === 'combobox')!
      expect([node.name?.value, node.value?.value]).toEqual(['Fruit', 'Banana'])
      expect(node.properties).toContainEqual({ name: 'required', value: { type: 'boolean', value: true } })
      expect(node.properties).toContainEqual({ name: 'expanded', value: { type: 'booleanOrUndefined', value: false } })
      expect(options(el).map(option => option.getAttribute('aria-selected'))).toEqual([
        'false',
        'true',
        'false',
        'false',
        'false'
      ])
    })

    it('marks the selected option with more than a color', async () => {
      const el = await render('value="b" open')
      expect(
        options(el).map(option => !!option.querySelector('svg')?.checkVisibility({ visibilityProperty: true }))
      ).toEqual([false, true, false, false, false])
    })
  })
})

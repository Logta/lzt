import { afterEach, describe, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import { axeViolations, emulate, mount, settle } from '../test/utils'
import './combobox'
import type { Combobox } from './combobox'

const markup = (attributes = '') => `
  <lzt-combobox label="Customer" placeholder="search" ${attributes}>
    <lzt-option value="ao">青空商店</lzt-option>
    <lzt-option value="mi">みどり印刷</lzt-option>
    <lzt-option value="mk">ミナトカンパニー</lzt-option>
    <lzt-option value="ab" disabled>ABC Closed</lzt-option>
    <lzt-option value="ac">ABC Trading</lzt-option>
  </lzt-combobox>`

const render = (attributes = '') => mount<Combobox>(markup(attributes))
const input = (el: Combobox) => el.shadowRoot!.querySelector<HTMLInputElement>('#control')!
const toggle = (el: Combobox) => el.shadowRoot!.querySelector<HTMLButtonElement>('.box button')!
const popup = (el: Combobox) => el.shadowRoot!.querySelector<HTMLElement>('[popover]')!
const shown = (el: Combobox) => popup(el).matches(':popover-open')
const options = (el: Combobox) => [...el.shadowRoot!.querySelectorAll<HTMLElement>('[role="option"]')]
const labels = (el: Combobox) => options(el).map(option => option.innerText.trim())
const highlighted = (el: Combobox) => {
  const id = input(el).getAttribute('aria-activedescendant')
  return id ? el.shadowRoot!.getElementById(id)?.innerText.trim() : undefined
}
// The machine works through queued steps, some of them in the next frame
const wait = async () => {
  await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  await settle()
}
const press = async (...keys: string[]) => {
  for (const key of keys) {
    await userEvent.keyboard(key)
    await wait()
  }
}
const type = async (el: Combobox, text: string) => {
  await userEvent.fill(input(el), text)
  await wait()
}

afterEach(() => vi.restoreAllMocks())

describe('lzt-combobox', () => {
  describe('the shown text', () => {
    it('is the option of the value, from the start, set later and back to none', async () => {
      const el = await render('value="mi"')
      expect(input(el).value).toBe('みどり印刷')
      el.value = 'ao'
      await wait()
      expect(input(el).value).toBe('青空商店')
      el.value = ''
      await wait()
      expect([input(el).value, input(el).placeholder]).toEqual(['', 'search'])
    })

    it('follows options that arrive or are renamed after the value', async () => {
      const form = await mount<HTMLFormElement>('<form><lzt-combobox name="x" value="b"></lzt-combobox></form>')
      const el = form.querySelector('lzt-combobox')!
      expect([input(el).value, new FormData(form).get('x')]).toEqual(['', 'b'])
      el.options = [{ value: 'b', label: 'B' }]
      await wait()
      expect(input(el).value).toBe('B')
      el.options = [{ value: 'b', label: 'Renamed' }]
      await wait()
      expect(input(el).value).toBe('Renamed')
    })

    it('is not touched while the user types and the options change', async () => {
      const el = await render('value="mi"')
      await type(el, '商')
      el.insertAdjacentHTML('beforeend', '<lzt-option value="n">新しい商会</lzt-option>')
      await wait()
      expect([input(el).value, labels(el)]).toEqual(['商', ['青空商店', '新しい商会']])
    })
  })

  describe('filter', () => {
    it('offers the options that contain the text, whatever the width, case or kana', async () => {
      const el = await render()
      for (const [text, expected] of [
        ['商店', ['青空商店']],
        ['ミドリ', ['みどり印刷']],
        ['みなと', ['ミナトカンパニー']],
        ['ａｂｃ', ['ABC Closed', 'ABC Trading']],
        [' trading ', ['ABC Trading']]
      ] as const) {
        await type(el, text)
        expect([text, shown(el), labels(el)]).toEqual([text, true, expected])
      }
    })

    it('says that nothing matches', async () => {
      const el = await render()
      await type(el, 'zzz')
      expect([shown(el), options(el).length]).toEqual([true, 0])
      expect(popup(el).innerText.trim()).toBe('該当する選択肢がありません')
      expect(await axeViolations(el)).toEqual([])
    })

    it('starts over with all options when the list is opened again', async () => {
      const el = await render()
      await type(el, '商店')
      await press('{Enter}')
      expect(el.value).toBe('ao')
      await press('{ArrowDown}')
      expect([labels(el).length, highlighted(el)]).toEqual([5, '青空商店'])
    })
  })

  describe('keyboard', () => {
    it('selects the first match with Enter, without submitting the form', async () => {
      const form = await mount<HTMLFormElement>(`<form>${markup('name="x"')}</form>`)
      const onSubmit = vi.fn((event: Event) => event.preventDefault())
      form.addEventListener('submit', onSubmit)
      const el = form.querySelector('lzt-combobox')!
      await type(el, 'abc')
      expect(highlighted(el)).toBe('ABC Trading')
      await press('{Enter}')
      expect([el.value, input(el).value, shown(el), onSubmit.mock.calls.length]).toEqual([
        'ac',
        'ABC Trading',
        false,
        0
      ])
      await press('{Enter}')
      expect(onSubmit).toHaveBeenCalledOnce()
    })

    it('opens with the arrows and moves without leaving the input or going around', async () => {
      const el = await render()
      el.focus()
      await press('{ArrowDown}')
      expect([shown(el), highlighted(el)]).toEqual([true, '青空商店'])
      const steps: [string, string][] = [
        ['{ArrowUp}', '青空商店'],
        ['{ArrowDown}', 'みどり印刷'],
        ['{End}', 'ABC Trading'],
        ['{ArrowDown}', 'ABC Trading'],
        ['{ArrowUp}', 'ミナトカンパニー'],
        ['{Home}', '青空商店']
      ]
      for (const [key, expected] of steps) {
        await press(key)
        expect([key, highlighted(el)]).toEqual([key, expected])
      }
      expect(el.shadowRoot!.activeElement).toBe(input(el))
      await press('{Escape}', '{ArrowUp}')
      expect(highlighted(el)).toBe('ABC Trading')
    })

    it('goes back to the selected text with Escape, and closes a dialog only with the next one', async () => {
      const dialog = await mount<HTMLDialogElement>(`<dialog>${markup('value="mi"')}</dialog>`)
      dialog.showModal()
      const el = dialog.querySelector('lzt-combobox')!
      await type(el, 'abc')
      await press('{Escape}')
      expect([shown(el), el.value, input(el).value, dialog.open]).toEqual([false, 'mi', 'みどり印刷', true])
      await press('{Escape}')
      expect(dialog.open).toBe(false)
    })

    it('goes back to the selected text with Tab, and moves on past the toggle', async () => {
      const root = await mount(`<div>${markup('value="mi"')}<button id="next">next</button></div>`)
      const el = root.querySelector('lzt-combobox')!
      await type(el, 'abc')
      await press('{Tab}')
      expect([shown(el), el.value, input(el).value, document.activeElement?.id]).toEqual([
        false,
        'mi',
        'みどり印刷',
        'next'
      ])
    })

    it.each([{ isComposing: true }, { keyCode: 229 }])('does nothing for keys of an input method: %o', async init => {
      const form = await mount<HTMLFormElement>(`<form>${markup()}</form>`)
      const onSubmit = vi.fn((event: Event) => event.preventDefault())
      form.addEventListener('submit', onSubmit)
      const el = form.querySelector('lzt-combobox')!
      const send = (key: string) =>
        input(el).dispatchEvent(
          new KeyboardEvent('keydown', { key, bubbles: true, composed: true, cancelable: true, ...init })
        )
      await type(el, 'abc')
      for (const key of ['ArrowDown', 'Escape', 'Enter']) send(key)
      await wait()
      expect([shown(el), el.value, input(el).value, highlighted(el)]).toEqual([true, '', 'abc', 'ABC Trading'])
      await press('{Escape}')
      send('Enter')
      await wait()
      expect(onSubmit).not.toHaveBeenCalled()
    })
  })

  describe('clearing the text', () => {
    it('clears the value, and reports the change when the user leaves', async () => {
      const root = await mount(`<div>${markup('value="mi" required')}<button>next</button></div>`)
      const el = root.querySelector('lzt-combobox')!
      const seen: string[] = []
      for (const name of ['input', 'change']) el.addEventListener(name, () => seen.push(`${name} ${el.value}`))
      await type(el, '')
      expect([el.value, highlighted(el), seen]).toEqual(['', undefined, ['input ']])
      await press('{Tab}')
      expect([shown(el), seen]).toEqual([false, ['input ', 'change ']])
      expect(input(el).getAttribute('aria-invalid')).toBe('true')
    })

    it('does not select anything with Enter', async () => {
      const el = await render('value="mi"')
      await type(el, 'abc')
      await type(el, '')
      await press('{Enter}')
      expect([el.value, input(el).value]).toEqual(['', ''])
    })
  })

  describe('pointer', () => {
    it('opens and closes with the toggle, keeps the focus in the input, and selects', async () => {
      const el = await render('value="mi"')
      await userEvent.click(toggle(el))
      await wait()
      expect([shown(el), labels(el).length, el.shadowRoot!.activeElement]).toEqual([true, 5, input(el)])
      await userEvent.click(toggle(el))
      await wait()
      expect(shown(el)).toBe(false)
      await userEvent.click(toggle(el))
      await wait()
      await userEvent.click(options(el)[0])
      await wait()
      expect([el.value, input(el).value, shown(el), el.shadowRoot!.activeElement]).toEqual([
        'ao',
        '青空商店',
        false,
        input(el)
      ])
    })

    it('does not select a disabled option', async () => {
      const el = await render('open')
      await wait()
      options(el)[3].click()
      await wait()
      expect([el.value, shown(el)]).toEqual(['', true])
    })

    it('goes back to the selected text with a click outside', async () => {
      const root = await mount(`<div>${markup('value="mi"')}<p style="margin-top: 20rem">text</p></div>`)
      const el = root.querySelector('lzt-combobox')!
      await type(el, 'abc')
      await userEvent.click(root.querySelector('p')!)
      await wait()
      expect([shown(el), el.open, el.value, input(el).value]).toEqual([false, false, 'mi', 'みどり印刷'])
    })
  })

  describe('events', () => {
    it('sends input and change for a selection, and nothing while typing', async () => {
      const root = await mount(`<div>${markup()}</div>`)
      const el = root.querySelector('lzt-combobox')!
      const seen: string[] = []
      for (const name of ['input', 'change']) root.addEventListener(name, () => seen.push(`${name} ${el.value}`))
      await type(el, '商店')
      expect(seen).toEqual([])
      await press('{Enter}')
      expect(seen.splice(0)).toEqual(['input ao', 'change ao'])
      await press('{ArrowDown}', '{Enter}')
      expect(seen).toEqual([])
    })

    it('sends openchange after the user opened or closed it, not after the app did', async () => {
      const el = await render()
      const seen: unknown[] = []
      el.addEventListener('openchange', event => seen.push([(event as CustomEvent).detail.open, el.open, shown(el)]))
      el.focus()
      await press('{ArrowDown}', '{Escape}')
      expect(seen.splice(0)).toEqual([
        [true, true, true],
        [false, false, false]
      ])
      el.open = true
      await wait()
      expect(shown(el)).toBe(true)
      el.open = false
      await wait()
      expect([shown(el), seen]).toEqual([false, []])
    })
  })

  it('cannot be changed or opened while read-only or disabled', async () => {
    for (const attribute of ['readonly', 'disabled']) {
      const el = await render(`value="mi" ${attribute}`)
      el.focus()
      await press('{ArrowDown}')
      toggle(el).click()
      await wait()
      expect([attribute, shown(el), el.value]).toEqual([attribute, false, 'mi'])
    }
  })

  it('works again after it was moved', async () => {
    const root = await mount(`<div>${markup('value="mi"')}<section></section></div>`)
    const el = root.querySelector('lzt-combobox')!
    await type(el, 'abc')
    root.querySelector('section')!.append(el)
    await wait()
    expect([shown(el), el.open, input(el).value]).toEqual([false, false, 'みどり印刷'])
    await type(el, 'abc')
    await press('{Enter}')
    expect(el.value).toBe('ac')
  })

  it('has its list at the input, not cut off by the parent, and above without room below', async () => {
    const at = async (before: number) => {
      const root = await mount(
        `<div><div style="height: ${before}px"></div><div style="overflow: hidden; height: 70px; width: 300px">${markup()}</div></div>`
      )
      const el = root.querySelector('lzt-combobox')!
      el.focus()
      await press('{ArrowDown}')
      const last = options(el)[4].getBoundingClientRect()
      expect(document.elementFromPoint(last.left + 5, last.bottom - 5)).toBe(el)
      return [el.shadowRoot!.querySelector('.box')!, popup(el)].map(element => element.getBoundingClientRect())
    }
    const [control, below] = await at(0)
    expect(below.top - control.bottom).toBeCloseTo(4, 0)
    expect([below.left, below.width].map(Math.round)).toEqual([control.left, control.width].map(Math.round))
    const [low, above] = await at(innerHeight - 90)
    expect(low.top - above.bottom).toBeCloseTo(4, 0)
  })

  describe('accessibility', () => {
    it.each(['light', 'dark'])('has no violations while closed, open and wrong: %s', async theme => {
      const root = await mount(
        `<div data-lzt-theme="${theme}" style="background: ${theme === 'dark' ? '#111827' : '#fff'}">${markup('value="mi" required help="help"')}</div>`
      )
      const el = root.querySelector('lzt-combobox')!
      expect(await axeViolations(el)).toEqual([])
      el.focus()
      await press('{ArrowDown}', '{ArrowDown}')
      expect(await axeViolations(el)).toEqual([])
      await press('{Escape}')
      Object.assign(el, { invalid: true, error: 'wrong' })
      await wait()
      expect(await axeViolations(el)).toEqual([])
    })

    it('names the list like the input, also from outside', async () => {
      const root = await mount(
        `<div><label for="c">Outer</label><lzt-combobox id="c"><lzt-option>x</lzt-option></lzt-combobox></div>`
      )
      const el = root.querySelector('lzt-combobox')!
      const listbox = el.shadowRoot!.querySelector('[role=listbox]')!
      expect([listbox.getAttribute('aria-label'), listbox.hasAttribute('aria-labelledby')]).toEqual(['Outer', false])
      el.label = 'Own'
      await wait()
      expect([listbox.hasAttribute('aria-label'), listbox.getAttribute('aria-labelledby')]).toEqual([false, 'label'])
    })

    it('announces the number of matches in Japanese, inside the element', async () => {
      const el = await render()
      await type(el, '商店')
      await vi.waitFor(() => expect(el.shadowRoot!.querySelector('[role=status]')?.textContent).toBe('1件あります'), {
        timeout: 3000
      })
      expect(document.body.querySelector(':scope > [aria-live]')).toBeNull()
    })

    it('shows the highlighted option with an outline, also in forced colors', async () => {
      await emulate([{ name: 'forced-colors', value: 'active' }])
      const el = await render()
      el.focus()
      await press('{ArrowDown}')
      const style = getComputedStyle(options(el)[0])
      expect([style.outlineStyle, style.outlineWidth]).toEqual(['solid', '2px'])
      await emulate([])
    })
  })
})

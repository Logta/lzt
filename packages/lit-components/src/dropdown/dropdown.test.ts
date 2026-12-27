import { afterEach, describe, expect, it, vi } from 'vitest'
import { cdp, userEvent } from 'vitest/browser'
import { axeViolations, mount, settle } from '../test/utils'
import './dropdown'
import type { Dropdown, DropdownItem } from './dropdown'

const markup = (attributes = '') => `
  <lzt-dropdown label="pick" ${attributes}>
    <lzt-dropdown-item value="x">X</lzt-dropdown-item>
    <lzt-dropdown-item value="y">Y</lzt-dropdown-item>
    <lzt-dropdown-item value="z">Z</lzt-dropdown-item>
  </lzt-dropdown>`

const render = (attributes = '') => mount<Dropdown>(markup(attributes))
const trigger = (el: Dropdown) => el.shadowRoot!.querySelector<HTMLButtonElement>('.dropdown-trigger')!
const label = (el: Dropdown) => trigger(el).querySelector('.dropdown-trigger-label')!.textContent
const options = (el: Dropdown) => [...el.shadowRoot!.querySelectorAll<HTMLElement>('[role="option"]')]
const focused = (el: Dropdown) => (el.shadowRoot!.activeElement as HTMLElement | null) ?? null
const item = (el: Dropdown, index: number) => el.children[index] as DropdownItem

async function open(el: Dropdown) {
  trigger(el).click()
  await settle()
}

async function press(keys: string) {
  await userEvent.keyboard(keys)
  await settle()
}

describe('lzt-dropdown', () => {
  it('names its successor in the console, once', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    await render()
    await render()
    expect(warn.mock.calls).toEqual([['<lzt-dropdown>: lzt-dropdown は非推奨です。lzt-select を使ってください。']])
    warn.mockRestore()
  })

  it('shows the item that matches the initial value', async () => {
    expect(label(await render('value="y"'))).toBe('Y')
  })

  it('selects on click, reports the change and closes', async () => {
    const el = await render('value="y"')
    const onChange = vi.fn()
    el.addEventListener('change', event => onChange((event as CustomEvent).detail))
    await open(el)
    options(el)[0].click()
    await settle()
    expect(onChange).toHaveBeenCalledExactlyOnceWith({ value: 'x', previousValue: 'y', label: 'X' })
    expect(options(el)).toHaveLength(0)
    expect(label(el)).toBe('X')
  })

  it('follows value set from outside, including a reset', async () => {
    const el = await render()
    el.value = 'z'
    await settle()
    expect(label(el)).toBe('Z')
    el.value = ''
    await settle()
    expect(label(el)).toBe('pick')
  })

  it('follows items added and removed after it was first opened', async () => {
    const el = await render()
    await open(el)
    const added = document.createElement('lzt-dropdown-item')
    added.value = 'w'
    added.textContent = 'W'
    el.append(added)
    await settle()
    expect(options(el).map(option => option.dataset.value)).toEqual(['x', 'y', 'z', 'w'])
    added.remove()
    await settle()
    expect(options(el)).toHaveLength(3)
  })

  // Frameworks either rewrite the text node or replace it, which the observer sees differently
  it.each([
    ['rewritten', (target: Element) => { (target.firstChild as Text).data = 'renamed' }],
    ['replaced', (target: Element) => { target.textContent = 'renamed' }]
  ])('follows the text of an item when its text node is %s', async (_name, rename) => {
    const el = await render('value="y"')
    await open(el)
    rename(item(el, 1))
    await settle()
    expect(options(el)[1].textContent!.trim()).toBe('renamed')
    expect(label(el)).toBe('renamed')
  })

  describe('when options is not an array', () => {
    // Solid 2 passes values as attributes by default, which gives options="[object Object]"
    it.each(['[object Object]', '{"a":1}', '"abc"', 'null', ''])('shows the child items (attribute %j)', async value => {
      const el = await mount<Dropdown>(markup(`options='${value}' value="y"`))
      expect(label(el)).toBe('Y')
      await open(el)
      expect(options(el).map(option => option.dataset.value)).toEqual(['x', 'y', 'z'])
    })

    it.each([null, undefined])('shows the child items (property %s)', async value => {
      const el = await render('value="y"')
      Object.assign(el, { options: value })
      await settle()
      expect(label(el)).toBe('Y')
      await open(el)
      expect(options(el)).toHaveLength(3)
    })
  })

  it('prefers the options property over child items', async () => {
    const el = await render()
    el.options = [{ label: 'O', value: 'o' }]
    await open(el)
    expect(options(el).map(option => option.dataset.value)).toEqual(['o'])
  })

  describe('when an item value changes later', () => {
    const ways = {
      property: (target: DropdownItem, value: string) => { target.value = value },
      attribute: (target: DropdownItem, value: string) => target.setAttribute('value', value)
    }

    it.each(Object.entries(ways))('updates the open list (%s)', async (_name, change) => {
      const el = await render()
      const onChange = vi.fn()
      el.addEventListener('change', event => onChange((event as CustomEvent).detail.value))
      await open(el)
      change(item(el, 1), 'changed')
      await settle()
      options(el)[1].click()
      expect(onChange).toHaveBeenCalledExactlyOnceWith('changed')
    })

    it.each(Object.entries(ways))('updates the label while closed (%s)', async (_name, change) => {
      const el = await render('value="later"')
      expect(label(el)).toBe('pick')
      change(item(el, 1), 'later')
      await settle()
      expect(label(el)).toBe('Y')
    })

    it('keeps the focus on the option', async () => {
      const el = await render()
      await open(el)
      const option = options(el)[2]
      option.focus()
      item(el, 2).value = 'changed'
      await settle()
      expect(focused(el)).toBe(option)
      expect(option.dataset.value).toBe('changed')
    })
  })

  describe('keyboard', () => {
    it('opens with Enter, moves with arrows and selects with Enter', async () => {
      const el = await render()
      trigger(el).focus()
      await press('{Enter}')
      expect(focused(el)?.dataset.value).toBe('x')
      await press('{ArrowDown}')
      expect(focused(el)?.dataset.value).toBe('y')
      await press('{Enter}')
      expect(el.value).toBe('y')
      expect(options(el)).toHaveLength(0)
      expect(focused(el)).toBe(trigger(el))
    })

    it('opens with Space on the selected item and closes with Escape', async () => {
      const el = await render('value="y"')
      trigger(el).focus()
      await press(' ')
      expect(focused(el)?.dataset.value).toBe('y')
      await press('{ArrowDown}')
      await press('{Escape}')
      expect(el.value).toBe('y')
      expect(options(el)).toHaveLength(0)
      expect(focused(el)).toBe(trigger(el))
    })

    it('opens at the end with ArrowUp and jumps with Home and End', async () => {
      const el = await render()
      trigger(el).focus()
      await press('{ArrowUp}')
      expect(focused(el)?.dataset.value).toBe('z')
      await press('{Home}')
      expect(focused(el)?.dataset.value).toBe('x')
      await press('{End}')
      expect(focused(el)?.dataset.value).toBe('z')
    })

    it('closes without selecting on Tab and moves on', async () => {
      await mount(`<div>${markup()}<button id="next">next</button></div>`)
      const el = document.querySelector('lzt-dropdown')!
      trigger(el).focus()
      await press('{Enter}')
      await press('{Tab}')
      expect(el.value).toBe('')
      expect(options(el)).toHaveLength(0)
      expect(document.activeElement?.id).toBe('next')
    })
  })

  it('closes on a click outside', async () => {
    const el = await render()
    await open(el)
    document.body.click()
    await settle()
    expect(options(el)).toHaveLength(0)
  })

  // The dropdown is not form-associated yet; this only guards against accidental submission.
  it('does not submit the surrounding form while choosing', async () => {
    const form = await mount<HTMLFormElement>(`<form>${markup()}</form>`)
    const onSubmit = vi.fn((event: Event) => event.preventDefault())
    form.addEventListener('submit', onSubmit)
    const el = form.querySelector('lzt-dropdown')!
    await open(el)
    options(el)[0].click()
    await settle()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('has the height and text of a medium control, whatever the text of the page', async () => {
    const el = await render()
    el.style.cssText = 'font-size: 12px; line-height: 2.5'
    await open(el)
    for (const part of [trigger(el), options(el)[0]]) {
      expect(part.getBoundingClientRect().height).toBe(40)
      expect(getComputedStyle(part).fontSize).toBe('16px')
    }
  })

  it('has a border that stands out from the page', async () => {
    const el = await render()
    expect(getComputedStyle(trigger(el)).borderTopColor).toBe('rgb(107, 114, 128)')
  })

  describe('focus', () => {
    const emulate = (features: { name: string, value: string }[]) =>
      (cdp() as unknown as { send(method: string, params: object): Promise<void> }).send('Emulation.setEmulatedMedia', { features })
    afterEach(() => emulate([]))

    // A box-shadow is not drawn in forced colors
    it.each(['none', 'active'])('shows the keyboard focus with an outline, forced colors: %s', async value => {
      await emulate([{ name: 'forced-colors', value }])
      const el = await render()
      await userEvent.tab()
      expect(focused(el)).toBe(trigger(el))
      const { outlineStyle, outlineWidth, boxShadow } = getComputedStyle(trigger(el))
      expect([outlineStyle, outlineWidth, boxShadow]).toEqual(['solid', '2px', 'none'])
    })
  })

  it('has no accessibility violations while closed or open', async () => {
    const el = await render('value="y"')
    expect(await axeViolations(el)).toEqual([])
    await open(el)
    expect(await axeViolations(el)).toEqual([])
  })
})

import { afterEach, describe, expect, it, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { axeViolations, emulate, mount, settle } from '../test/utils'
import './checkbox'
import type { Checkbox } from './checkbox'

const inner = (host: Element) => host.shadowRoot!.querySelector<HTMLInputElement>('#control')!
const state = ({ checked, indeterminate }: Checkbox | HTMLInputElement) => ({ checked, indeterminate })

describe('lzt-checkbox', () => {
  it('has the role and state of a checkbox', async () => {
    await mount('<lzt-checkbox label="通知" checked></lzt-checkbox>')
    await expect.element(page.getByRole('checkbox', { name: '通知' })).toBeChecked()
    expect(inner(document.querySelector('lzt-checkbox')!).hasAttribute('role')).toBe(false)
  })

  it.each([
    [
      'its own label',
      '<div><lzt-checkbox label="x"></lzt-checkbox></div>',
      (root: Element) => userEvent.click(root.querySelector('lzt-checkbox')!.shadowRoot!.querySelector('label')!)
    ],
    [
      'its slotted label',
      '<div><lzt-checkbox><b slot="label">x</b></lzt-checkbox></div>',
      (root: Element) => userEvent.click(root.querySelector('b')!)
    ],
    [
      'an outer label',
      '<div><label for="s">x</label><lzt-checkbox id="s"></lzt-checkbox></div>',
      (root: Element) => userEvent.click(root.querySelector('label')!)
    ],
    [
      'a label around it',
      '<div><label><b>x</b><lzt-checkbox></lzt-checkbox></label></div>',
      (root: Element) => userEvent.click(root.querySelector('b')!)
    ],
    [
      'itself in a label',
      '<div><label><b>x</b><lzt-checkbox></lzt-checkbox></label></div>',
      () => userEvent.click(page.getByRole('checkbox'))
    ],
    [
      'click()',
      '<div><lzt-checkbox></lzt-checkbox></div>',
      async (root: Element) => root.querySelector('lzt-checkbox')!.click()
    ],
    [
      'click() in a label',
      '<div><label><b>x</b><lzt-checkbox></lzt-checkbox></label></div>',
      async (root: Element) => root.querySelector('lzt-checkbox')!.click()
    ]
  ])('is toggled once by %s', async (_name, markup, activate) => {
    const root = await mount(markup)
    const host = root.querySelector('lzt-checkbox')!
    const onChange = vi.fn()
    host.addEventListener('change', onChange)
    await activate(root)
    await settle()
    expect(host.checked).toBe(true)
    expect(onChange).toHaveBeenCalledOnce()
  })

  it('is not toggled while disabled, or by a click beside it', async () => {
    const disabled = await mount<Checkbox>('<lzt-checkbox disabled></lzt-checkbox>')
    disabled.click()
    expect(disabled.checked).toBe(false)
    const padded = await mount<Checkbox>('<lzt-checkbox style="display: block; padding: 20px"></lzt-checkbox>')
    await userEvent.click(padded, { position: { x: 5, y: 5 } })
    expect(padded.checked).toBe(false)
  })

  it('can be cancelled by a click listener', async () => {
    const host = await mount<Checkbox>('<lzt-checkbox label="x"></lzt-checkbox>')
    host.addEventListener('click', event => event.preventDefault())
    await userEvent.click(inner(host))
    expect([host.checked, inner(host).checked]).toEqual([false, false])
  })

  it('sends the value of every chosen one of the same name', async () => {
    const form = await mount<HTMLFormElement>(`<form>
      <lzt-checkbox name="x" value="a" checked></lzt-checkbox><lzt-checkbox name="x" value="b" checked></lzt-checkbox>
      <lzt-checkbox name="x" value="c"></lzt-checkbox><lzt-checkbox name="y" checked></lzt-checkbox></form>`)
    expect([new FormData(form).getAll('x'), new FormData(form).get('y')]).toEqual([['a', 'b'], 'on'])
  })

  describe('indeterminate', () => {
    it.each(['', 'checked'])('is like the native one after a click and Space: %s', async checked => {
      for (const press of [
        (element: Element) => userEvent.click(element),
        async (element: HTMLElement) => {
          element.focus()
          await userEvent.keyboard(' ')
        }
      ]) {
        const root = await mount(
          `<div><lzt-checkbox label="x" ${checked} indeterminate></lzt-checkbox><input type="checkbox" ${checked}></div>`
        )
        const host = root.querySelector('lzt-checkbox')!
        const native = root.querySelector('input')!
        native.indeterminate = true
        expect(state(inner(host))).toEqual(state(native))
        const seen: unknown[] = []
        host.addEventListener('input', () => seen.push(state(host)))
        await press(inner(host))
        await press(native)
        await settle()
        expect([state(host), state(inner(host))]).toEqual([state(native), state(native)])
        expect(state(host).indeterminate).toBe(false)
        expect(seen).toEqual([state(host)])
      }
    })

    it('is told to assistive technology, and not to the form', async () => {
      const form = await mount<HTMLFormElement>(
        '<form><lzt-checkbox name="x" label="すべて" indeterminate></lzt-checkbox></form>'
      )
      const host = form.querySelector('lzt-checkbox')!
      await expect.element(page.getByRole('checkbox', { name: 'すべて' })).toBePartiallyChecked()
      expect(
        inner(host)
          .getAttributeNames()
          .filter(name => name.startsWith('aria-'))
      ).toEqual([])
      expect([...new FormData(form)]).toEqual([])
      host.checked = true
      expect([[...new FormData(form)], host.indeterminate]).toEqual([[['x', 'on']], true])
      expect(await axeViolations(form)).toEqual([])
    })

    it('goes back to its initial value on reset', async () => {
      const form = await mount<HTMLFormElement>('<form><lzt-checkbox indeterminate></lzt-checkbox></form>')
      const host = form.querySelector('lzt-checkbox')!
      await userEvent.click(inner(host))
      form.reset()
      expect(state(host)).toEqual({ checked: false, indeterminate: true })
    })
  })

  it('can be pressed on 24px around its center, also without a label', async () => {
    for (const size of ['sm', 'md', 'lg']) {
      const host = await mount<Checkbox>(
        `<lzt-checkbox size="${size}" aria-label="x" style="margin: 50px"></lzt-checkbox>`
      )
      const { left, top, width, height } = inner(host).getBoundingClientRect()
      const [x, y] = [left + width / 2, top + height / 2]
      for (const [dx, dy] of [
        [-11.5, 0],
        [11.5, 0],
        [0, -11.5],
        [0, 11.5]
      ]) {
        expect(host.shadowRoot!.elementFromPoint(x + dx, y + dy)).toBe(inner(host))
      }
    }
  })

  it('stays at the first line of a long label', async () => {
    const root = await mount(
      `<div style="width: 200px">${['短い', '長い文なので、この幅では何行かに折り返す見出しになる'].map(label => `<lzt-checkbox label="${label}"></lzt-checkbox>`).join('')}</div>`
    )
    const [short, long] = [...root.querySelectorAll('lzt-checkbox')].map(
      host =>
        inner(host).getBoundingClientRect().top - host.shadowRoot!.querySelector('label')!.getBoundingClientRect().top
    )
    expect(long).toBe(short)
    expect(root.lastElementChild!.getBoundingClientRect().height).toBeGreaterThan(48)
  })

  describe('look', () => {
    afterEach(() => emulate([]))

    it.each([
      ['the colors of the theme', []],
      ['forced colors', [{ name: 'forced-colors', value: 'active' }]]
    ])('shows its state by a mark, not only by color, with %s', async (_name, features) => {
      await emulate([...features, { name: 'prefers-reduced-motion', value: 'reduce' }])
      const root = await mount(
        `<div>${['', 'checked', 'indeterminate', 'checked indeterminate'].map(attributes => `<lzt-checkbox ${attributes}></lzt-checkbox>`).join('')}</div>`
      )
      const [off, on, some, both] = [...root.querySelectorAll('lzt-checkbox')].map(host => {
        const mark = getComputedStyle(inner(host), '::before')
        const box = getComputedStyle(inner(host))
        return {
          mark: mark.content !== 'none' && [mark.width, mark.height, mark.transform],
          color: mark.borderTopColor,
          background: box.backgroundColor,
          border: box.borderTopWidth
        }
      })
      expect(off.mark).toBe(false)
      expect(on.mark).not.toEqual(some.mark)
      expect(both).toEqual(some)
      for (const { border } of [off, on, some]) expect(border).toBe('1px')
      for (const { color, background } of [on, some]) expect(color).not.toBe(background)
      expect(on.background).not.toBe(off.background)
    })
  })
})

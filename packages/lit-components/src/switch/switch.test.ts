import { describe, expect, it, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { emulate, mount, settle } from '../test/utils'
import './switch'
import type { Switch } from './switch'

const inner = (host: Element) => host.shadowRoot!.querySelector<HTMLInputElement>('#control')!

describe('lzt-switch', () => {
  it('has the role and state of a switch', async () => {
    await mount('<lzt-switch label="通知" checked></lzt-switch>')
    await expect.element(page.getByRole('switch', { name: '通知' })).toBeChecked()
  })

  it('is toggled with Space', async () => {
    const host = await mount<Switch>('<lzt-switch label="x"></lzt-switch>')
    host.focus()
    await userEvent.keyboard(' ')
    expect(host.checked).toBe(true)
    await userEvent.keyboard(' ')
    expect(host.checked).toBe(false)
  })

  it.each([
    [
      'its own label',
      '<div><lzt-switch label="x"></lzt-switch></div>',
      (root: Element) => userEvent.click(root.querySelector('lzt-switch')!.shadowRoot!.querySelector('label')!)
    ],
    [
      'its slotted label',
      '<div><lzt-switch><b slot="label">x</b></lzt-switch></div>',
      (root: Element) => userEvent.click(root.querySelector('b')!)
    ],
    [
      'an outer label',
      '<div><label for="s">x</label><lzt-switch id="s"></lzt-switch></div>',
      (root: Element) => userEvent.click(root.querySelector('label')!)
    ],
    [
      'a label around it',
      '<div><label><b>x</b><lzt-switch></lzt-switch></label></div>',
      (root: Element) => userEvent.click(root.querySelector('b')!)
    ],
    [
      'itself in a label',
      '<div><label><b>x</b><lzt-switch></lzt-switch></label></div>',
      () => userEvent.click(page.getByRole('switch'))
    ],
    [
      'click()',
      '<div><lzt-switch></lzt-switch></div>',
      async (root: Element) => root.querySelector('lzt-switch')!.click()
    ],
    [
      'click() in a label',
      '<div><label><b>x</b><lzt-switch></lzt-switch></label></div>',
      async (root: Element) => root.querySelector('lzt-switch')!.click()
    ]
  ])('is toggled once by %s', async (_name, markup, activate) => {
    const root = await mount(markup)
    const host = root.querySelector('lzt-switch')!
    const onChange = vi.fn()
    host.addEventListener('change', onChange)
    await activate(root)
    await settle()
    expect(host.checked).toBe(true)
    expect(onChange).toHaveBeenCalledOnce()
  })

  it('is not toggled while disabled, or by a click beside it', async () => {
    const disabled = await mount<Switch>('<lzt-switch disabled></lzt-switch>')
    disabled.click()
    expect(disabled.checked).toBe(false)
    const padded = await mount<Switch>('<lzt-switch style="display: block; padding: 20px"></lzt-switch>')
    await userEvent.click(padded, { position: { x: 5, y: 5 } })
    expect(padded.checked).toBe(false)
  })

  it('can be cancelled by a click listener', async () => {
    const host = await mount<Switch>('<lzt-switch label="x"></lzt-switch>')
    host.addEventListener('click', event => event.preventDefault())
    await userEvent.click(inner(host))
    expect([host.checked, inner(host).checked]).toEqual([false, false])
  })

  it('shows its state with forced colors', async () => {
    await emulate([
      { name: 'forced-colors', value: 'active' },
      { name: 'prefers-reduced-motion', value: 'reduce' }
    ])
    try {
      const root = await mount(
        '<div><lzt-switch></lzt-switch><lzt-switch checked></lzt-switch><i style="color: Highlight"></i></div>'
      )
      const [off, on] = [...root.querySelectorAll('lzt-switch')].map(inner)
      const background = (element: Element, pseudo?: string) => getComputedStyle(element, pseudo).backgroundColor
      expect(background(on)).toBe(getComputedStyle(root.querySelector('i')!).color)
      expect(background(off)).not.toBe(background(on))
      for (const input of [off, on]) expect(background(input, '::before')).not.toBe(background(input))
    } finally {
      await emulate([])
    }
  })

  it('sends its own value', async () => {
    const form = await mount<HTMLFormElement>('<form><lzt-switch name="x" value="yes" checked></lzt-switch></form>')
    expect(new FormData(form).get('x')).toBe('yes')
  })
})

describe('lzt-switch size', () => {
  it('is as high as a line of its label unless told otherwise', async () => {
    const host = await mount<Switch>('<lzt-switch label="通知" style="font-size: 16px; line-height: 1.5"></lzt-switch>')
    const label = host.shadowRoot!.querySelector('label')!
    expect(label.getBoundingClientRect().height).toBe(24)
    expect(inner(host).getBoundingClientRect().height).toBe(24)
  })

  it('can be pressed on 24px around its center, also in size sm', async () => {
    for (const size of ['sm', 'md', 'lg']) {
      const host = await mount<Switch>(`<lzt-switch size="${size}" aria-label="x" style="margin: 50px"></lzt-switch>`)
      const { left, top, width, height } = inner(host).getBoundingClientRect()
      const [x, y] = [left + width / 2, top + height / 2]
      for (const dy of [-11.5, 11.5]) expect(host.shadowRoot!.elementFromPoint(x, y + dy)).toBe(inner(host))
    }
  })
})

import { describe, expect, it } from 'vitest'
import { cdp, page, userEvent } from 'vitest/browser'
import { axeViolations, mount, settle } from '../test/utils'
import './slider'
import type { Slider } from './slider'

const inner = (host: Element) => host.shadowRoot!.querySelector<HTMLInputElement>('#control')!
const slider = (attributes = '', content = '') => mount<Slider>(`<lzt-slider label="速度" ${attributes}>${content}</lzt-slider>`)
const shown = (host: Element) => {
  const slot = host.shadowRoot!.querySelector<HTMLSlotElement>('slot[name=suffix]')!
  return host.shadowRoot!.querySelector<HTMLElement>('#value')!.innerText.trim() + slot.assignedNodes().map(node => node.textContent).join('')
}
/** What the browser tells assistive technology. */
const valueText = (host: Element) => inner(host).getAttribute('aria-valuetext') ?? inner(host).value

describe('lzt-slider', () => {
  it('has the role, name, range and value of a slider', async () => {
    const host = await slider('min="10" max="50" step="5" value="20"')
    const control = page.getByRole('slider', { name: '速度' })
    await expect.element(control).toHaveValue('20')
    const { min, max, step } = inner(host)
    expect([min, max, step, host.value, shown(host)]).toEqual(['10', '50', '5', '20', '20'])
    expect(await axeViolations(host)).toEqual([])
  })

  it('does not say that it is required, because it always has a value', async () => {
    const host = await slider('required')
    expect(host.shadowRoot!.querySelector('label')!.innerText.trim()).toBe('速度')
  })

  describe('keyboard', () => {
    it.each([
      ['ArrowRight', '55'], ['ArrowUp', '55'], ['ArrowLeft', '45'], ['ArrowDown', '45'], ['Home', '0'], ['End', '100']
    ])('%s goes from 50 to %s', async (name, expected) => {
      const host = await slider('step="5" value="50"')
      const events: string[] = []
      for (const type of ['input', 'change']) host.addEventListener(type, () => events.push(`${type} ${host.value}`))
      host.focus()
      await userEvent.keyboard(`{${name}}`)
      expect(events).toEqual([`input ${expected}`, `change ${expected}`])
      expect(shown(host)).toBe(expected)
    })

    it('PageUp and PageDown take larger steps', async () => {
      const host = await slider('value="50"')
      host.focus()
      await userEvent.keyboard('{PageUp}')
      const up = Number(host.value)
      expect(up).toBeGreaterThan(51)
      await userEvent.keyboard('{PageDown}{PageDown}')
      expect(Number(host.value)).toBeLessThan(49)
    })

    it('does nothing while disabled', async () => {
      const host = await slider('value="50" disabled')
      await userEvent.keyboard('{Tab}{ArrowRight}')
      expect([host.value, document.activeElement === host]).toEqual(['50', false])
    })
  })

  it('takes a click over its whole height', async () => {
    const host = await slider('value="50" style="width: 200px"')
    await userEvent.click(inner(host), { position: { x: 195, y: 2 } })
    expect(host.value).toBe('100')
    await userEvent.click(inner(host), { position: { x: 5, y: 26 } })
    expect(host.value).toBe('0')
  })

  describe('value', () => {
    it('starts in the middle, and stays within the range and the steps', async () => {
      const host = await slider('min="0" max="10" step="5"')
      expect(host.value).toBe('5')
      const seen = []
      for (const value of ['99', '-1', '7', 'x', 10]) {
        host.value = value
        await settle()
        seen.push([host.value, shown(host)])
      }
      expect(seen).toEqual(['10', '0', '5', '5', '10'].map(value => [value, value]))
    })

    it('may be set before the range that it needs', async () => {
      const host = await slider('value="50"')
      host.value = 1500
      host.max = 2000
      await settle()
      expect(host.value).toBe('1500')
    })

    it('does not come back once the range has cut it', async () => {
      const host = await slider('value="80"')
      host.max = 50
      await settle()
      host.max = 100
      await settle()
      expect(host.value).toBe('50')
    })

    it('goes back to its attribute on reset, or to the middle', async () => {
      const form = await mount<HTMLFormElement>('<form><lzt-slider name="a" value="30"></lzt-slider><lzt-slider name="b"></lzt-slider></form>')
      for (const host of form.querySelectorAll('lzt-slider')) host.value = 90
      await settle()
      expect(Object.fromEntries(new FormData(form))).toEqual({ a: '90', b: '90' })
      form.reset()
      await settle()
      expect(Object.fromEntries(new FormData(form))).toEqual({ a: '30', b: '50' })
    })
  })

  describe('shown value', () => {
    it('has the unit of the slot, also for assistive technology', async () => {
      const host = await slider('value="5"', '<span slot="suffix">%</span>')
      expect([shown(host), valueText(host)]).toEqual(['5%', '5%'])
      host.focus()
      await userEvent.keyboard('{ArrowRight}')
      expect([shown(host), valueText(host)]).toEqual(['6%', '6%'])
      expect(await axeViolations(host)).toEqual([])
    })

    it('is what format makes of the number, without a change to the form value', async () => {
      const form = await mount<HTMLFormElement>('<form><lzt-slider name="x" label="x" min="0.9" max="0.999" step="0.001" value="0.95"></lzt-slider></form>')
      const host = form.querySelector('lzt-slider')!
      host.format = value => `${(value * 100).toFixed(1)}%`
      await settle()
      expect([shown(host), valueText(host), new FormData(form).get('x')]).toEqual(['95.0%', '95.0%', '0.95'])
      host.format = undefined
      await settle()
      expect([shown(host), inner(host).hasAttribute('aria-valuetext')]).toEqual(['0.95', false])
    })

    it('is not read as a part of the name', async () => {
      await slider('value="5"')
      await expect.element(page.getByRole('slider', { name: '速度', exact: true })).toBeInTheDocument()
    })
  })

  describe('look', () => {
    const emulate = (features: { name: string, value: string }[]) =>
      (cdp() as unknown as { send(method: string, params: object): Promise<void> }).send('Emulation.setEmulatedMedia', { features })

    it('fills the track up to the value', async () => {
      const host = await slider('min="100" max="300" value="150"')
      const fill = () => inner(host).style.getPropertyValue('--fill')
      expect(fill()).toBe('0.25')
      host.value = 300
      expect(fill()).toBe('1')
      Object.assign(host, { min: 5, max: 5 })
      await settle()
      expect(fill()).toBe('0')
    })

    it.each([[[]], [[{ name: 'forced-colors', value: 'active' }]]])('has a focus outline: %o', async features => {
      await emulate(features)
      try {
        const host = await slider()
        await userEvent.keyboard('{Tab}')
        const { outlineStyle, outlineWidth } = getComputedStyle(inner(host))
        expect([host.shadowRoot!.activeElement, outlineStyle, outlineWidth]).toEqual([inner(host), 'solid', '2px'])
      } finally {
        await emulate([])
      }
    })
  })
})

import { describe, expect, it } from 'vitest'
import { commands, userEvent } from 'vitest/browser'
import { axeViolations, mount, settle } from '../test/utils'
import './split'
import type { Split } from './split'

const page = (attributes = '') => `
  <lzt-split label="ファイル一覧の幅" value="25" min="10" max="60" style="width: 408px; height: 400px" ${attributes}>
    <div slot="start">一覧</div>
    <div slot="end">本文</div>
  </lzt-split>
`
const handle = (host: Element) => host.shadowRoot!.querySelector<HTMLElement>('[role=separator]')!
const box = (host: Element, name: string) => host.querySelector(`[slot=${name}]`)!.getBoundingClientRect()
const center = (element: Element) => {
  const { left, top, width, height } = element.getBoundingClientRect()
  return [left + width / 2, top + height / 2] as const
}

function record(host: Split) {
  const seen: string[] = []
  for (const type of ['input', 'change']) host.addEventListener(type, () => seen.push(`${type} ${host.value}`))
  return seen
}

describe('lzt-split', () => {
  it('shares its size between two panes that fill it', async () => {
    const host = await mount<Split>(page())
    const rest = 408 - handle(host).offsetWidth
    expect(box(host, 'start').width).toBeCloseTo(rest * 0.25, 0)
    expect(box(host, 'end').width).toBeCloseTo(rest * 0.75, 0)
    expect([box(host, 'start').height, box(host, 'end').height]).toEqual([400, 400])
  })

  it('stacks the panes when it is vertical', async () => {
    const host = await mount<Split>(page('orientation="vertical"'))
    expect(box(host, 'start').width).toBe(408)
    expect(box(host, 'start').height).toBeCloseTo((400 - handle(host).offsetHeight) * 0.25, 0)
    expect(box(host, 'end').top).toBeGreaterThan(box(host, 'start').bottom)
    expect(handle(host).ariaOrientation).toBe('horizontal')
  })

  it('does not grow with a pane whose content is too large', async () => {
    const host = await mount<Split>(page())
    host.querySelector('[slot=start]')!.innerHTML = '<div style="width: 2000px; height: 2000px"></div>'
    await settle()
    expect(box(host, 'start').width).toBeCloseTo((408 - handle(host).offsetWidth) * 0.25, 0)
    expect(box(host, 'start').height).toBe(400)
  })

  it('tells assistive technology the value, the range and what it is for', async () => {
    const host = await mount<Split>(page())
    const { ariaLabel, ariaValueNow, ariaValueMin, ariaValueMax, ariaOrientation, tabIndex } = handle(host)
    expect([ariaLabel, ariaValueNow, ariaValueMin, ariaValueMax, ariaOrientation, tabIndex]).toEqual([
      'ファイル一覧の幅',
      '25',
      '10',
      '60',
      'vertical',
      0
    ])
    expect(await axeViolations(host)).toEqual([])
  })

  it('moves with the keys, within the range', async () => {
    const host = await mount<Split>(page())
    const seen = record(host)
    handle(host).focus()
    await userEvent.keyboard('{ArrowRight}{ArrowLeft}{ArrowDown}{Home}{ArrowLeft}{End}')
    expect(seen).toEqual([
      'input 27',
      'change 27',
      'input 25',
      'change 25',
      'input 10',
      'change 10',
      'input 60',
      'change 60'
    ])
  })

  it('uses the other arrow keys when it is vertical', async () => {
    const host = await mount<Split>(page('orientation="vertical"'))
    handle(host).focus()
    await userEvent.keyboard('{ArrowRight}{ArrowDown}{ArrowDown}{ArrowUp}')
    expect(host.value).toBe(27)
  })

  it('follows the pointer, and tells the end once', async () => {
    const host = await mount<Split>(page())
    const seen = record(host)
    const [x, y] = center(handle(host))
    await commands.mouse('move', x, y)
    await commands.mouse('down')
    await commands.mouse('move', x + 40, y)
    await commands.mouse('move', x + 80, y)
    await commands.mouse('up')
    expect(host.value).toBeCloseTo(45, 0)
    expect(center(handle(host))[0]).toBeCloseTo(x + 80, -1)
    expect(seen.filter(entry => entry.startsWith('change'))).toEqual([`change ${host.value}`])
    expect(seen.length).toBeGreaterThan(1)
    await commands.mouse('move', x, y)
    expect(host.value).toBeCloseTo(45, 0)
  })

  it('does not tell a press that moves nothing', async () => {
    const host = await mount<Split>(page())
    const seen = record(host)
    await userEvent.click(handle(host))
    expect(seen).toEqual([])
  })

  it('moves the other way in a right-to-left page', async () => {
    const host = await mount<Split>(page('dir="rtl"'))
    handle(host).focus()
    await userEvent.keyboard('{ArrowLeft}')
    expect(host.value).toBe(27)
  })

  it('takes a value from the app without an event, and keeps to the range', async () => {
    const host = await mount<Split>(page())
    const seen = record(host)
    host.value = 90
    await settle()
    expect([handle(host).ariaValueNow, seen]).toEqual(['60', []])
    Object.assign(host, { value: undefined })
    await settle()
    expect(handle(host).ariaValueNow).toBe('50')
  })

  it('can be taken next to its thin line', async () => {
    const host = await mount<Split>(page())
    const [x, y] = center(handle(host))
    expect(host.shadowRoot!.elementFromPoint(x + 3, y)).toBe(handle(host))
  })

  const menu = (host: Element) => host.shadowRoot!.querySelector<HTMLElement>('[popover]')!
  const isOpen = (host: Element) => menu(host).matches(':popover-open')
  const button = (host: Element, text: string) =>
    [...menu(host).querySelectorAll('button')].find(({ textContent }) => textContent.trim() === text)!

  it('can be moved by presses only, without dragging', async () => {
    const host = await mount<Split>(page())
    const seen = record(host)
    await userEvent.click(handle(host))
    expect([isOpen(host), menu(host).ariaLabel]).toEqual([true, 'ファイル一覧の幅'])
    expect(await axeViolations(host)).toEqual([])
    for (const text of ['大きく', '大きく', '小さく', '最大', '最小']) await userEvent.click(button(host, text))
    expect(seen.filter(entry => entry.startsWith('change'))).toEqual([
      'change 30',
      'change 35',
      'change 30',
      'change 60',
      'change 10'
    ])
    expect([isOpen(host), menu(host).querySelector('[role=status]')!.textContent]).toEqual([true, '10%'])
  })

  it('keeps the focus on a button that has come to the end', async () => {
    const host = await mount<Split>(page())
    const seen = record(host)
    await userEvent.click(handle(host))
    await userEvent.click(button(host, '最小'))
    await userEvent.keyboard('{Enter}')
    expect(seen).toEqual(['input 10', 'change 10'])
    expect([button(host, '最小').ariaDisabled, button(host, '大きく').ariaDisabled]).toEqual(['true', null])
    expect(host.shadowRoot!.activeElement).toBe(button(host, '最小'))
  })

  it('closes the buttons with Escape, Tab, a press elsewhere and another one on the handle', async () => {
    const host = await mount<Split>(page())
    const ends: [string, () => Promise<void>][] = [
      ['Escape', () => userEvent.keyboard('{Escape}')],
      ['Tab', () => userEvent.keyboard('{Shift>}{Tab}{/Shift}')],
      ['elsewhere', () => userEvent.click(host.querySelector('[slot=end]')!, { position: { x: 5, y: 5 } })],
      ['handle', () => userEvent.click(handle(host), { position: { x: 0, y: 5 } })]
    ]
    for (const [name, end] of ends) {
      await userEvent.click(handle(host), { position: { x: 0, y: 200 } })
      expect(isOpen(host), name).toBe(true)
      await end()
      expect(isOpen(host), name).toBe(false)
    }
  })

  it('gives the focus back to the handle', async () => {
    const host = await mount<Split>(page())
    await userEvent.click(handle(host))
    await userEvent.keyboard('{Escape}')
    expect(host.shadowRoot!.activeElement).toBe(handle(host))
  })

  it('does not show the buttons after dragging, and keeps them in the window', async () => {
    const host = await mount<Split>(page('orientation="vertical"'))
    const [x, y] = center(handle(host))
    await commands.mouse('move', x, y)
    await commands.mouse('down')
    await commands.mouse('move', x, y + 40)
    await commands.mouse('up')
    await settle()
    expect(isOpen(host)).toBe(false)

    await userEvent.click(handle(host), { position: { x: 1, y: 0 } })
    const { left, top, right, bottom } = menu(host).getBoundingClientRect()
    expect(Math.min(left, top)).toBeGreaterThanOrEqual(0)
    expect([right <= innerWidth, bottom <= innerHeight]).toEqual([true, true])
  })

  it('shows the buttons again after it was taken out of the page with them open', async () => {
    const host = await mount<Split>(page())
    await userEvent.click(handle(host))
    host.remove()
    document.body.append(host)
    expect(isOpen(host)).toBe(false)
    await userEvent.click(handle(host))
    expect(isOpen(host)).toBe(true)
  })

  it('lets go of the handle when it is taken out of the page', async () => {
    const host = await mount<Split>(page())
    const [x, y] = center(handle(host))
    await commands.mouse('move', x, y)
    await commands.mouse('down')
    await commands.mouse('move', x + 20, y)
    host.remove()
    await commands.mouse('up')
    document.body.append(host)
    const { value } = host
    const [nextX, nextY] = center(handle(host))
    await commands.mouse('move', nextX, nextY)
    await commands.mouse('move', nextX + 3, nextY)
    expect(host.value).toBe(value)
  })
})

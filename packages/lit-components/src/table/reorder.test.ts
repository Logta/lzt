import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { commands, page, server, userEvent } from 'vitest/browser'
import { axeViolations, emulate, forcesColors, mount, pointerAway, settle } from '../test/utils'
import { Table, type TableHeader, type TableRow } from './table'

const names = (count: number) => Array.from({ length: count }, (_, index) => `行${index + 1}`)
const row = (name: string) =>
  `<lzt-table-row><lzt-table-header>${name}</lzt-table-header><lzt-table-cell>x</lzt-table-cell></lzt-table-row>`
const header =
  '<lzt-table-row slot="header"><lzt-table-header>名前</lzt-table-header><lzt-table-header>値</lzt-table-header></lzt-table-row>'
const table = (count: number, attributes = 'reorderable', head = header) =>
  `<lzt-table label="一覧" columns="2fr 8rem" ${attributes}>${head}${names(count).map(row).join('')}</lzt-table>`

const part = (host: Element, selector: string) => host.shadowRoot!.querySelector<HTMLElement>(selector)!
const rows = (host: Element) => [...host.querySelectorAll<TableRow>('lzt-table-row:not([slot])')]
const order = (host: Element) => rows(host).map(element => element.firstElementChild!.textContent)
const handle = (element: Element) => part(element, '#handle')
const box = (element: Element) => element.getBoundingClientRect()
const menu = (host: Element) => part(host, '#moves')
const button = (host: Element, text: string) =>
  [...menu(host).querySelectorAll('button')].find(({ textContent }) => textContent === text)!
const status = (host: Element) => part(host, '#status').textContent.trim()
const frames = async (count = 2) => {
  for (let i = 0; i < count; i++) await new Promise(resolve => requestAnimationFrame(resolve))
}
const activeHandle = () =>
  document.activeElement?.shadowRoot?.activeElement?.id === 'handle' ? document.activeElement : null

/** Mounts a table with an app that does as it is asked, by moving the same elements. */
async function show(
  count = 5,
  attributes?: string,
  { follows = true, head = header, wrap = (markup: string) => markup } = {}
) {
  await page.viewport(1000, 700)
  const root = await mount(wrap(table(count, attributes, head)))
  const host = root instanceof Table ? root : root.querySelector('lzt-table')!
  // The table looks at its size in the frame after the layout
  await frames(3)
  const onMove = vi.fn()
  host.addEventListener('rowmove', event => {
    const { from, to } = (event as CustomEvent).detail
    onMove(from, to)
    if (!follows) return
    const all = rows(host)
    const [moved] = all.splice(from, 1)
    host.insertBefore(moved, all[to] ?? null)
  })
  return { host, onMove, root }
}

const center = (element: Element) => ({
  x: box(element).left + box(element).width / 2,
  y: box(element).top + box(element).height / 2
})
/** Presses the handle and moves to a height, without releasing. */
async function drag(element: TableRow, y: number) {
  const from = center(handle(element))
  await commands.mouse('move', from.x, from.y)
  await commands.mouse('down')
  await commands.mouse('move', from.x, from.y + Math.sign(y - from.y) * 10)
  await commands.mouse('move', from.x, y)
  await frames()
}
const drop = async () => {
  await commands.mouse('up')
  await settle()
  await frames()
}

beforeEach(pointerAway)
afterEach(async () => {
  await commands.mouse('up')
  await emulate([])
})

describe('lzt-table without reorderable', () => {
  it('has nothing for it, also after it was turned off', async () => {
    const { host } = await show(3, '')
    // Without the comments, which Lit leaves where it renders
    const markup = () =>
      [host, ...host.children]
        .flatMap(({ shadowRoot }) => [
          ...[...shadowRoot!.querySelectorAll('*')].map(element => (element.cloneNode() as Element).outerHTML),
          shadowRoot!.textContent.replace(/\s+/g, '')
        ])
        .join('\n')
    const plain = markup()
    expect(plain).not.toMatch(/handle|status|line|移動/)
    const width = box(rows(host)[0].children[0]).width
    host.reorderable = true
    await frames()
    expect(markup()).toMatch(/handle/)
    expect(box(rows(host)[0].children[0]).width).toBe(width - 40)
    host.reorderable = false
    await frames()
    expect(markup()).toBe(plain)
    expect(box(rows(host)[0].children[0]).width).toBe(width)
  })
})

describe('the column of the handles', () => {
  it('comes first in every row, in line, and is not one of the columns of the app', async () => {
    const { host } = await show()
    const lefts = [...host.children].map(element => [...element.children].map(cell => Math.round(box(cell).left)))
    expect(new Set(lefts.map(String)).size).toBe(1)
    expect(lefts[0][0]).toBe(Math.round(box(host).left) + 40)
    expect(box(handle(rows(host)[0])).width).toBeGreaterThanOrEqual(24)
    expect(box(handle(rows(host)[0])).height).toBeGreaterThanOrEqual(24)
    const roles = [...host.children]
      .slice(0, 2)
      .map(element => element.shadowRoot!.querySelector('span')!.getAttribute('role'))
    expect(roles).toEqual(['columnheader', 'cell'])
    expect(await axeViolations(host)).toEqual([])
  })

  it('goes over both rows of the header', async () => {
    const { host } = await show(2, 'reorderable', {
      head: `
      <lzt-table-row slot="header"><lzt-table-header rowspan="2">名前</lzt-table-header><lzt-table-header>値</lzt-table-header></lzt-table-row>
      <lzt-table-row slot="header"><lzt-table-header>前</lzt-table-header></lzt-table-row>`
    })
    const [name, value, before] = host.querySelectorAll('lzt-table-header')
    expect([box(name).left, box(value).left]).toEqual([...rows(host)[0].children].map(cell => box(cell).left))
    expect(box(before).left).toBe(box(value).left)
    const [first, second] = [...host.children].map(element => element.shadowRoot!.querySelector('[role]'))
    expect([box(first!).height, first!.getAttribute('aria-rowspan'), second]).toEqual([box(name).height, '2', null])
    expect(await axeViolations(host)).toEqual([])
  })

  it('names each handle after the header of its row, or its first cell, and follows them', async () => {
    const { host } = await show(3)
    const [first, second, third] = rows(host)
    const label = (element: Element) => handle(element).ariaLabel
    expect(label(first)).toBe('行1 を移動')
    first.children[0].firstChild!.textContent = ' 群れの\n 創発 '
    second.innerHTML = '<lzt-table-cell>a</lzt-table-cell><lzt-table-header>b</lzt-table-header>'
    third.innerHTML = '<lzt-table-cell><img alt=""></lzt-table-cell>'
    host.insertAdjacentHTML('beforeend', '<lzt-table-row><lzt-table-cell>c</lzt-table-cell></lzt-table-row>')
    await frames()
    expect(rows(host).map(label)).toEqual(['群れの 創発 を移動', 'b を移動', '3行目 を移動', 'c を移動'])
  })

  it.each(['ascending', 'descending'] as const)('stays empty while a column sorts: %s', async sort => {
    const { host } = await show()
    const lefts = () => [...host.children].map(element => box(element.children[0]).left)
    const before = lefts()
    const column = host.querySelector<TableHeader>('lzt-table-header')!
    column.sort = sort
    await frames()
    expect(rows(host).map(handle)).toEqual(Array(5).fill(null))
    expect(lefts()).toEqual(before)
    expect(await axeViolations(host)).toEqual([])
    column.sort = 'none'
    await frames()
    expect(rows(host).every(handle)).toBe(true)
  })
})

describe('moving by the buttons', () => {
  it('opens them for a row, and leaves the move to the app', async () => {
    const { host, onMove } = await show(5, 'reorderable', { follows: false })
    const target = rows(host)[2]
    await userEvent.click(handle(target))
    await expect.element(page.getByRole('group', { name: '行3 を移動' })).toBeVisible()
    expect(handle(target).ariaExpanded).toBe('true')
    expect(await axeViolations(host)).toEqual([])
    for (const text of ['先頭へ', '上へ', '下へ', '末尾へ']) await userEvent.click(button(host, text))
    expect(onMove.mock.calls).toEqual([
      [2, 0],
      [2, 1],
      [2, 3],
      [2, 4]
    ])
    expect(order(host)).toEqual(names(5))
    await userEvent.click(handle(target))
    await settle()
    expect([menu(host), handle(target).ariaExpanded]).toEqual([null, 'false'])
  })

  it('goes on with the same row by the keyboard, and says where it is', async () => {
    const { host, onMove } = await show()
    const target = rows(host)[3]
    handle(target).focus()
    await userEvent.keyboard('{Enter}')
    await settle()
    expect(host.shadowRoot!.activeElement).toBe(button(host, '先頭へ'))
    await userEvent.keyboard('{Tab}{Enter}')
    await frames()
    expect(status(host)).toBe('3行目に移動しました')
    await userEvent.keyboard('{Enter}{Enter} ')
    await frames()
    // Has arrived at the top, where there is nothing left to do
    expect(onMove.mock.calls).toEqual([
      [3, 2],
      [2, 1],
      [1, 0]
    ])
    expect([rows(host)[0], status(host)]).toEqual([target, '1行目に移動しました'])
    expect(host.shadowRoot!.activeElement).toBe(button(host, '上へ'))
    expect([...menu(host).querySelectorAll('button')].map(({ ariaDisabled }) => ariaDisabled)).toEqual([
      'true',
      'true',
      null,
      null
    ])
    await userEvent.keyboard('{Escape}')
    await settle()
    expect([menu(host), activeHandle()]).toEqual([null, target])
  })

  it('starts at the first button that does something', async () => {
    const { host } = await show(3)
    handle(rows(host)[0]).focus()
    await userEvent.keyboard(' ')
    await settle()
    expect(host.shadowRoot!.activeElement).toBe(button(host, '下へ'))
    expect(host.shadowRoot!.querySelectorAll('[popover]').length).toBe(1)
  })

  it('closes for a press outside, for another row, and for Tab, which goes on from the handle', async () => {
    const { host } = await show(3, 'reorderable', { wrap: markup => `<div>${markup}<button>after</button></div>` })
    const [first, second, third] = rows(host)
    await userEvent.click(handle(first))
    await userEvent.click(third.children[1])
    await settle()
    expect(menu(host)).toBeNull()
    await userEvent.click(handle(first))
    // By the keyboard, because the buttons cover the next row
    handle(third).click()
    await settle()
    expect([menu(host).ariaLabel, handle(first).ariaExpanded]).toEqual(['行3 を移動', 'false'])
    await userEvent.keyboard('{Escape}')
    handle(second).focus()
    await userEvent.keyboard('{Enter}')
    await settle()
    await userEvent.keyboard('{Tab}{Tab}{Tab}{Tab}')
    await settle()
    expect(menu(host)).toBeNull()
    expect(activeHandle()).toBe(third)
    handle(second).focus()
    await userEvent.keyboard('{Enter}')
    await settle()
    await userEvent.keyboard('{Shift>}{Tab}{/Shift}')
    await settle()
    expect([menu(host), activeHandle()]).toEqual([null, first])
  })

  it('keeps the row and its buttons in sight, however far it goes', async () => {
    const { host } = await show(200, 'reorderable style="height: 300px"')
    const target = rows(host)[1]
    const inSight = () => {
      const [frame, place, buttons] = [box(part(host, '#scroll')), box(target), box(menu(host))]
      expect(place.top).toBeGreaterThanOrEqual(box(part(host, '#head')).bottom - 1)
      expect(place.bottom).toBeLessThanOrEqual(frame.bottom + 1)
      expect(Math.min(Math.abs(buttons.top - place.bottom), Math.abs(place.top - buttons.bottom))).toBeLessThan(6)
    }
    await userEvent.click(handle(target))
    inSight()
    await userEvent.click(button(host, '末尾へ'))
    await frames(4)
    expect(rows(host)[199]).toBe(target)
    inSight()
    await userEvent.click(button(host, '先頭へ'))
    await frames(4)
    expect(rows(host)[0]).toBe(target)
    inSight()
  })

  it('fits in a narrow window', async () => {
    const { host } = await show(3)
    await page.viewport(320, 600)
    await userEvent.click(handle(rows(host)[2]))
    expect(box(menu(host)).left).toBeGreaterThanOrEqual(0)
    expect(box(menu(host)).right).toBeLessThanOrEqual(320)
    expect(document.documentElement.scrollWidth).toBe(320)
  })

  it('closes only the buttons by Escape in a dialog', async () => {
    const { host, root } = await show(3, 'reorderable', { wrap: markup => `<dialog>${markup}</dialog>` })
    ;(root as HTMLDialogElement).showModal()
    await frames()
    await userEvent.click(handle(rows(host)[0]))
    await userEvent.keyboard('{Escape}')
    await settle()
    expect([menu(host), (root as HTMLDialogElement).open]).toEqual([null, true])
  })

  it('goes to the next row when its own is removed, and closes with the last one or the table', async () => {
    const { host } = await show(3)
    const [first, second, third] = rows(host)
    await userEvent.click(handle(second))
    second.remove()
    await settle()
    expect([menu(host), activeHandle()]).toEqual([null, third])
    await userEvent.click(handle(first))
    first.remove()
    third.remove()
    await settle()
    expect(menu(host)).toBeNull()
    host.insertAdjacentHTML('beforeend', row('x'))
    await frames()
    await userEvent.click(handle(rows(host)[0]))
    host.remove()
    await settle()
    expect(menu(host)).toBeNull()
  })

  it('finds the row again in an app that writes all of them anew', async () => {
    const { host } = await show(4, 'reorderable', { follows: false })
    host.addEventListener('rowmove', event => {
      const { from, to } = (event as CustomEvent).detail
      const all = order(host)
      all.splice(to, 0, ...all.splice(from, 1))
      rows(host).forEach(element => element.remove())
      host.insertAdjacentHTML('beforeend', all.map(name => row(name)).join(''))
    })
    await userEvent.click(handle(rows(host)[0]))
    await userEvent.click(button(host, '下へ'))
    await frames()
    await userEvent.click(button(host, '下へ'))
    await frames()
    expect(order(host)).toEqual(['行2', '行3', '行1', '行4'])
    expect([menu(host).ariaLabel, handle(rows(host)[2]).ariaExpanded]).toEqual(['行1 を移動', 'true'])
  })
})

describe('moving by dragging', () => {
  const line = (host: Element) => part(host, '#line')

  it('shows where the row goes, and asks for it once at the end', async () => {
    const { host, onMove } = await show()
    const [first, second, third, , last] = rows(host)
    await drag(first, box(third).bottom - 5)
    expect(line(host).hidden).toBe(false)
    await expect.poll(() => Math.abs(box(line(host)).bottom - box(third).bottom)).toBeLessThanOrEqual(1)
    expect(getComputedStyle(part(first, 'div')).outlineStyle).toBe('dashed')
    await commands.mouse('move', center(handle(first)).x, box(second).top + 3)
    await frames()
    // It is there already
    expect(line(host).hidden).toBe(true)
    await commands.mouse('move', center(handle(first)).x, box(last).bottom + 50)
    await frames()
    expect(onMove).not.toHaveBeenCalled()
    await drop()
    expect(onMove.mock.calls).toEqual([[0, 4]])
    expect(order(host)).toEqual(['行2', '行3', '行4', '行5', '行1'])
    expect([status(host), activeHandle(), line(host).hidden, menu(host)]).toEqual([
      '5行目に移動しました',
      first,
      true,
      null
    ])
    expect(getComputedStyle(part(first, 'div')).outlineStyle).toBe('none')
    // Upwards
    await drag(first, box(third).top + 5)
    await drop()
    expect(onMove.mock.lastCall).toEqual([4, 1])
    expect(order(host)).toEqual(['行2', '行1', '行3', '行4', '行5'])
  })

  it('does nothing where the row was, and does not take the release for a click', async () => {
    const { host, onMove } = await show()
    const onClick = vi.fn()
    host.addEventListener('click', onClick)
    const target = rows(host)[1]
    await drag(target, box(rows(host)[4]).bottom)
    await commands.mouse('move', center(handle(target)).x, center(target).y)
    await drop()
    expect([onMove.mock.calls, onClick.mock.calls, menu(host)]).toEqual([[], [], null])
    await userEvent.click(handle(target))
    await settle()
    expect(menu(host)).not.toBeNull()
  })

  it('is cancelled by Escape, also in a dialog that stays open', async () => {
    const { host, onMove, root } = await show(5, 'reorderable', { wrap: markup => `<dialog>${markup}</dialog>` })
    ;(root as HTMLDialogElement).showModal()
    await frames()
    await drag(rows(host)[0], box(rows(host)[3]).bottom)
    await userEvent.keyboard('{Escape}')
    expect(line(host).hidden).toBe(true)
    await drop()
    expect([onMove.mock.calls, (root as HTMLDialogElement).open, status(host)]).toEqual([[], true, ''])
  })

  it.each([
    ['a row is added', (host: Table) => host.insertAdjacentHTML('beforeend', row('new'))],
    ['a row is removed', (host: Table) => rows(host)[4].remove()],
    ['the row itself is removed', (host: Table) => rows(host)[0].remove()],
    [
      'a column starts to sort',
      (host: Table) => {
        host.querySelector<TableHeader>('lzt-table-header')!.sort = 'ascending'
      }
    ],
    [
      'it is turned off',
      (host: Table) => {
        host.reorderable = false
      }
    ],
    ['the table is removed', (host: Table) => host.remove()]
  ])('is cancelled when %s', async (_, change) => {
    const { host, onMove } = await show()
    await drag(rows(host)[0], box(rows(host)[3]).bottom)
    expect(line(host).hidden).toBe(false)
    change(host)
    await frames()
    expect(part(host, '#line')?.hidden ?? true).toBe(true)
    await drop()
    expect(onMove).not.toHaveBeenCalled()
  })

  it('scrolls the table near its edges, up to rows far out of sight', async () => {
    const { host, onMove } = await show(150, 'reorderable style="height: 300px"')
    const scroll = part(host, '#scroll')
    const first = rows(host)[0]
    await drag(first, box(scroll).bottom + 200)
    await vi.waitFor(
      () => expect(scroll.scrollTop).toBeGreaterThanOrEqual(scroll.scrollHeight - scroll.clientHeight - 1),
      { timeout: 10_000 }
    )
    await drop()
    expect(onMove.mock.calls).toEqual([[0, 149]])
    await frames(4)
    expect(activeHandle()).toBe(first)
    const at = center(handle(first))
    await commands.mouse('move', at.x, at.y)
    await commands.mouse('down')
    await commands.mouse('move', at.x, at.y - 20)
    await commands.mouse('move', at.x, Math.max(0, box(scroll).top - 100))
    await vi.waitFor(() => expect(scroll.scrollTop).toBe(0), { timeout: 10_000 })
    await drop()
    expect(onMove.mock.lastCall).toEqual([149, 0])
  }, 30_000)

  it('scrolls the page if the table has no height of its own, but not behind a dialog', async () => {
    const { host, onMove } = await show(60)
    await drag(rows(host)[0], 690)
    await vi.waitFor(() => expect(scrollY).toBeGreaterThan(300), { timeout: 5000 })
    document.documentElement.style.overflow = 'hidden'
    await userEvent.keyboard('{Escape}')
    // Before the next press: WebKit has no pointerdown while the button is still down
    await drop()
    const { scrollY: before } = window
    const target = rows(host).find(element => box(element).top > 300)!
    await drag(target, 690)
    await frames(10)
    expect(scrollY).toBe(before)
    await drop()
    document.documentElement.style.overflow = ''
    scrollTo(0, 0)
    expect(onMove).toHaveBeenCalledOnce()
  }, 15_000)

  it('leaves the text and other buttons of the mouse alone', async () => {
    const { host, onMove } = await show()
    const [first, , third] = rows(host)
    await drag(first, box(third).bottom)
    expect(getSelection()!.isCollapsed).toBe(true)
    await userEvent.keyboard('{Escape}')
    await drop()
    await userEvent.click(handle(first), { button: 'right' })
    await commands.mouse('move', center(third).x, center(third).y)
    await frames()
    expect(line(host).hidden).toBe(true)
    expect(onMove).not.toHaveBeenCalled()
  })

  it.skipIf(server.browser !== 'chromium')('works by touch, where the finger does not scroll the page', async () => {
    const { host, onMove } = await show(60)
    const [first, , third] = rows(host)
    const { x, y } = center(handle(first))
    await commands.touch('touchStart', x, y)
    for (const at of [y + 10, y + 30, box(third).bottom - 3]) await commands.touch('touchMove', x, at)
    await frames()
    expect(line(host).hidden).toBe(false)
    await commands.touch('touchEnd')
    await frames()
    expect([onMove.mock.calls, scrollY]).toEqual([[[0, 2]], 0])
    expect(activeHandle()).toBe(first)
  })
})

describe('the look of moving', () => {
  it.each(['light', 'dark'])('can be read with the buttons open: %s', async theme => {
    const { host, root } = await show(4, 'reorderable', {
      wrap: markup => `<main data-lzt-theme="${theme}" style="background: var(--lzt-color-bg)">${markup}</main>`
    })
    await userEvent.click(handle(rows(host)[0]))
    await userEvent.hover(button(host, '下へ'))
    expect(await axeViolations(root)).toEqual([])
  })

  it('moves the line at once with reduced motion', async () => {
    const { host } = await show()
    expect(getComputedStyle(part(host, '#line')).transitionDuration).toBe('0.15s')
    await emulate([{ name: 'prefers-reduced-motion', value: 'reduce' }])
    expect(getComputedStyle(part(host, '#line')).transitionProperty).toBe('none')
  })

  it.skipIf(!forcesColors)('shows the line, the dragged row and the focus with forced colors', async () => {
    await emulate([{ name: 'forced-colors', value: 'active' }])
    const { host, root } = await show(4, 'reorderable', {
      wrap: markup => `<div>${markup}<i style="color: Highlight"></i></div>`
    })
    const [first, , third] = rows(host)
    await drag(first, box(third).bottom)
    const line = getComputedStyle(part(host, '#line'))
    expect([line.borderTopWidth, line.borderTopColor]).toEqual(['2px', getComputedStyle(root.lastElementChild!).color])
    expect(getComputedStyle(part(first, 'div')).outlineStyle).toBe('dashed')
    await userEvent.keyboard('{Escape}')
    await drop()
    await userEvent.keyboard('{Tab}{Shift>}{Tab}{/Shift}')
    expect(activeHandle()).toBe(first)
    expect(getComputedStyle(handle(first)).outlineStyle).toBe('solid')
  })
})

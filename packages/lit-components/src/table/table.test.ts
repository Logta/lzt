import { afterEach, describe, expect, it, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { axeViolations, emulate, mount, pointerAway, settle } from '../test/utils'
import '../badge/badge'
import '../button/button'
import './table'
import type { Table, TableHeader, TableRow } from './table'

const head = `
  <lzt-table-row slot="header">
    <lzt-table-header>題名</lzt-table-header><lzt-table-header align="end">年</lzt-table-header><lzt-table-header>状態</lzt-table-header>
  </lzt-table-row>`
const row = (name: string, attributes = '') => `
  <lzt-table-row ${attributes}>
    <lzt-table-header><button type="button">${name}</button></lzt-table-header>
    <lzt-table-cell align="end">2024</lzt-table-cell>
    <lzt-table-cell><lzt-badge>読了</lzt-badge> <input aria-label="x"></lzt-table-cell>
  </lzt-table-row>`
const table = (body: string, attributes = 'columns="2fr 6rem 8rem"', header = head) =>
  `<lzt-table label="論文の一覧" ${attributes}>${header}${body}</lzt-table>`

const part = (host: Element, selector: string) => host.shadowRoot!.querySelector<HTMLElement>(selector)!
const scroller = (host: Element) => part(host, '#scroll')
const rows = (host: Element) => [...host.querySelectorAll<TableRow>('lzt-table-row:not([slot])')]
const box = (element: Element) => element.getBoundingClientRect()
const edges = (cells: Iterable<Element>) => [...cells].map(cell => [box(cell).left, box(cell).right].map(Math.round))
/** The observers of the size run after the layout, and the table looks at it in the frame after that. */
const layout = () =>
  new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve))))
const show = async (markup: string) => {
  const host = await mount<Table>(markup)
  await layout()
  return host
}

afterEach(async () => {
  await page.viewport(1000, 700)
})

describe('lzt-table', () => {
  it('is a table with its rows, headers and cells, by attributes', async () => {
    const host = await show(table(row('A') + row('B')))
    expect([...host.children].map(element => element.getAttribute('role'))).toEqual(['row', 'row', 'row'])
    const roles = (index: number) => [...host.children[index].children].map(cell => cell.getAttribute('role'))
    expect(roles(0)).toEqual(['columnheader', 'columnheader', 'columnheader'])
    expect(roles(1)).toEqual(['rowheader', 'cell', 'cell'])
    await expect.element(page.getByRole('table', { name: '論文の一覧' })).toBeVisible()
    const [first] = rows(host)
    first.slot = 'header'
    expect(roles(1)).toEqual(['columnheader', 'cell', 'cell'])
    first.slot = ''
    expect(roles(1)).toEqual(['rowheader', 'cell', 'cell'])
    host.label = '本の一覧'
    await expect.element(page.getByRole('table', { name: '本の一覧' })).toBeVisible()
  })

  it.each([
    ['no styles', ''],
    ['the reset of Tailwind', '@layer base { * { box-sizing: border-box; margin: 0; padding: 0; border: 0 solid } }']
  ])('keeps the space and the lines of its cells in an app with %s', async (_, styles) => {
    const root = await show(`<div><style>${styles}</style>${table(row('A'))}</div>`)
    const looks = (selector: string) =>
      [...root.querySelectorAll(selector)].map(cell => {
        const { padding, borderBottomWidth } = getComputedStyle(cell)
        return `${padding} / ${borderBottomWidth}`
      })
    expect(looks('[slot=header] > *')).toEqual(Array(3).fill('8px 12px / 1px'))
    expect(looks('lzt-table-row:not([slot]) > *')).toEqual(Array(3).fill('8px 12px / 0px'))
  })

  it('reports no error to the page while its rows come into view', async () => {
    const errors: string[] = []
    const onError = (event: ErrorEvent) => errors.push(event.message)
    addEventListener('error', onError)
    try {
      const host = await show(
        table(
          Array.from({ length: 300 }, (_, index) => row(`行${index}`)).join(''),
          'columns="2fr 6rem 8rem" style="height: 400px"'
        )
      )
      for (let step = 0; step < 20; step++) {
        scroller(host).scrollTop += 400
        await layout()
      }
      expect(scroller(host).scrollTop).toBeGreaterThan(7000)
      expect(errors).toEqual([])
    } finally {
      removeEventListener('error', onError)
    }
  })

  describe('columns', () => {
    it('line up in all rows, whatever they contain', async () => {
      const host = await show(
        `<div style="width: 800px">${table(row('短い') + row('とても長い題名'.repeat(20)))}</div>`
      ).then(root => root.firstElementChild!)
      const [header, short, long] = [...host.children].map(element => edges(element.children))
      expect(short).toEqual(header)
      expect(long).toEqual(header)
      expect(header.map(([left, right]) => right - left)).toEqual([800 - 14 * 16, 96, 128])
      expect(box(rows(host)[1]).height).toBeGreaterThan(box(rows(host)[0]).height)
      expect(scroller(host).scrollWidth).toBe(800)
    })

    it('are equal without widths, counted from the first row, also if its cells come later', async () => {
      const root = await show(
        `<div style="width: 900px">${table(row('A'), '')}${table(row('A'), '', '')}<lzt-table></lzt-table></div>`
      )
      const [withHeader, without, later] = root.children
      for (const host of [withHeader, without])
        expect(edges(rows(host)[0].children)).toEqual(
          [
            [0, 300],
            [300, 600],
            [600, 900]
          ].map(edge => edge.map(x => x + box(host).left))
        )
      later.innerHTML = '<lzt-table-row></lzt-table-row>'
      await settle()
      later.firstElementChild!.innerHTML = '<lzt-table-cell>a</lzt-table-cell><lzt-table-cell>b</lzt-table-cell>'
      await layout()
      expect(edges(later.firstElementChild!.children).map(([left, right]) => right - left)).toEqual([450, 450])
    })

    it('that are more than the widths, or have an unknown one, share what is left', async () => {
      const root = await show(
        `<div style="width: 900px">${table(row('A'), 'columns="300px"')}${table(row('A'), 'columns="auto 300px 1fr"')}</div>`
      )
      const widths = [...root.children].map(host => edges(rows(host)[0].children).map(([left, right]) => right - left))
      expect(widths).toEqual([
        [300, 300, 300],
        [300, 300, 300]
      ])
    })

    it('can have headers in two rows, over several columns and rows', async () => {
      const host = await show(
        table(
          `<lzt-table-row><lzt-table-cell>a</lzt-table-cell><lzt-table-cell>b</lzt-table-cell><lzt-table-cell>c</lzt-table-cell></lzt-table-row>`,
          '',
          `<lzt-table-row slot="header"><lzt-table-header rowspan="2">名前</lzt-table-header><lzt-table-header colspan="2">結果</lzt-table-header></lzt-table-row>
         <lzt-table-row slot="header"><lzt-table-header>前</lzt-table-header><lzt-table-header>後</lzt-table-header></lzt-table-row>`
        )
      )
      const [name, result, before, after] = host.querySelectorAll('lzt-table-header')
      const [a, b, c] = edges(host.querySelectorAll('lzt-table-cell'))
      expect(edges([name, result, before, after])).toEqual([a, [b[0], c[1]], b, c])
      expect([box(name).top, box(name).bottom]).toEqual([box(result).top, box(after).bottom])
      expect(box(before).top).toBe(box(result).bottom)
      expect([name.ariaRowSpan, name.ariaColSpan, result.ariaRowSpan, result.ariaColSpan]).toEqual([
        '2',
        null,
        null,
        '2'
      ])
      expect(await axeViolations(host)).toEqual([])
      result.colSpan = 1
      expect([result.getAttribute('colspan'), result.ariaColSpan]).toEqual(['1', null])
    })

    describe('that the app hides', () => {
      const cells = (name: string, year: string, state: string, tag = 'lzt-table-cell') =>
        `<lzt-table-header>${name}</lzt-table-header><${tag} class="wide" align="end">${year}</${tag}><${tag} class="state">${state}</${tag}>`
      const markup = (
        attributes = '',
        header = `<lzt-table-row slot="header">${cells('題名', '年', '状態', 'lzt-table-header')}</lzt-table-row>`
      ) => `
        <div style="width: 800px"><style>.narrow .wide { display: none }</style>
          <lzt-table label="論文の一覧" columns="2fr 6rem 8rem" ${attributes}>${header}
            <lzt-table-row>${cells('A', '2024', '読了')}</lzt-table-row><lzt-table-row>${cells('B', '2025', '未読')}</lzt-table-row>
          </lzt-table>
        </div>`
      /** The widths of the cells that are shown, row by row. */
      const widths = (host: Element) =>
        [...host.children].map(element =>
          [...element.children]
            .filter(cell => box(cell).width > 0)
            .map(cell => Math.round(box(cell).width))
            .join(' ')
        )
      const all = (rowWidths: string) => [rowWidths, rowWidths, rowWidths]

      it('are left out, by the CSS of the app or by the attribute, and come back', async () => {
        const root = await show(markup())
        const host = root.querySelector('lzt-table')!
        expect(widths(host)).toEqual(all('576 96 128'))
        root.classList.add('narrow')
        await vi.waitFor(() => expect(widths(host)).toEqual(all('672 128')))
        expect(edges(rows(host)[0].children).filter(([left, right]) => right > left)).toEqual(
          edges(host.children[0].children).filter(([left, right]) => right > left)
        )
        expect(await axeViolations(host)).toEqual([])
        expect(
          page
            .getByRole('columnheader')
            .elements()
            .map(header => header.textContent)
        ).toEqual(['題名', '状態'])
        expect(
          page
            .getByRole('cell')
            .elements()
            .map(cell => cell.textContent)
        ).toEqual(['読了', '未読'])
        for (const cell of host.querySelectorAll('.state')) cell.setAttribute('hidden', '')
        await vi.waitFor(() => expect(widths(host)).toEqual(all('800')))
        root.classList.remove('narrow')
        await vi.waitFor(() => expect(widths(host)).toEqual(all('704 96')))
        for (const cell of host.querySelectorAll('.state')) cell.removeAttribute('hidden')
        await vi.waitFor(() => expect(widths(host)).toEqual(all('576 96 128')))
      })

      it('are told by the first row, also without a header and when it is replaced', async () => {
        const root = await show(markup('', ''))
        const host = root.querySelector('lzt-table')!
        root.classList.add('narrow')
        await vi.waitFor(() => expect(widths(host)).toEqual(['672 128', '672 128']))
        rows(host)[0].remove()
        await vi.waitFor(() => expect(widths(host)).toEqual(['672 128']))
        root.classList.remove('narrow')
        await vi.waitFor(() => expect(widths(host)).toEqual(['576 96 128']))
        host.insertAdjacentHTML(
          'afterbegin',
          `<lzt-table-row>${cells('C', '2023', '読了').replace('class="state"', 'class="state" hidden')}</lzt-table-row>`
        )
        await vi.waitFor(() =>
          expect(
            edges(rows(host)[0].children)
              .filter(([left, right]) => right > left)
              .map(([left, right]) => right - left)
          ).toEqual([704, 96])
        )
      })

      it('keep the column to move the rows by, and a header over two columns takes both with it', async () => {
        const root = await show(
          markup(
            'reorderable',
            `
          <lzt-table-row slot="header"><lzt-table-header rowspan="2">題名</lzt-table-header><lzt-table-header class="wide state" colspan="2">詳細</lzt-table-header></lzt-table-row>
          <lzt-table-row slot="header"><lzt-table-header class="wide">年</lzt-table-header><lzt-table-header class="state wide">状態</lzt-table-header></lzt-table-row>`
          )
        )
        const host = root.querySelector('lzt-table')!
        for (const cell of host.querySelectorAll('.state')) cell.classList.add('wide')
        expect(widths(host).slice(2)).toEqual(['536 96 128', '536 96 128'])
        root.classList.add('narrow')
        await vi.waitFor(() => expect(widths(host)).toEqual(['760', '', '760', '760']))
        expect(box(rows(host)[0].children[0]).left).toBe(box(host).left + 40)
      })
    })

    it('are aligned, with digits of the same width at the end', async () => {
      const host = await show(
        table(`<lzt-table-row><lzt-table-cell>a</lzt-table-cell><lzt-table-cell align="center">b</lzt-table-cell><lzt-table-cell align="end">c</lzt-table-cell></lzt-table-row>
        <lzt-table-row><lzt-table-cell align="nope">a</lzt-table-cell></lzt-table-row>`)
      )
      const styles = [...host.querySelectorAll('lzt-table-cell')].map(cell => getComputedStyle(cell))
      expect(styles.map(({ textAlign }) => textAlign)).toEqual(['start', 'center', 'end', 'start'])
      expect(styles.map(({ fontVariantNumeric }) => fontVariantNumeric)).toEqual([
        'normal',
        'normal',
        'tabular-nums',
        'normal'
      ])
    })
  })

  describe('scrolling', () => {
    it('is as high as its rows, and not in the tab order, unless the app limits it', async () => {
      const host = await show(table(row('A').repeat(30)))
      expect(scroller(host).scrollHeight).toBe(scroller(host).clientHeight)
      expect(scroller(host).tabIndex).toBe(-1)
    })

    it.each(['height: 300px', 'max-height: 300px', 'height: 300px; box-sizing: content-box'])(
      'keeps the header in sight and can be focused: %s',
      async style => {
        const host = await show(table(row('A').repeat(30), `columns="2fr 6rem 8rem" style="${style}"`))
        expect(box(scroller(host)).height).toBe(300)
        expect(scroller(host).tabIndex).toBe(0)
        const header = host.querySelector('lzt-table-header')!
        const { top } = box(header)
        scroller(host).scrollTop = 500
        await layout()
        expect(box(header).top).toBe(top)
        expect(document.elementFromPoint(box(header).left + 5, top + 5)).toBe(header)
        await expect.element(page.getByRole('group', { name: '論文の一覧' })).toBeVisible()
        expect(await axeViolations(host)).toEqual([])
      }
    )

    it('leaves the tab order when the rows fit again', async () => {
      const host = await show(table(row('A').repeat(30), 'style="max-height: 300px"'))
      rows(host)
        .slice(2)
        .forEach(element => element.remove())
      await expect.poll(() => scroller(host).tabIndex).toBe(-1)
    })

    it('does not hide what has the focus under the header', async () => {
      const host = await show(table(row('A').repeat(30), 'columns="2fr 6rem 8rem" style="height: 300px"'))
      const buttons = rows(host).map(element => element.querySelector('button')!)
      scroller(host).scrollTop = 1000
      await layout()
      for (const button of buttons.slice(0, 20).toReversed()) {
        button.focus()
        expect(box(button).top).toBeGreaterThanOrEqual(box(part(host, '#head')).bottom)
      }
    })

    it('does not move what is clicked, also if the header covers a part of it', async () => {
      const host = await show(table(row('A').repeat(30), 'columns="2fr 6rem 8rem" style="height: 300px"'))
      const button = rows(host)[3].querySelector('button')!
      const onClick = vi.fn()
      button.addEventListener('click', onClick)
      scroller(host).scrollTop += box(button).top - box(part(host, '#head')).bottom + 5
      await layout()
      const { scrollTop } = scroller(host)
      expect(box(button).top).toBeLessThan(box(part(host, '#head')).bottom)
      await userEvent.click(button, { position: { x: 5, y: box(button).height - 4 } })
      expect(onClick).toHaveBeenCalledOnce()
      expect(scroller(host).scrollTop).toBe(scrollTop)
    })

    it('scrolls sideways in itself in a narrow window', async () => {
      await page.viewport(320, 600)
      const host = await show(table(row('A'), 'columns="2fr 1fr 10rem"'))
      expect(document.documentElement.scrollWidth).toBe(320)
      expect(scroller(host).scrollWidth).toBe((6 + 6 + 10) * 16)
      expect(edges(rows(host)[0].children).map(([left, right]) => right - left)).toEqual([96, 96, 160])
      expect(scroller(host).tabIndex).toBe(0)
    })

    it('lets the browser skip the rows out of sight, which the search still finds', async () => {
      const host = await show(
        table(
          Array.from({ length: 200 }, (_, i) => row(`行${i}`)).join(''),
          'columns="2fr 6rem 8rem" style="height: 300px"'
        )
      )
      expect(getComputedStyle(rows(host)[0]).contentVisibility).toBe('auto')
      const last = rows(host)[199].querySelector('button')!
      expect(last.checkVisibility({ contentVisibilityAuto: true })).toBe(false)
      expect((window as unknown as { find(text: string): boolean }).find('行199')).toBe(true)
      // Firefox leaves the text of buttons out of toString()
      expect(last.contains(getSelection()!.anchorNode)).toBe(true)
      getSelection()!.removeAllRanges()
    })
  })

  describe('sort', () => {
    const sortable = (sort: string, more = '') =>
      show(
        table(
          row('A'),
          '',
          `
      <lzt-table-row slot="header"><lzt-table-header sort="${sort}" ${more}>題名</lzt-table-header><lzt-table-header>年</lzt-table-header></lzt-table-row>`
        )
      ).then(host => ({
        host,
        header: host.querySelector<TableHeader>('lzt-table-header')!,
        plain: host.querySelectorAll('lzt-table-header')[1]
      }))
    const button = (header: Element) => header.shadowRoot!.querySelector('button')!

    it.each([
      ['none', 'ascending'],
      ['ascending', 'descending'],
      ['descending', 'ascending']
    ])('asks the app for the next direction, and changes nothing by itself: %s', async (sort, next) => {
      const { host, header, plain } = await sortable(sort)
      expect([header.ariaSort, plain.ariaSort, plain.shadowRoot]).toEqual([sort, null, null])
      const onSort = vi.fn()
      host.addEventListener('sortchange', event => onSort(event.target, (event as CustomEvent).detail))
      await userEvent.click(page.getByRole('button', { name: '題名' }))
      expect(onSort).toHaveBeenCalledExactlyOnceWith(header, { sort: next })
      expect([header.sort, header.ariaSort]).toEqual([sort, sort])
      header.focus()
      await userEvent.keyboard('{Enter}')
      expect(onSort).toHaveBeenCalledTimes(2)
      expect(await axeViolations(host)).toEqual([])
    })

    it('shows the direction by a different arrow, and can be turned on and off', async () => {
      const { header } = await sortable('none')
      const arrow = () => header.shadowRoot!.querySelector('path')?.getAttribute('d')
      const arrows = [arrow()]
      for (const sort of ['ascending', 'descending'] as const) {
        header.sort = sort
        arrows.push(arrow())
      }
      expect(new Set(arrows).size).toBe(3)
      header.sort = undefined
      expect([arrow(), header.ariaSort, header.hasAttribute('sort')]).toEqual([undefined, null, false])
      expect(box(header).height).toBeGreaterThan(20)
      Object.assign(header, { sort: 'nope' })
      expect([arrow(), header.ariaSort]).toEqual([undefined, null])
    })

    it('can be pressed on the whole cell, and keeps the text in line with the column', async () => {
      const { host, header, plain } = await sortable('none')
      expect([box(button(header)).left, box(button(header)).right]).toEqual([box(header).left, box(header).right])
      expect(box(button(header)).height).toBeGreaterThanOrEqual(24)
      const left = (element: Element) => {
        const range = document.createRange()
        range.selectNodeContents(element)
        return range.getBoundingClientRect().left - box(element).left
      }
      expect(left(header)).toBeCloseTo(left(plain), 0)
      expect(left(header)).toBeCloseTo(left(rows(host)[0].children[0]), 0)
    })
  })

  describe('current row', () => {
    it('is marked by a line and for assistive technology', async () => {
      const host = await show(table(row('A') + row('B', 'current')))
      const [other, current] = rows(host)
      const line = (element: Element) => getComputedStyle(part(element, 'div'), '::before').borderInlineStartWidth
      expect([line(other), line(current), other.ariaCurrent, current.ariaCurrent]).toEqual(['0px', '4px', null, 'true'])
      expect(edges(current.children)).toEqual(edges(other.children))
      current.current = false
      await settle()
      expect([line(current), current.ariaCurrent]).toEqual(['0px', null])
    })
  })

  describe('interactive row', () => {
    const interactive = async (attributes = 'interactive') => {
      const host = await show(table(row('A', attributes) + row('B')))
      const element = rows(host)[0]
      const onPress = vi.fn()
      host
        .querySelectorAll('button')
        .forEach(button => button.addEventListener('click', () => onPress(button.textContent)))
      return { host, element, onPress, cell: element.children[1] }
    }

    it('passes a press beside its controls to the first of them', async () => {
      const { host, element, cell, onPress } = await interactive()
      await userEvent.click(cell)
      await userEvent.click(element.querySelector('lzt-badge')!)
      expect(onPress.mock.calls).toEqual([['A'], ['A']])
      await userEvent.click(rows(host)[1].children[1])
      expect(onPress).toHaveBeenCalledTimes(2)
    })

    it('presses the control itself once', async () => {
      const { element, onPress } = await interactive()
      await userEvent.click(element.querySelector('button')!)
      expect(onPress).toHaveBeenCalledOnce()
    })

    it('leaves other controls, also in components, to themselves', async () => {
      const { element, cell, onPress } = await interactive()
      await userEvent.click(element.querySelector('input')!)
      cell.innerHTML = '<lzt-button>other</lzt-button>'
      await settle()
      await userEvent.click(cell.firstElementChild!)
      expect(onPress).not.toHaveBeenCalled()
    })

    it.each(['a href="#x"', 'lzt-button'])('can start with a %s', async tag => {
      const { element, cell } = await interactive()
      element.firstElementChild!.innerHTML = `<${tag}>x</${tag.split(' ')[0]}>`
      await settle()
      const onClick = vi.fn((event: Event) => event.preventDefault())
      element.firstElementChild!.firstElementChild!.addEventListener('click', onClick)
      await userEvent.click(cell)
      await settle()
      expect(onClick).toHaveBeenCalledOnce()
    })

    it('does nothing after selecting text, with a modifier key, when the app says so, or without a control', async () => {
      const { element, cell, onPress } = await interactive()
      getSelection()!.selectAllChildren(cell)
      ;(cell as HTMLElement).click()
      getSelection()!.removeAllRanges()
      await userEvent.click(cell, { modifiers: ['Shift'] })
      cell.addEventListener('click', event => event.preventDefault(), { once: true })
      ;(cell as HTMLElement).click()
      expect(onPress).not.toHaveBeenCalled()
      element.querySelector('button')!.remove()
      expect(() => (cell as HTMLElement).click()).not.toThrow()
    })
  })

  it('follows rows and cells that are added, removed and moved', async () => {
    const host = await show(table(row('A') + row('B') + row('C'), ''))
    const names = () =>
      rows(host)
        .toSorted((a, b) => box(a).top - box(b).top)
        .map(element => element.querySelector('button')!.textContent)
    host.append(rows(host)[0])
    rows(host)[0].remove()
    host.insertAdjacentHTML('beforeend', row('D'))
    await layout()
    expect(names()).toEqual(['C', 'A', 'D'])
    for (const element of host.children) element.lastElementChild!.remove()
    await layout()
    const [header, body] = [host.children[0], host.children[1]].map(element => edges(element.children))
    expect(body).toEqual(header)
    expect(header[1][1]).toBe(Math.round(box(host).right))
  })

  it('has no empty part, nor accessibility violations without rows', async () => {
    const host = await show('<lzt-table label="x"></lzt-table>')
    expect(['#head', '#body'].map(id => part(host, id).checkVisibility())).toEqual([false, false])
    host.innerHTML = head
    await layout()
    expect(['#head', '#body'].map(id => part(host, id).checkVisibility())).toEqual([true, false])
    expect(await axeViolations(host)).toEqual([])
  })

  describe('look', () => {
    afterEach(() => emulate([]))

    it.each(['light', 'dark'])('can be read in every state: %s', async theme => {
      await pointerAway()
      const root = await show(
        `<main data-lzt-theme="${theme}" style="background: var(--lzt-color-bg)">${table(
          row('A', 'interactive') + row('B', 'interactive current') + row('C'),
          '',
          '<lzt-table-row slot="header"><lzt-table-header sort="none">題名</lzt-table-header><lzt-table-header sort="ascending">年</lzt-table-header><lzt-table-header>状態</lzt-table-header></lzt-table-row>'
        )}</main>`
      )
      const host = root.firstElementChild!
      for (const target of [rows(host)[0].children[1], rows(host)[1].children[1], host.querySelector('[sort]')!]) {
        await userEvent.hover(target)
        await new Promise(resolve => setTimeout(resolve, 200))
        expect(await axeViolations(root)).toEqual([])
      }
    })

    it('shows the rows, the current one, the focus and the arrows with forced colors', async () => {
      await emulate([{ name: 'forced-colors', value: 'active' }])
      const root = await show(
        `<div>${table(
          row('A').repeat(30) + row('B', 'current'),
          'style="height: 300px"',
          '<lzt-table-row slot="header"><lzt-table-header sort="ascending">題名</lzt-table-header></lzt-table-row>'
        )}<i style="color: Highlight"></i></div>`
      )
      const host = root.firstElementChild!
      const background = getComputedStyle(scroller(host)).backgroundColor
      const divider = getComputedStyle(part(rows(host)[0], 'div'))
      expect([divider.borderBottomWidth, divider.borderBottomColor === background]).toEqual(['1px', false])
      expect(getComputedStyle(part(rows(host)[30], 'div'), '::before').borderInlineStartColor).toBe(
        getComputedStyle(root.lastElementChild!).color
      )
      expect(getComputedStyle(host.querySelector('[sort]')!.shadowRoot!.querySelector('svg')!).color).not.toBe(
        background
      )
      await userEvent.keyboard('{Tab}')
      expect(host.shadowRoot!.activeElement).toBe(scroller(host))
      expect(getComputedStyle(scroller(host)).outlineStyle).toBe('solid')
    })
  })
})

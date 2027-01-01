// Loads the built package by its public names, as an app would. Run `pnpm build` first.
import { createElement, useState } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { describe, expect, it } from 'vitest'
import manifest from '../package.json'

const wcEntries = import.meta.glob<object>('../dist/wc/*.js')
const reactEntries = import.meta.glob<object>('../dist/react/*.js')
const reactOutputs = import.meta.glob<string>('../dist/react/*.js', { query: '?raw', import: 'default', eager: true })

describe('built package', () => {
  it('has one entry per component, and none that loads all of them', () => {
    const entries = Object.keys(manifest.exports)
    expect(entries.filter(name => ['.', './wc', './react'].includes(name))).toEqual([])
    const names = (kind: string) =>
      entries.filter(name => name.startsWith(`./${kind}/`)).map(name => name.split('/')[2])
    expect(names('wc')).toContain('button')
    expect(names('react')).toEqual(names('wc'))
    expect(manifest).not.toHaveProperty('main')
  })

  it('names the components the same for both, without a prefix or suffix', async () => {
    const expected: Record<string, string[]> = {
      button: ['Button'],
      'text-field': ['TextField'],
      textarea: ['Textarea'],
      select: ['Select'],
      combobox: ['Combobox'],
      option: ['Option'],
      switch: ['Switch'],
      checkbox: ['Checkbox'],
      slider: ['Slider'],
      dialog: ['Dialog'],
      table: ['Table', 'TableCell', 'TableHeader', 'TableRow'],
      tabs: ['Tab', 'Tabs'],
      tree: ['Tree', 'TreeItem'],
      split: ['Split'],
      tooltip: ['Tooltip'],
      badge: ['Badge'],
      card: ['Card'],
      icon: ['Icon']
    }
    const all = { wc: wcEntries, react: reactEntries }
    for (const [kind, entries] of Object.entries(all)) {
      const names = Object.keys(manifest.exports)
        .filter(name => name.startsWith(`./${kind}/`))
        .map(name => name.split('/')[2])
      const found = await Promise.all(
        names.map(async name => [name, Object.keys(await entries[`../dist/${kind}/${name}.js`]()).toSorted()])
      )
      expect([kind, Object.fromEntries(found)]).toEqual([kind, expected])
    }
  })

  it('loads the react and wc entries together, with one definition per element', async () => {
    const react = await import('@logta/lzt/react/button')
    const reactSelect = await import('@logta/lzt/react/select')
    const { Button } = await import('@logta/lzt/wc/button')
    const { Select } = await import('@logta/lzt/wc/select')

    expect(customElements.get('lzt-button')).toBe(Button)
    expect(customElements.get('lzt-select')).toBe(Select)

    const root = createRoot(document.body.appendChild(document.createElement('div')))
    flushSync(() =>
      root.render(
        createElement(
          'div',
          null,
          createElement(react.Button, { variant: 'solid', tone: 'accent' }, 'x'),
          createElement(reactSelect.Select, { label: 'pick' })
        )
      )
    )
    expect(document.querySelector('lzt-button')).toBeInstanceOf(Button)
    expect(document.querySelector('lzt-select')).toBeInstanceOf(Select)
    root.unmount()
  })

  it('gives React the value of a text field in onInput and onChange, and its name to the form', async () => {
    const { TextField } = await import('@logta/lzt/react/text-field')
    const { Textarea } = await import('@logta/lzt/react/textarea')
    const { Switch } = await import('@logta/lzt/react/switch')
    const seen: string[] = []
    const container = document.body.appendChild(document.createElement('form'))
    const root = createRoot(container)
    flushSync(() =>
      root.render([
        createElement(TextField, {
          key: 't',
          name: 'title',
          label: 'Title',
          value: 'a',
          className: 'wide',
          onInput: event => seen.push(`input ${event.currentTarget.value}`),
          onChange: event => seen.push(`change ${event.currentTarget.value}`)
        }),
        createElement(Textarea, { key: 'a', name: 'body', value: 'b' }),
        createElement(Switch, { key: 's', name: 'on', checked: true })
      ])
    )
    const field = container.querySelector('lzt-text-field')!
    await field.updateComplete
    await container.querySelector('lzt-switch')!.updateComplete
    expect(field.className).toBe('wide')
    expect(Object.fromEntries(new FormData(container))).toEqual({ title: 'a', body: 'b', on: 'on' })

    const input = field.shadowRoot!.querySelector('input')!
    input.value = 'ab'
    input.dispatchEvent(new Event('input', { bubbles: true, composed: true }))
    input.dispatchEvent(new Event('change', { bubbles: true }))
    expect(seen).toEqual(['input ab', 'change ab'])
    root.unmount()
    container.remove()
  })

  it('gives React the value of a slider while it moves, and keeps to a range set together with it', async () => {
    const { Slider } = await import('@logta/lzt/react/slider')
    const seen: string[] = []
    const container = document.body.appendChild(document.createElement('form'))
    const root = createRoot(container)
    const show = (value: number, max: number) =>
      flushSync(() =>
        root.render(
          createElement(Slider, {
            name: 'x',
            label: 'X',
            value,
            max,
            format: number => `${number}ms`,
            onInput: event => seen.push(`input ${event.currentTarget.value}`),
            onChange: event => seen.push(`change ${event.currentTarget.value}`)
          })
        )
      )
    show(50, 100)
    const slider = container.querySelector('lzt-slider')!
    await slider.updateComplete
    show(1500, 2000)
    await slider.updateComplete
    const input = slider.shadowRoot!.querySelector('input')!
    expect([new FormData(container).get('x'), input.getAttribute('aria-valuetext')]).toEqual(['1500', '1500ms'])
    input.value = '1600'
    input.dispatchEvent(new Event('input', { bubbles: true, composed: true }))
    input.dispatchEvent(new Event('change', { bubbles: true }))
    expect(seen).toEqual(['input 1600', 'change 1600'])
    root.unmount()
    container.remove()
  })

  it('gives React the value and the open state of a select, with options as children or as a property', async () => {
    const { Select } = await import('@logta/lzt/react/select')
    const { Option } = await import('@logta/lzt/react/option')
    const seen: unknown[] = []
    const container = document.body.appendChild(document.createElement('form'))
    const root = createRoot(container)
    flushSync(() =>
      root.render([
        createElement(
          Select,
          {
            key: 'c',
            name: 'children',
            label: 'Children',
            value: 'b',
            onChange: event => seen.push(event.currentTarget.value),
            onOpenChange: event => seen.push(event.detail.open)
          },
          createElement(Option, { value: 'a' }, 'A'),
          createElement(Option, { value: 'b' }, 'B')
        ),
        createElement(Select, { key: 'p', name: 'property', value: 'c', options: [{ value: 'c', label: 'C' }] })
      ])
    )
    await new Promise(resolve => setTimeout(resolve))
    const [children, property] = container.querySelectorAll('lzt-select')
    const control = children.shadowRoot!.querySelector<HTMLElement>('#control')!
    expect(
      [control, property.shadowRoot!.querySelector<HTMLElement>('#control')!].map(element => element.innerText.trim())
    ).toEqual(['B', 'C'])
    expect(Object.fromEntries(new FormData(container))).toEqual({ children: 'b', property: 'c' })
    control.click()
    children.shadowRoot!.querySelector<HTMLElement>('[role=option]')!.click()
    expect(seen).toEqual([true, false, 'a'])
    root.unmount()
    container.remove()
  })

  it('gives React the value of a combobox, with options as a property', async () => {
    const { Combobox } = await import('@logta/lzt/react/combobox')
    const seen: unknown[] = []
    const container = document.body.appendChild(document.createElement('form'))
    const root = createRoot(container)
    flushSync(() =>
      root.render(
        createElement(Combobox, {
          name: 'x',
          label: 'X',
          value: 'a',
          options: [
            { value: 'a', label: 'A' },
            { value: 'b', label: 'B' }
          ],
          onChange: event => seen.push(event.currentTarget.value)
        })
      )
    )
    await new Promise(resolve => setTimeout(resolve, 50))
    const shadow = container.querySelector('lzt-combobox')!.shadowRoot!
    expect([shadow.querySelector('input')!.value, new FormData(container).get('x')]).toEqual(['A', 'a'])
    shadow.querySelector<HTMLElement>('.box button')!.click()
    await new Promise(resolve => setTimeout(resolve, 50))
    shadow.querySelectorAll<HTMLElement>('[role=option]')[1].click()
    await new Promise(resolve => setTimeout(resolve, 50))
    expect([shadow.querySelector('input')!.value, new FormData(container).get('x'), seen]).toEqual(['B', 'b', ['b']])
    root.unmount()
    container.remove()
  })

  it('gives React a dialog that it opens, and that tells when the user closed it', async () => {
    const { Dialog } = await import('@logta/lzt/react/dialog')
    const { Tooltip } = await import('@logta/lzt/react/tooltip')
    const seen: unknown[] = []
    const container = document.body.appendChild(document.createElement('div'))
    const root = createRoot(container)
    const show = (open: boolean) =>
      flushSync(() =>
        root.render(
          createElement(
            Dialog,
            {
              open,
              label: 'X',
              closedBy: 'any',
              onOpenChange: event => seen.push(event.detail.open)
            },
            createElement(
              Tooltip,
              null,
              createElement('button', null, 'ok'),
              createElement('span', { slot: 'content' }, 'tip')
            )
          )
        )
      )
    const wait = () => new Promise(resolve => setTimeout(resolve, 50))
    show(true)
    await wait()
    const dialog = container.querySelector('lzt-dialog')!.shadowRoot!.querySelector('dialog')!
    expect([dialog.open, document.activeElement?.localName]).toEqual([true, 'button'])
    dialog.dispatchEvent(new Event('cancel', { cancelable: true }))
    expect([dialog.open, seen]).toEqual([false, [false]])
    show(false)
    show(true)
    await wait()
    expect(dialog.open).toBe(true)
    root.unmount()
    container.remove()
  })

  it('follows the rows that React adds, removes and moves, and gives it the next direction of a sort', async () => {
    const { Table, TableRow, TableHeader, TableCell } = await import('@logta/lzt/react/table')
    const container = document.body.appendChild(document.createElement('div'))
    const root = createRoot(container)
    const seen: unknown[] = []
    const show = (names: string[], sort: 'none' | 'ascending', current: string) =>
      flushSync(() =>
        root.render(
          createElement(
            Table,
            { label: 'X', columns: '2fr 6rem' },
            createElement(
              TableRow,
              { key: 'head', slot: 'header' },
              createElement(
                TableHeader,
                { sort, onSortChange: event => seen.push(event.detail.sort, event.currentTarget.sort) },
                'Name'
              ),
              createElement(TableHeader, { align: 'end' }, 'Year')
            ),
            names.map(name =>
              createElement(
                TableRow,
                { key: name, interactive: true, current: name === current },
                createElement(TableHeader, null, createElement('button', { onClick: () => seen.push(name) }, name)),
                createElement(TableCell, { align: 'end' }, 1)
              )
            )
          )
        )
      )
    const wait = () => new Promise(resolve => setTimeout(resolve, 50))
    const rows = () => [...container.querySelectorAll('lzt-table-row:not([slot])')]
    const look = () => rows().map(row => [row.textContent, row.ariaCurrent])
    show(['a', 'b', 'c'], 'none', 'a')
    await wait()
    const [a] = rows()
    expect(look()).toEqual([
      ['a1', 'true'],
      ['b1', null],
      ['c1', null]
    ])
    container.querySelector('lzt-table-header')!.shadowRoot!.querySelector('button')!.click()
    show(['d', 'c', 'a'], 'ascending', 'c')
    await wait()
    expect(look()).toEqual([
      ['d1', null],
      ['c1', 'true'],
      ['a1', null]
    ])
    expect(rows()[2]).toBe(a)
    const [header, end] = container.querySelectorAll('lzt-table-header')
    expect([header.ariaSort, end.getAttribute('align')]).toEqual(['ascending', 'end'])
    expect(rows()[0].lastElementChild!.getBoundingClientRect().left).toBe(end.getBoundingClientRect().left)
    rows()[0].querySelector<HTMLElement>('lzt-table-cell')!.click()
    expect(seen).toEqual(['ascending', 'none', 'd'])
    root.unmount()
    container.remove()
  })

  // A plain page has no process.env, which some dependencies ask for
  it('runs as a single script in a page without a bundler', async () => {
    const { default: bundle } = await import('../dist/bundle/lzt-components.iife.js?raw')
    const frame = document.body.appendChild(document.createElement('iframe'))
    const page = frame.contentDocument!
    const errors: string[] = []
    frame.contentWindow!.addEventListener('error', event => errors.push(event.message))
    frame.contentWindow!.addEventListener('unhandledrejection', event => errors.push(String(event.reason)))
    page.body.innerHTML =
      ['select', 'combobox']
        .map(name => `<lzt-${name} value="a"><lzt-option value="a">Apple</lzt-option></lzt-${name}>`)
        .join('') +
      '<lzt-icon name="play"></lzt-icon><lzt-table><lzt-table-row><lzt-table-cell>x</lzt-table-cell></lzt-table-row></lzt-table>'
    page.body.appendChild(Object.assign(page.createElement('script'), { textContent: bundle }))
    await new Promise(resolve => setTimeout(resolve, 100))
    expect(errors).toEqual([])
    expect(page.querySelector('lzt-select')!.shadowRoot!.querySelector<HTMLElement>('#control')!.innerText.trim()).toBe(
      'Apple'
    )
    expect(page.querySelector('lzt-combobox')!.shadowRoot!.querySelector('input')!.value).toBe('Apple')
    expect(page.querySelector('lzt-table-cell')!.getAttribute('role')).toBe('cell')
    expect(page.querySelector('lzt-icon')!.shadowRoot!.querySelector('svg path')).not.toBeNull()
    frame.remove()
  })

  it('provides the tokens as CSS and as TypeScript', async () => {
    const { tokens } = await import('@logta/lzt/tokens')
    const { default: css } = await import('@logta/lzt/tokens.css?inline')
    expect(css).toContain(`${tokens.color.accent.name}: ${tokens.color.accent.light};`)
  })

  it('puts a field into a form outside of it from React', async () => {
    const { TextField } = await import('@logta/lzt/react/text-field')
    const container = document.body.appendChild(document.createElement('div'))
    const root = createRoot(container)
    const show = (props: object) =>
      flushSync(() =>
        root.render([
          createElement('form', { key: 'f', id: 'outside' }),
          createElement(TextField, { key: 't', name: 'to', value: 'a', ...props })
        ])
      )
    // The name becomes an attribute with the next update of the element
    const sent = async () => {
      await new Promise(resolve => setTimeout(resolve, 0))
      return [...new FormData(container.querySelector('form')!)]
    }
    show({ form: 'outside' })
    expect(await sent()).toEqual([['to', 'a']])
    show({})
    expect(await sent()).toEqual([])
    root.unmount()
    container.remove()
  })

  it('renders the badge and the card from React', async () => {
    const { Badge } = await import('@logta/lzt/react/badge')
    const { Card } = await import('@logta/lzt/react/card')
    const container = document.body.appendChild(document.createElement('div'))
    const root = createRoot(container)
    flushSync(() =>
      root.render(
        createElement(
          Card,
          { padding: 'none', className: 'wide' },
          createElement('h3', { slot: 'header' }, 'x'),
          createElement(Badge, { tone: 'warning' }, 'FPS: ', 60)
        )
      )
    )
    await new Promise(resolve => setTimeout(resolve, 50))
    const card = container.querySelector<HTMLElement>('lzt-card.wide')!
    expect(card.shadowRoot!.querySelector('header')!.hidden).toBe(false)
    expect(card.shadowRoot!.querySelector('footer')!.hidden).toBe(true)
    expect(card.shadowRoot!.querySelector('#card')!.className).toBe('none')
    expect(card.querySelector('lzt-badge')!.shadowRoot!.querySelector('span')!.className).toBe('warning')
    root.unmount()
    container.remove()
  })

  it('renders the icon from React, and follows its name', async () => {
    const { Button } = await import('@logta/lzt/react/button')
    const { Icon } = await import('@logta/lzt/react/icon')
    const container = document.body.appendChild(document.createElement('div'))
    const root = createRoot(container)
    const drawn = async (name: 'play' | 'pause') => {
      flushSync(() => root.render(createElement(Button, null, createElement(Icon, { slot: 'prefix', name }), 'x')))
      await new Promise(resolve => setTimeout(resolve, 50))
      return container.querySelector('lzt-button > lzt-icon')!.shadowRoot!.querySelector('svg')!.innerHTML
    }
    const play = await drawn('play')
    expect(play).toContain('<path')
    expect(await drawn('pause')).not.toBe(play)
    root.unmount()
    container.remove()
  })

  it('provides the tokens for Tailwind and Panda', async () => {
    const { default: css } = await import('@logta/lzt/tailwind.css?raw')
    expect(css).toContain('--color-lzt-accent: var(--lzt-color-accent);')
    const { default: preset } = await import('@logta/lzt/panda-preset')
    expect(preset.theme.extend.semanticTokens.colors.lzt.accent.value.base).toBe('var(--lzt-color-accent)')
  })

  it('switches the theme for a part of the page', async () => {
    await import('@logta/lzt/wc/button')
    document.body.innerHTML = ['light', 'dark']
      .map(theme => `<div data-lzt-theme="${theme}"><lzt-button variant="solid" tone="accent">x</lzt-button></div>`)
      .join('')
    const buttons = [...document.querySelectorAll('lzt-button')]
    await Promise.all(buttons.map(button => button.updateComplete))
    const colors = buttons.map(button => getComputedStyle(button.shadowRoot!.querySelector('button')!).backgroundColor)
    expect(colors).toEqual(['rgb(37, 99, 235)', 'rgb(96, 165, 250)'])
  })

  it('declares every package that the react entries import', () => {
    const declared = [
      manifest.name,
      ...Object.keys(manifest.dependencies),
      ...Object.keys(manifest.peerDependencies ?? {})
    ]
    const specifiers = Object.values(reactOutputs).flatMap(code =>
      [...code.matchAll(/(?:from|import)\s*["']([^"'.][^"']*)["']/g)].map(match => match[1])
    )
    const packages = specifiers.map(name =>
      name
        .split('/')
        .slice(0, name.startsWith('@') ? 2 : 1)
        .join('/')
    )

    expect(packages).toContain('react')
    expect([...new Set(packages)].filter(name => !declared.includes(name))).toEqual([])
  })

  it('lets React move the rows of a table, with the focus on the same one', async () => {
    const { Table, TableCell, TableRow } = await import('@logta/lzt/react/table')
    const container = document.body.appendChild(document.createElement('div'))
    const root = createRoot(container)
    function App() {
      const [rows, setRows] = useState(['a', 'b', 'c'])
      return createElement(
        Table,
        {
          label: 'x',
          reorderable: true,
          onRowMove: ({ detail: { from, to } }) => setRows(rows.toSpliced(from, 1).toSpliced(to, 0, rows[from]))
        },
        rows.map(row => createElement(TableRow, { key: row }, createElement(TableCell, null, row)))
      )
    }
    flushSync(() => root.render(createElement(App)))
    const frame = () => new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve)))
    await frame()
    const table = container.querySelector('lzt-table')!
    const [first, , last] = table.children
    const handle = first.shadowRoot!.querySelector<HTMLElement>('#handle')!
    const { x, y } = handle.getBoundingClientRect()
    // The browser knows no such pointer to capture
    table.shadowRoot!.querySelector('#scroll')!.setPointerCapture = () => {}
    const send = (type: string, clientY: number) =>
      handle.dispatchEvent(
        new PointerEvent(type, { bubbles: true, composed: true, isPrimary: true, clientX: x, clientY })
      )
    send('pointerdown', y)
    send('pointermove', y + 20)
    send('pointerup', last.getBoundingClientRect().bottom)
    await frame()
    expect(table.textContent).toBe('bca')
    expect([table.children[2], document.activeElement, first.shadowRoot!.activeElement]).toEqual([first, first, handle])

    handle.click()
    await frame()
    ;[...table.shadowRoot!.querySelectorAll<HTMLElement>('#moves button')]
      .find(button => button.textContent === '上へ')!
      .click()
    await frame()
    expect([table.textContent, table.children[1]]).toEqual(['bac', first])
    root.unmount()
    container.remove()
  })
})

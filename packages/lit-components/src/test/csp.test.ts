import { beforeAll, describe, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import { mount, settle } from './utils'
import '../badge/badge'
import '../button/button'
import '../card/card'
import '../checkbox/checkbox'
import '../combobox/combobox'
import '../dialog/dialog'
import '../icon/icon'
import '../select/select'
import '../slider/slider'
import '../switch/switch'
import '../split/split'
import '../table/table'
import '../tabs/tabs'
import '../tree/tree'
import '../text-field/text-field'
import '../textarea/textarea'
import '../tooltip/tooltip'

const violations: string[] = []
const frame = () => new Promise<void>(resolve => requestAnimationFrame(() => setTimeout(resolve)))
const part = (host: Element, selector: string) => host.shadowRoot!.querySelector<HTMLElement>(selector)!

/** Mounts what an app would write, and gives the browser the time to report. */
async function show(markup: string) {
  violations.length = 0
  const root = await mount(`<main>${markup}</main>`)
  await frame()
  return root
}

const rows = `
  <lzt-table-row slot="header"><lzt-table-header rowspan="2">名前</lzt-table-header><lzt-table-header colspan="2">数</lzt-table-header></lzt-table-row>
  <lzt-table-row slot="header"><lzt-table-header sort="none">年</lzt-table-header><lzt-table-header>値</lzt-table-header></lzt-table-row>
  <lzt-table-row interactive current><lzt-table-header><button type="button">行1</button></lzt-table-header><lzt-table-cell>2024</lzt-table-cell><lzt-table-cell align="end">3</lzt-table-cell></lzt-table-row>
  <lzt-table-row><lzt-table-header>行2</lzt-table-header><lzt-table-cell>2025</lzt-table-cell><lzt-table-cell align="end">4</lzt-table-cell></lzt-table-row>`

// A policy cannot be taken back, so these tests have a file of their own
beforeAll(() => {
  document.addEventListener('securitypolicyviolation', event =>
    violations.push(`${event.effectiveDirective} at ${event.sourceFile?.split('/').pop()}:${event.lineNumber}`)
  )
  document.head.append(
    Object.assign(document.createElement('meta'), { httpEquiv: 'Content-Security-Policy', content: "style-src 'self'" })
  )
})

describe('with a content security policy that forbids inline styles', () => {
  it('is in force', async () => {
    const root = await show('<i style="color: rgb(1, 2, 3)">x</i>')
    expect(getComputedStyle(root.querySelector('i')!).color).not.toBe('rgb(1, 2, 3)')
    expect(violations.length).toBeGreaterThan(0)
  })

  it('shows every component with its styles', async () => {
    const root = await show(`
      <lzt-button loading variant="solid" tone="accent"><lzt-icon slot="prefix" name="plus"></lzt-icon>保存</lzt-button>
      <lzt-text-field label="名前" help="説明" error="エラー" invalid></lzt-text-field>
      <lzt-textarea label="メモ"></lzt-textarea>
      <lzt-select label="色" value="a"><lzt-option value="a">赤</lzt-option></lzt-select>
      <lzt-combobox label="会社"><lzt-option value="a">甲</lzt-option></lzt-combobox>
      <lzt-switch label="通知" checked></lzt-switch>
      <lzt-checkbox label="同意" indeterminate></lzt-checkbox>
      <lzt-slider label="量" value="30"></lzt-slider>
      <lzt-badge tone="success">済</lzt-badge>
      <lzt-card><h2 slot="header">題</h2>中身</lzt-card>
      <lzt-tooltip><button type="button">x</button><span slot="content">説明</span></lzt-tooltip>
      <lzt-dialog label="確認">本文</lzt-dialog>
      <lzt-table label="一覧" columns="2fr 6rem 6rem">${rows}</lzt-table>`)
    expect(violations).toEqual([])
    expect(getComputedStyle(part(root.querySelector('lzt-button')!, 'button')).borderTopWidth).toBe('1px')
    expect(getComputedStyle(part(root.querySelector('lzt-slider')!, '#control')).getPropertyValue('--fill')).toBe('0.3')
  })

  it('opens the lists, the dialog and the tooltip', async () => {
    const root = await show(`
      <lzt-tooltip><button type="button">x</button><span slot="content">説明</span></lzt-tooltip>
      <lzt-select label="色"><lzt-option value="a">赤</lzt-option></lzt-select>
      <lzt-combobox label="会社"><lzt-option value="a">甲</lzt-option></lzt-combobox>
      <lzt-slider label="量" value="30"></lzt-slider>
      <lzt-dialog label="確認">本文</lzt-dialog>`)
    await userEvent.keyboard('{Tab}')
    expect(part(root.querySelector('lzt-tooltip')!, '[role=tooltip]').matches(':popover-open')).toBe(true)
    for (const name of ['lzt-select', 'lzt-combobox'] as const) {
      root.querySelector(name)!.open = true
      await frame()
      root.querySelector(name)!.open = false
    }
    part(root.querySelector('lzt-slider')!, 'input').focus()
    await userEvent.keyboard('{ArrowRight}')
    root.querySelector('lzt-dialog')!.open = true
    await frame()
    expect(violations).toEqual([])
    root.querySelector('lzt-dialog')!.open = false
    await settle()
  })

  it('places the panes of a split and the items of a tree, and shows the selected tab', async () => {
    const root = await show(`
      <lzt-split label="幅" value="25" style="height: 200px">
        <lzt-tree slot="start" label="ファイル">
          <lzt-tree-item label="styles" expandable open><lzt-tree-item label="a.css"></lzt-tree-item></lzt-tree-item>
        </lzt-tree>
        <lzt-tabs slot="end" label="開いているファイル" value="a"><lzt-tab value="a" closable>a.css</lzt-tab></lzt-tabs>
      </lzt-split>`)
    const width = (name: string) => root.querySelector(`[slot=${name}]`)!.getBoundingClientRect().width
    expect(width('end') / width('start')).toBeCloseTo(3, 1)
    const [parent, child] = [...root.querySelectorAll('lzt-tree-item')].map(item => part(item, '.label'))
    expect(child.getBoundingClientRect().left).toBeGreaterThan(parent.getBoundingClientRect().left)
  })

  it('lets the rows of a table be moved, with a header of two rows', async () => {
    const root = await show(`<lzt-table label="一覧" columns="2fr 6rem 6rem" reorderable>${rows}</lzt-table>`)
    const [first, second] = [...root.querySelectorAll('lzt-table-row[slot=header]')].map(row =>
      row.shadowRoot!.querySelector('[role=columnheader]')
    )
    const height = (element: Element) => element.getBoundingClientRect().height
    // As high as the header of the app that goes over both rows
    expect([height(first!), second]).toEqual([height(root.querySelector('[rowspan]')!), null])
    expect(height(first!)).toBeGreaterThan(height(root.querySelector('[sort]')!))
    await userEvent.click(part(root.querySelector('lzt-table-row:not([slot])')!, '#handle'))
    await frame()
    expect(part(root.querySelector('lzt-table')!, '#moves').matches(':popover-open')).toBe(true)
    expect(violations).toEqual([])
    await userEvent.keyboard('{Escape}')
  })
})

import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ReactElement } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Badge } from '@logta/lzt/react/badge'
import { Button } from '@logta/lzt/react/button'
import { Card } from '@logta/lzt/react/card'
import { Checkbox } from '@logta/lzt/react/checkbox'
import { Combobox } from '@logta/lzt/react/combobox'
import { Dialog } from '@logta/lzt/react/dialog'
import { Icon } from '@logta/lzt/react/icon'
import { Option } from '@logta/lzt/react/option'
import { Select } from '@logta/lzt/react/select'
import { Slider } from '@logta/lzt/react/slider'
import { Switch } from '@logta/lzt/react/switch'
import { Table, TableCell, TableHeader, TableRow } from '@logta/lzt/react/table'
import { TextField } from '@logta/lzt/react/text-field'
import { Textarea } from '@logta/lzt/react/textarea'
import { Tooltip } from '@logta/lzt/react/tooltip'

type Element = HTMLElement & { updateComplete: Promise<boolean>; value?: string }

/** 部品の描画は非同期なので、終わるまで待つ */
const show = async (app: ReactElement) => {
  const { container } = render(app)
  const host = container.firstElementChild as Element
  await act(async () => {
    await host.updateComplete
  })
  return { host, control: host.shadowRoot!.querySelector<HTMLInputElement>('#control')! }
}

afterEach(cleanup)

describe('an app that is tested without a browser', () => {
  it.each([
    ['TextField', <TextField label="名前" value="a" />, 'a'],
    ['Textarea', <Textarea label="名前" value="a" />, 'a'],
    ['Slider', <Slider label="名前" value={3} max={10} />, '3'],
    [
      'Select',
      <Select label="名前" value="a">
        <Option value="a">A</Option>
      </Select>,
      'a'
    ],
    [
      'Combobox',
      <Combobox label="名前" value="a">
        <Option value="a">A</Option>
      </Combobox>,
      'a'
    ]
  ])('gives the props to %s', async (_, app, value) => {
    const { host } = await show(app)
    expect(host.value).toBe(value)
    expect(host.shadowRoot!.textContent).toContain('名前')
  })

  it('gives the props to the other components', async () => {
    expect((await show(<Switch checked>通知</Switch>)).control.checked).toBe(true)
    const { control: some } = await show(
      <Checkbox checked indeterminate>
        すべて
      </Checkbox>
    )
    expect([some.checked, some.indeterminate]).toEqual([true, true])
    expect((await show(<Button disabled>保存</Button>)).host.shadowRoot!.querySelector('button')!.disabled).toBe(true)
    expect((await show(<Badge tone="danger">失敗</Badge>)).host.shadowRoot!.querySelector('.danger')).not.toBeNull()
    expect(
      (await show(<Icon name="check" label="完了" />)).host.shadowRoot!.querySelector('svg[aria-label="完了"] path')
    ).not.toBeNull()
    expect((await show(<Card padding="none">中身</Card>)).host.shadowRoot!.querySelector('.none')).not.toBeNull()
    expect((await show(<Dialog label="確認">中身</Dialog>)).host.shadowRoot!.textContent).toContain('確認')
  })

  it('lets the user choose from a list', async () => {
    const onChange = vi.fn()
    const { host, control } = await show(
      <Select label="状態" onChange={event => onChange(event.currentTarget.value)}>
        <Option value="a">下書き</Option>
        <Option value="b">送付済み</Option>
      </Select>
    )
    await act(async () => {
      fireEvent.click(control)
      await host.updateComplete
    })
    fireEvent.click(host.shadowRoot!.querySelectorAll('[role=option]')[1])
    expect(onChange).toHaveBeenCalledWith('b')

    const combobox = await show(
      <Combobox label="取引先">
        <Option value="a">田中商会</Option>
      </Combobox>
    )
    await act(async () => {
      fireEvent.input(combobox.control, { target: { value: '田中' } })
      await combobox.host.updateComplete
    })
    expect(combobox.host.shadowRoot!.querySelectorAll('[role=option]')).toHaveLength(1)

    const tooltip = await show(
      <Tooltip>
        <button>?</button>
        <span slot="content">説明</span>
      </Tooltip>
    )
    await act(async () => {
      tooltip.host.querySelector('button')!.focus()
    })
  })

  it('finds the rows and cells of a table by their role', async () => {
    const onSortChange = vi.fn()
    const onClick = vi.fn()
    const { host } = await show(
      <Table label="論文" columns="2fr 6rem">
        <TableRow slot="header">
          <TableHeader sort="none" onSortChange={event => onSortChange(event.detail.sort)}>
            題名
          </TableHeader>
          <TableHeader>年</TableHeader>
        </TableRow>
        <TableRow interactive current>
          <TableHeader>
            <button onClick={onClick}>群れの創発</button>
          </TableHeader>
          <TableCell align="end">2024</TableCell>
        </TableRow>
      </Table>
    )
    expect(host.shadowRoot!.querySelector('[role=table]')!.getAttribute('aria-label')).toBe('論文')
    expect(screen.getAllByRole('row')).toHaveLength(2)
    const [header] = screen.getAllByRole('columnheader')
    expect(header.getAttribute('aria-sort')).toBe('none')
    fireEvent.click(header.shadowRoot!.querySelector('button')!)
    expect(onSortChange).toHaveBeenCalledWith('ascending')
    fireEvent.click(screen.getByRole('cell'))
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('moves a row of a table by its buttons', async () => {
    const onRowMove = vi.fn()
    const { host } = await show(
      <Table label="順番" reorderable onRowMove={event => onRowMove(event.detail)}>
        <TableRow>
          <TableHeader>a</TableHeader>
        </TableRow>
        <TableRow>
          <TableHeader>b</TableHeader>
        </TableRow>
      </Table>
    )
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve))
    })
    const handle = host.children[1].shadowRoot!.querySelector('button')!
    expect(handle.getAttribute('aria-label')).toBe('b を移動')
    await act(async () => {
      fireEvent.click(handle)
      await new Promise(resolve => setTimeout(resolve))
    })
    fireEvent.click([...host.shadowRoot!.querySelectorAll('button')].find(button => button.textContent === '上へ')!)
    expect(onRowMove.mock.calls).toEqual([[{ from: 1, to: 0 }]])
  })

  it('renders a closed dialog again', async () => {
    const { rerender, container } = render(
      <Dialog label="確認" open={false}>
        中身
      </Dialog>
    )
    const host = container.firstElementChild as Element
    await act(async () => {
      await host.updateComplete
    })
    expect(() =>
      rerender(
        <Dialog label="削除" open={false}>
          中身
        </Dialog>
      )
    ).not.toThrow()
  })

  // jsdom cannot open a dialog, so the app has to stand in for the browser, as the README says
  it('opens and closes a dialog with the methods from the README', async () => {
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true
    }
    HTMLDialogElement.prototype.close = function () {
      this.open = false
    }
    const { host } = await show(
      <Dialog label="確認" open>
        中身
      </Dialog>
    )
    const dialog = host.shadowRoot!.querySelector('dialog')!
    expect(dialog.open).toBe(true)
    ;(host as Element & { open: boolean }).open = false
    expect(dialog.open).toBe(false)
  })

  it('calls the handlers', async () => {
    const onClick = vi.fn()
    await show(<Button onClick={onClick}>保存</Button>)
    fireEvent.click(screen.getByText('保存'))
    expect(onClick).toHaveBeenCalledTimes(1)

    const values: string[] = []
    const { control } = await show(<TextField label="名前" onInput={event => values.push(event.currentTarget.value)} />)
    fireEvent.input(control, { target: { value: '田中' } })
    expect(values).toEqual(['田中'])
  })
})

/// <reference types="@logta/lzt/solid/v2" />
import { createSignal, For, flush } from 'solid-js'
import { render, type JSX } from '@solidjs/web'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Button } from '@logta/lzt/wc/button'
import type { Dialog } from '@logta/lzt/wc/dialog'
import type { Select } from '@logta/lzt/wc/select'
import type { Switch } from '@logta/lzt/wc/switch'
import type { Table } from '@logta/lzt/wc/table'
import type { TextField } from '@logta/lzt/wc/text-field'
import '@logta/lzt/wc/button'
import '@logta/lzt/wc/dialog'
import '@logta/lzt/wc/select'
import '@logta/lzt/wc/switch'
import '@logta/lzt/wc/table'
import '@logta/lzt/wc/text-field'

let dispose = () => {}

/** 部品の描画は非同期なので、終わるまで待つ */
const settle = async () => {
  flush()
  for (const element of document.querySelectorAll<Button>(
    'lzt-button, lzt-dialog, lzt-select, lzt-switch, lzt-table, lzt-table-row, lzt-text-field'
  ))
    await element.updateComplete
}

const show = async <E extends HTMLElement>(app: () => JSX.Element, tag: string) => {
  const container = document.body.appendChild(document.createElement('div'))
  const unmount = render(app, container)
  dispose = () => {
    unmount()
    container.remove()
  }
  await settle()
  const host = container.querySelector<E>(tag)!
  return { host, control: host.shadowRoot!.querySelector<HTMLInputElement>('#control')! }
}

afterEach(() => dispose())

describe('an app of Solid 2', () => {
  it('gives a text field its value, and hears the input and the change of the user', async () => {
    const [value, setValue] = createSignal('a')
    const [locked, setLocked] = createSignal(false)
    const onChange = vi.fn()
    const { host, control } = await show<TextField>(
      () => (
        <lzt-text-field
          label="宛先"
          value={value()}
          readonly={locked()}
          onInput={event => setValue(event.currentTarget.value)}
          onChange={event => onChange(event.currentTarget.value)}
        />
      ),
      'lzt-text-field'
    )
    expect([host.value, control.value, host.readOnly]).toEqual(['a', 'a', false])

    setValue('b')
    setLocked(true)
    await settle()
    expect([host.value, control.value, host.readOnly]).toEqual(['b', 'b', true])

    control.value = 'c'
    control.dispatchEvent(new Event('input', { bubbles: true, composed: true }))
    control.dispatchEvent(new Event('change', { bubbles: true }))
    await settle()
    expect([value(), host.value]).toEqual(['c', 'c'])
    expect(onChange.mock.calls).toEqual([['c']])
  })

  it('turns a switch on and off, and hears the user do it', async () => {
    const [on, setOn] = createSignal(true)
    const { host, control } = await show<Switch>(
      () => (
        <lzt-switch checked={on()} onChange={event => setOn(event.currentTarget.checked)}>
          通知
        </lzt-switch>
      ),
      'lzt-switch'
    )
    expect([host.checked, control.checked]).toEqual([true, true])
    setOn(false)
    await settle()
    expect([host.checked, control.checked]).toEqual([false, false])
    control.click()
    await settle()
    expect([on(), host.checked]).toEqual([true, true])
  })

  it('opens and closes a dialog, and hears the user close it', async () => {
    const [open, setOpen] = createSignal(false)
    const seen: boolean[] = []
    const { host } = await show<Dialog>(
      () => (
        <lzt-dialog
          label="確認"
          open={open()}
          onOpenChange={event => {
            seen.push(event.detail.open)
            setOpen(event.detail.open)
          }}
        >
          中身
        </lzt-dialog>
      ),
      'lzt-dialog'
    )
    const dialog = host.shadowRoot!.querySelector('dialog')!
    expect([host.open, dialog.open]).toEqual([false, false])
    setOpen(true)
    await settle()
    expect([host.open, dialog.open]).toEqual([true, true])
    expect(seen).toEqual([])
    dialog.dispatchEvent(new Event('cancel', { cancelable: true }))
    await settle()
    expect([seen, open(), host.open]).toEqual([[false], false, false])
  })

  it('gives a select its options as a list, and hears it open and change', async () => {
    const first = [
      { value: 'a', label: '下書き' },
      { value: 'b', label: '送付済み' }
    ]
    const [options, setOptions] = createSignal(first)
    const [value, setValue] = createSignal('a')
    const seen: boolean[] = []
    const { host, control } = await show<Select>(
      () => (
        <lzt-select
          label="状態"
          value={value()}
          prop:options={options()}
          onOpenChange={event => seen.push(event.detail.open)}
          onChange={event => setValue(event.currentTarget.value)}
        />
      ),
      'lzt-select'
    )
    expect(host.options).toBe(first)
    expect(host.value).toBe('a')
    control.click()
    await settle()
    expect(seen).toEqual([true])
    host.shadowRoot!.querySelectorAll<HTMLElement>('[role=option]')[1].click()
    await settle()
    expect([value(), host.value]).toEqual(['b', 'b'])
    setOptions([...first, { value: 'c', label: '保管' }])
    await settle()
    expect(host.options).toHaveLength(3)
  })

  it('disables a button with a boolean, and shows the new text of its slot', async () => {
    const [busy, setBusy] = createSignal(false)
    const onClick = vi.fn()
    const { host } = await show<Button>(
      () => (
        <lzt-button disabled={busy()} onClick={onClick}>
          {busy() ? '保存中' : '保存'}
        </lzt-button>
      ),
      'lzt-button'
    )
    const button = host.shadowRoot!.querySelector('button')!
    // The string "false" would disable it
    expect([host.disabled, button.disabled]).toEqual([false, false])
    button.click()
    expect(onClick).toHaveBeenCalledOnce()
    setBusy(true)
    await settle()
    expect([host.disabled, button.disabled, host.textContent]).toEqual([true, true, '保存中'])
    setBusy(false)
    await settle()
    expect([host.disabled, button.disabled, host.textContent]).toEqual([false, false, '保存'])
  })

  it('gives the name and the form as attributes, which the browser reads', async () => {
    const [name, setName] = createSignal('to')
    const { host } = await show<TextField>(
      () => <lzt-text-field label="宛先" name={name()} form="outside" />,
      'lzt-text-field'
    )
    expect([host.getAttribute('name'), host.getAttribute('form')]).toEqual(['to', 'outside'])
    // happy-dom has no form-associated elements. The tests of the library check in a browser that `form` finds the form
    setName('cc')
    await settle()
    expect(host.getAttribute('name')).toBe('cc')
  })

  it('moves the rows of a table when it is asked to, and keeps their elements', async () => {
    const [rows, setRows] = createSignal(['a', 'b', 'c'])
    const { host } = await show<Table>(
      () => (
        <lzt-table
          label="順番"
          columns="1fr"
          reorderable={true}
          onRowMove={({ detail: { from, to } }) => setRows(rows().toSpliced(from, 1).toSpliced(to, 0, rows()[from]))}
        >
          <For each={rows()}>
            {row => (
              <lzt-table-row>
                <lzt-table-cell>{row}</lzt-table-cell>
              </lzt-table-row>
            )}
          </For>
        </lzt-table>
      ),
      'lzt-table'
    )
    await settle()
    const [first] = host.children
    const handle = first.shadowRoot!.querySelector<HTMLElement>('#handle')!
    for (const [text, order] of [
      ['下へ', 'bac'],
      ['末尾へ', 'bca'],
      ['先頭へ', 'abc']
    ]) {
      // happy-dom tells of the new rows while they are still moving, which closes the buttons
      if (handle.getAttribute('aria-expanded') === 'false') handle.click()
      await settle()
      const buttons = [...host.shadowRoot!.querySelectorAll<HTMLElement>('#moves button')]
      buttons.find(button => button.textContent === text)!.click()
      await settle()
      expect([rows().join(''), host.textContent]).toEqual([order, order])
      expect(host.children[order.indexOf('a')]).toBe(first)
    }
  })
})

/// <reference types="@logta/lzt/solid/v2" />
// `tsc` だけで確かめる。通る書き方は、Solid 2 で実際に効くものだけにする
import { createSignal } from 'solid-js'
import type { TextField } from '@logta/lzt/wc/text-field'

const [text, setText] = createSignal('')
const [on, setOn] = createSignal(false)
let field: TextField | undefined

export const works = () => (
  <>
    <lzt-button
      variant="solid"
      tone="accent"
      size="sm"
      loading={on()}
      type="submit"
      form="f"
      class="wide"
      aria-pressed={on() ? 'true' : 'false'}
      aria-expanded="true"
      aria-haspopup="listbox"
      onClick={event => event.currentTarget.loading}
    >
      x
    </lzt-button>
    <lzt-text-field
      ref={field}
      name="to"
      label="x"
      required
      value={text()}
      min="0"
      max={10}
      onInput={event => setText(event.currentTarget.value)}
      onChange={event => setText(event.currentTarget.value)}
    >
      <span slot="suffix">円</span>
    </lzt-text-field>
    <lzt-text-field readonly={on()} maxlength={5} autocomplete="email"></lzt-text-field>
    <lzt-text-field prop:readOnly={on()} prop:maxLength={5}></lzt-text-field>
    <lzt-textarea rows={5}></lzt-textarea>
    <lzt-textarea rows="5"></lzt-textarea>
    <lzt-select
      prop:options={[{ value: '1', label: 'x' }]}
      open={on()}
      onOpenChange={event => setOn(event.detail.open)}
    ></lzt-select>
    <lzt-combobox onOpenChange={event => event.currentTarget.value}>
      <lzt-option value="1" disabled>
        x
      </lzt-option>
    </lzt-combobox>
    <lzt-switch checked={on()} onChange={event => setOn(event.currentTarget.checked)}></lzt-switch>
    <lzt-checkbox
      name="x"
      value="a"
      checked={on()}
      indeterminate={on()}
      onChange={event => setOn(event.currentTarget.checked)}
    ></lzt-checkbox>
    <lzt-slider value={5} min={0} max={10} prop:format={value => value.toFixed(1)}></lzt-slider>
    <lzt-dialog
      open={on()}
      label="x"
      closedby="any"
      onOpenChange={event => setOn(event.currentTarget.open)}
    ></lzt-dialog>
    <lzt-table
      label="x"
      columns="2fr 6rem"
      style={{ height: '20rem' }}
      reorderable={on()}
      onRowMove={event => setOn(event.detail.from < event.detail.to && event.currentTarget.reorderable)}
    >
      <lzt-table-row slot="header">
        <lzt-table-header
          sort={on() ? 'ascending' : 'none'}
          colspan={2}
          onSortChange={event => setOn(event.detail.sort === event.currentTarget.sort)}
        >
          x
        </lzt-table-header>
      </lzt-table-row>
      <lzt-table-row interactive current={on()}>
        <lzt-table-header>x</lzt-table-header>
        <lzt-table-cell align="end">x</lzt-table-cell>
      </lzt-table-row>
    </lzt-table>
    <lzt-tabs
      label="x"
      value={text()}
      onChange={event => setText(event.currentTarget.value)}
      onTabClose={event => setText(event.detail.value)}
    >
      <lzt-tab value="a" closable>
        x
      </lzt-tab>
    </lzt-tabs>
    <lzt-tree
      label="x"
      onItemPress={event => setText(event.detail.value)}
      onOpenChange={event => setOn(event.detail.open)}
    >
      <lzt-tree-item value="a" label="x" expandable open={on()} current></lzt-tree-item>
    </lzt-tree>
    <lzt-split label="x" orientation="vertical" value={25} min={10} max="60">
      <div slot="start">x</div>
      <div slot="end">x</div>
    </lzt-split>
    <lzt-tooltip>
      <lzt-badge tone="warning">x</lzt-badge>
      <span slot="content">x</span>
    </lzt-tooltip>
    <lzt-button>
      <lzt-icon slot="prefix" name={on() ? 'pause' : 'play'}></lzt-icon>x
    </lzt-button>
    <lzt-icon name="check" label="x" class="big"></lzt-icon>
    <lzt-card padding="none" style={{ height: '100%' }}>
      x
    </lzt-card>
  </>
)

export const fails = () => (
  <>
    {/* @ts-expect-error 値の書き間違い */}
    <lzt-table-header sort="asc"></lzt-table-header>
    {/* @ts-expect-error 見出しだけのイベント */}
    <lzt-table onSortChange={() => {}}></lzt-table>
    {/* @ts-expect-error 表だけのイベント */}
    <lzt-table-row onRowMove={() => {}}></lzt-table-row>
    {/* @ts-expect-error 並びだけのイベント */}
    <lzt-tab onTabClose={() => {}}></lzt-tab>
    {/* @ts-expect-error ツリーだけのイベント */}
    <lzt-tree-item onItemPress={() => {}}></lzt-tree-item>
    {/* @ts-expect-error 値の書き間違い */}
    <lzt-button variant="sold">x</lzt-button>
    {/* @ts-expect-error Badge だけの値 */}
    <lzt-button tone="warning">x</lzt-button>
    {/* @ts-expect-error 名前の書き間違い */}
    <lzt-badge tones="danger">x</lzt-badge>
    {/* @ts-expect-error 名前の書き間違い */}
    <lzt-icon name="plya"></lzt-icon>
    {/* @ts-expect-error フォームの部品ではない */}
    <lzt-icon name="play" form="f"></lzt-icon>
    {/* @ts-expect-error 属性になり、文字列に変わる。prop:options を使う */}
    <lzt-select options={[{ value: '1', label: 'x' }]}></lzt-select>
    {/* @ts-expect-error 属性になる。prop:format を使う */}
    <lzt-slider format={value => value.toFixed(1)}></lzt-slider>
    {/* @ts-expect-error 読むだけのプロパティ */}
    <lzt-text-field prop:validity={undefined}></lzt-text-field>
    {/* @ts-expect-error 開閉しない部品 */}
    <lzt-button onOpenChange={() => {}}>x</lzt-button>
    {/* @ts-expect-error メソッド */}
    <lzt-text-field checkValidity={() => true}></lzt-text-field>
    {/* @ts-expect-error 選択範囲は ref で扱う */}
    <lzt-text-field prop:selectionStart={1}></lzt-text-field>
  </>
)

export const insert = () => field?.setSelectionRange(field.selectionStart, field.selectionEnd)

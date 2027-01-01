// `tsc` だけで確かめる。ラッパーの props は手で書いているので、部品のプロパティに足したものの書き忘れを見つける
import { Badge, type BadgeProps } from '@logta/lzt/react/badge'
import { Button, type ButtonProps } from '@logta/lzt/react/button'
import { Card, type CardProps } from '@logta/lzt/react/card'
import { Checkbox, type CheckboxProps } from '@logta/lzt/react/checkbox'
import { Combobox, type ComboboxProps } from '@logta/lzt/react/combobox'
import { Dialog, type DialogProps } from '@logta/lzt/react/dialog'
import { Icon, type IconProps } from '@logta/lzt/react/icon'
import { Option, type OptionProps } from '@logta/lzt/react/option'
import { Select, type SelectProps } from '@logta/lzt/react/select'
import { Slider, type SliderProps } from '@logta/lzt/react/slider'
import { Split, type SplitProps } from '@logta/lzt/react/split'
import { Switch, type SwitchProps } from '@logta/lzt/react/switch'
import {
  Table,
  TableCell,
  TableHeader,
  TableRow,
  type TableCellProps,
  type TableHeaderProps,
  type TableProps,
  type TableRowProps
} from '@logta/lzt/react/table'
import { Tab, Tabs, type TabProps, type TabsProps } from '@logta/lzt/react/tabs'
import { TextField, type TextFieldProps } from '@logta/lzt/react/text-field'
import { Textarea, type TextareaProps } from '@logta/lzt/react/textarea'
import { Tooltip, type TooltipProps } from '@logta/lzt/react/tooltip'
import { Tree, TreeItem, type TreeItemProps, type TreeProps } from '@logta/lzt/react/tree'
import { useRef, useState } from 'react'
import type { Button as ButtonElement } from '@logta/lzt/wc/button'
import type { Elements, PropName } from '../../../packages/lit-components/src/solid/props'

interface Wrappers {
  'lzt-badge': BadgeProps
  'lzt-button': ButtonProps
  'lzt-card': CardProps
  'lzt-checkbox': CheckboxProps
  'lzt-combobox': ComboboxProps
  'lzt-dialog': DialogProps
  'lzt-icon': IconProps
  'lzt-option': OptionProps
  'lzt-select': SelectProps
  'lzt-slider': SliderProps
  'lzt-split': SplitProps
  'lzt-switch': SwitchProps
  'lzt-tab': TabProps
  'lzt-table': TableProps
  'lzt-table-cell': TableCellProps
  'lzt-table-header': TableHeaderProps
  'lzt-table-row': TableRowProps
  'lzt-tabs': TabsProps
  'lzt-text-field': TextFieldProps
  'lzt-textarea': TextareaProps
  'lzt-tooltip': TooltipProps
  'lzt-tree': TreeProps
  'lzt-tree-item': TreeItemProps
}
type Missing = { [Tag in keyof Elements]: Exclude<PropName<Elements[Tag]>, keyof Wrappers[Tag]> }

// Slider には必ず値があるので、required は出していない。ほかに抜けがあると、ここが型エラーになる
type Expected = { [Tag in keyof Elements]: Tag extends 'lzt-slider' ? 'required' : never }
export const complete: [Missing] extends [Expected] ? ([Expected] extends [Missing] ? true : never) : never = true

export function Works() {
  const button = useRef<ButtonElement>(null)
  const [text, setText] = useState('')
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button
        ref={button}
        variant="solid"
        className="wide"
        id="save"
        aria-label="x"
        title="x"
        form="f"
        slot="footer"
        aria-pressed={true}
        aria-expanded="true"
        aria-haspopup="listbox"
        onClick={event => event.currentTarget.loading}
      >
        x
      </Button>
      <TextField
        name="to"
        form="f"
        value={text}
        readOnly
        maxLength={5}
        onInput={event => setText(event.currentTarget.value)}
        onChange={event => setText(event.currentTarget.value)}
      />
      <Textarea form="f" rows={5} />
      <Slider form="f" value={5} format={value => value.toFixed(1)} />
      <Switch form="f" checked onChange={event => event.currentTarget.checked} />
      <Checkbox form="f" checked indeterminate onChange={event => event.currentTarget.indeterminate} />
      <Select
        form="f"
        options={[{ value: '1', label: 'x' }]}
        open={open}
        onOpenChange={event => setOpen(event.detail.open)}
      />
      <Combobox form="f">
        <Option value="1">x</Option>
      </Combobox>
      <Dialog open={open} closedBy="any" onOpenChange={event => setOpen(event.currentTarget.open)}>
        x
      </Dialog>
      <Card padding="none">
        <Tooltip>
          <Badge tone="warning">x</Badge>
        </Tooltip>
      </Card>
      <Table
        label="x"
        columns="2fr 6rem"
        style={{ height: 300 }}
        reorderable
        onRowMove={event => event.currentTarget.reorderable && event.detail.from + event.detail.to}
      >
        <TableRow slot="header">
          <TableHeader
            sort="none"
            align="end"
            colSpan={2}
            onSortChange={event => event.currentTarget.sort === event.detail.sort}
          >
            x
          </TableHeader>
        </TableRow>
        <TableRow key="1" interactive current>
          <TableHeader>x</TableHeader>
          <TableCell align="end">1</TableCell>
        </TableRow>
      </Table>
      <Tabs
        label="x"
        value={text}
        onChange={event => setText(event.currentTarget.value)}
        onTabClose={event => setText(event.currentTarget.value + event.detail.value)}
      >
        <Tab value="a" closable>
          x
        </Tab>
      </Tabs>
      <Tree
        label="x"
        onItemPress={event => setText(event.detail.value)}
        onOpenChange={event => setOpen(event.detail.open)}
      >
        <TreeItem value="a" label="x" expandable open={open} current>
          <Icon slot="prefix" name="folder" />
        </TreeItem>
      </Tree>
      <Split
        label="x"
        orientation="vertical"
        value={25}
        min={10}
        max={60}
        onInput={event => setText(`${event.currentTarget.value}`)}
        onChange={event => setText(`${event.currentTarget.value}`)}
      >
        <div slot="start">x</div>
      </Split>
      <Button>
        <Icon slot="prefix" name="play" />x
      </Button>
      <Icon name="check" label="x" className="big" />
    </>
  )
}

export const fails = (
  <>
    {/* @ts-expect-error 値の書き間違い */}
    <Button variant="sold">x</Button>
    {/* @ts-expect-error Badge だけの値 */}
    <Button tone="warning">x</Button>
    {/* @ts-expect-error 値の書き間違い */}
    <TableHeader sort="asc" />
    {/* @ts-expect-error 名前の書き間違い */}
    <Icon name="plya" />
  </>
)

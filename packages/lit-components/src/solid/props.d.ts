// v1.d.ts と v2.d.ts が使う。部品のクラスから導くので、部品のプロパティを変えると型も変わる
import type { LitElement } from 'lit'
import type { Badge } from '@logta/lzt/wc/badge'
import type { Button } from '@logta/lzt/wc/button'
import type { Card } from '@logta/lzt/wc/card'
import type { Checkbox } from '@logta/lzt/wc/checkbox'
import type { Combobox } from '@logta/lzt/wc/combobox'
import type { Dialog } from '@logta/lzt/wc/dialog'
import type { Icon } from '@logta/lzt/wc/icon'
import type { Option } from '@logta/lzt/wc/option'
import type { Select } from '@logta/lzt/wc/select'
import type { Slider } from '@logta/lzt/wc/slider'
import type { Switch } from '@logta/lzt/wc/switch'
import type { RowMoveEvent, SortChangeEvent, Table, TableCell, TableHeader, TableRow } from '@logta/lzt/wc/table'
import type { TextField } from '@logta/lzt/wc/text-field'
import type { Textarea } from '@logta/lzt/wc/textarea'
import type { Tooltip } from '@logta/lzt/wc/tooltip'

/** 非推奨の Dropdown は含めない。 */
export interface Elements {
  'lzt-badge': Badge
  'lzt-button': Button
  'lzt-card': Card
  'lzt-checkbox': Checkbox
  'lzt-combobox': Combobox
  'lzt-dialog': Dialog
  'lzt-icon': Icon
  'lzt-option': Option
  'lzt-select': Select
  'lzt-slider': Slider
  'lzt-switch': Switch
  'lzt-table': Table
  'lzt-table-cell': TableCell
  'lzt-table-header': TableHeader
  'lzt-table-row': TableRow
  'lzt-text-field': TextField
  'lzt-textarea': Textarea
  'lzt-tooltip': Tooltip
}

type Same<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false
type IsMethod<T> = undefined extends T ? false : T extends (...args: never[]) => unknown ? true : false

/** JSX では渡さないもの。`form` は、読むときと書くときの型が違うので InForm で足す。選択範囲は `ref` で扱う。 */
type NotProp = keyof LitElement | 'form' | 'selectionStart' | 'selectionEnd' | 'selectionDirection'

/** 部品が足したプロパティ。読むだけのものとメソッドは除く。 */
export type PropName<E> = {
  [K in Exclude<keyof E, NotProp>]-?: Same<Pick<E, K>, Readonly<Pick<E, K>>> extends true ? never
    : IsMethod<E[K]> extends true ? never
    : K
}[Exclude<keyof E, NotProp>] & string

/** 属性では渡せない、配列と関数。 */
export type ObjectName<E> = {
  [K in PropName<E>]: NonNullable<E[K]> extends string | number | boolean ? never : K
}[PropName<E>]

/** 文字列には数値を、数値には `rows="5"` のような文字列を渡してもよい。 */
export type Value<T> = undefined | (
  string extends T ? T | number
    : number extends T ? T | `${number}`
    : T
)

export type OpenChangeEvent = CustomEvent<{ open: boolean }>
/** `openchange` を出す部品。 */
export type Opens<E, Props> = E extends { open: boolean } ? Props : unknown
export type { RowMoveEvent, SortChangeEvent }
/** `sortchange` を出す部品。 */
export type Sorts<E, Props> = E extends TableHeader ? Props : unknown
/** `rowmove` を出す部品。 */
export type Reorders<E, Props> = E extends Table ? Props : unknown
/** フォームの外に置いても、`form` の id で結び付けられる部品。 */
export type InForm<E, Props> = E extends { name: string, checkValidity(): boolean } | Button ? Props : unknown

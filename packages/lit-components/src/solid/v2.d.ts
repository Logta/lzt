// Solid 2 の JSX の型。
// `prop:` の無い値は、属性になる。名前は小文字で書き、配列と関数は `prop:` で渡す
import type { JSX } from '@solidjs/web'
import type {
  Elements,
  InForm,
  ObjectName,
  OpenChangeEvent,
  Opens,
  PropName,
  Reorders,
  RowMoveEvent,
  SortChangeEvent,
  Sorts,
  Value
} from './props.js'

type Attributes<E> = JSX.HTMLAttributes<E> & {
  [K in Exclude<PropName<E>, ObjectName<E>> as Lowercase<K>]?: Value<E[K]>
} & { [K in PropName<E> as `prop:${K}`]?: Value<E[K]> } & Opens<
    E,
    { onOpenChange?: JSX.EventHandlerUnion<E, OpenChangeEvent> }
  > &
  Sorts<E, { onSortChange?: JSX.EventHandlerUnion<E, SortChangeEvent> }> &
  Reorders<E, { onRowMove?: JSX.EventHandlerUnion<E, RowMoveEvent> }> &
  InForm<E, { form?: string }>

type LztElements = { [Tag in keyof Elements]: Attributes<Elements[Tag]> }

declare module '@solidjs/web' {
  namespace JSX {
    interface IntrinsicElements extends LztElements {}
  }
}

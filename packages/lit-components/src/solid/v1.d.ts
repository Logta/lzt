// Solid 1.9 の JSX の型。
// 式で渡す値は、名前を小文字にしたプロパティになる。名前に大文字があるもの(readOnly など)は、
// `readonly={…}` と書いても黙って無視されるので、`prop:readOnly` だけを許す
import type { JSX } from 'solid-js'
import type {
  Closes,
  Elements,
  InForm,
  ItemPressEvent,
  OpenChangeEvent,
  Opens,
  Presses,
  PropName,
  Reorders,
  RowMoveEvent,
  SortChangeEvent,
  Sorts,
  TabCloseEvent,
  Value
} from './props.js'

type Attributes<E> = JSX.HTMLAttributes<E> & {
  [K in PropName<E> as K extends Lowercase<K> ? K : never]?: Value<E[K]>
} & { [K in PropName<E> as `prop:${K}`]?: Value<E[K]> } & Opens<
    E,
    {
      onOpenChange?: JSX.EventHandlerUnion<E, OpenChangeEvent>
      'on:openchange'?: JSX.EventHandlerWithOptionsUnion<E, OpenChangeEvent>
    }
  > &
  Sorts<
    E,
    {
      onSortChange?: JSX.EventHandlerUnion<E, SortChangeEvent>
      'on:sortchange'?: JSX.EventHandlerWithOptionsUnion<E, SortChangeEvent>
    }
  > &
  Reorders<
    E,
    {
      onRowMove?: JSX.EventHandlerUnion<E, RowMoveEvent>
      'on:rowmove'?: JSX.EventHandlerWithOptionsUnion<E, RowMoveEvent>
    }
  > &
  Closes<
    E,
    {
      onTabClose?: JSX.EventHandlerUnion<E, TabCloseEvent>
      'on:tabclose'?: JSX.EventHandlerWithOptionsUnion<E, TabCloseEvent>
    }
  > &
  Presses<
    E,
    {
      onItemPress?: JSX.EventHandlerUnion<E, ItemPressEvent>
      'on:itempress'?: JSX.EventHandlerWithOptionsUnion<E, ItemPressEvent>
    }
  > &
  InForm<E, { 'attr:form'?: string }>

type LztElements = { [Tag in keyof Elements]: Attributes<Elements[Tag]> }

declare module 'solid-js' {
  namespace JSX {
    interface IntrinsicElements extends LztElements {}
  }
}

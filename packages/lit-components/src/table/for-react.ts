import React from 'react'
import { createComponent } from '@lit/react'
import {
  Table as TableElement,
  TableCell as TableCellElement,
  TableHeader as TableHeaderElement,
  TableRow as TableRowElement,
  type RowMoveEvent,
  type SortChangeEvent,
  type TableAlign,
  type TableSort
} from './table.js'

export interface TableProps extends React.HTMLAttributes<TableElement> {
  label?: string
  columns?: string
  reorderable?: boolean
  /** 利用者が行を動かすと呼ばれる。部品は行を動かさないので、アプリが並べ替える */
  onRowMove?: (event: RowMoveEvent & { currentTarget: TableElement }) => void
}

export interface TableRowProps extends React.HTMLAttributes<TableRowElement> {
  interactive?: boolean
  current?: boolean
}

export interface TableHeaderProps extends React.HTMLAttributes<TableHeaderElement> {
  sort?: TableSort
  align?: TableAlign
  colSpan?: number
  rowSpan?: number
  /** 見出しを押すと呼ばれる。`event.detail.sort` は次の向き。行の順と `sort` は、アプリが一緒に変える */
  onSortChange?: (event: SortChangeEvent & { currentTarget: TableHeaderElement }) => void
}

export interface TableCellProps extends React.HTMLAttributes<TableCellElement> {
  align?: TableAlign
}

export const Table = createComponent({
  tagName: 'lzt-table',
  elementClass: TableElement,
  react: React,
  events: {
    onRowMove: 'rowmove'
  }
}) as unknown as React.ForwardRefExoticComponent<TableProps & React.RefAttributes<TableElement>>

export const TableRow = createComponent({
  tagName: 'lzt-table-row',
  elementClass: TableRowElement,
  react: React
}) as unknown as React.ForwardRefExoticComponent<TableRowProps & React.RefAttributes<TableRowElement>>

export const TableHeader = createComponent({
  tagName: 'lzt-table-header',
  elementClass: TableHeaderElement,
  react: React,
  events: {
    onSortChange: 'sortchange'
  }
}) as unknown as React.ForwardRefExoticComponent<TableHeaderProps & React.RefAttributes<TableHeaderElement>>

export const TableCell = createComponent({
  tagName: 'lzt-table-cell',
  elementClass: TableCellElement,
  react: React
}) as unknown as React.ForwardRefExoticComponent<TableCellProps & React.RefAttributes<TableCellElement>>

import React from 'react'
import { createComponent } from '@lit/react'
import { Tree as TreeElement, TreeItem as TreeItemElement, type ItemPressEvent } from './tree.js'

type OpenChangeEvent = CustomEvent<{ open: boolean }>

export interface TreeProps extends React.HTMLAttributes<TreeElement> {
  label?: string
  /** 利用者が、開閉しない項目を押すと呼ばれる。項目は `event.detail.value` */
  onItemPress?: (event: ItemPressEvent & { currentTarget: TreeElement }) => void
  /** 利用者がどれかの項目を開閉すると呼ばれる。項目は `event.target` */
  onOpenChange?: (event: OpenChangeEvent & { currentTarget: TreeElement }) => void
}

export interface TreeItemProps extends React.HTMLAttributes<TreeItemElement> {
  value?: string
  label?: string
  expandable?: boolean
  open?: boolean
  current?: boolean
  /** 中の項目の開閉も届く。`event.target === event.currentTarget` で見分ける */
  onOpenChange?: (event: OpenChangeEvent & { currentTarget: TreeItemElement }) => void
}

export const Tree = createComponent({
  tagName: 'lzt-tree',
  elementClass: TreeElement,
  react: React,
  events: {
    onItemPress: 'itempress',
    onOpenChange: 'openchange'
  }
}) as unknown as React.ForwardRefExoticComponent<TreeProps & React.RefAttributes<TreeElement>>

export const TreeItem = createComponent({
  tagName: 'lzt-tree-item',
  elementClass: TreeItemElement,
  react: React,
  events: {
    onOpenChange: 'openchange'
  }
}) as unknown as React.ForwardRefExoticComponent<TreeItemProps & React.RefAttributes<TreeItemElement>>

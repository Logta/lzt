import React from 'react'
import { createComponent } from '@lit/react'
import { Tab as TabElement, Tabs as TabsElement, type TabCloseEvent } from './tabs.js'

export interface TabsProps extends Omit<React.HTMLAttributes<TabsElement>, 'onChange'> {
  label?: string
  value?: string
  /** 利用者がタブを選ぶと呼ばれる。値は `event.currentTarget.value` */
  onChange?: (event: Event & { currentTarget: TabsElement }) => void
  /** 利用者がタブを閉じようとすると呼ばれる。部品は取り除かないので、アプリが `event.detail.value` のタブを外す */
  onTabClose?: (event: TabCloseEvent & { currentTarget: TabsElement }) => void
}

export interface TabProps extends React.HTMLAttributes<TabElement> {
  value?: string
  closable?: boolean
}

export const Tabs = createComponent({
  tagName: 'lzt-tabs',
  elementClass: TabsElement,
  react: React,
  events: {
    onChange: 'change',
    onTabClose: 'tabclose'
  }
}) as unknown as React.ForwardRefExoticComponent<TabsProps & React.RefAttributes<TabsElement>>

export const Tab = createComponent({
  tagName: 'lzt-tab',
  elementClass: TabElement,
  react: React
}) as unknown as React.ForwardRefExoticComponent<TabProps & React.RefAttributes<TabElement>>

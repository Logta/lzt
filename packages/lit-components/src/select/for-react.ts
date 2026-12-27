import React from 'react'
import { createComponent } from '@lit/react'
import { LztSelect, type LztOptionData } from './select.js'

type LztSelectEvent = Event & { currentTarget: LztSelect }

export interface LztSelectProps extends Omit<React.HTMLAttributes<LztSelect>, 'onInput' | 'onChange'> {
  name?: string
  label?: string
  help?: string
  error?: string
  invalid?: boolean
  required?: boolean
  disabled?: boolean
  size?: 'sm' | 'md' | 'lg'
  value?: string
  placeholder?: string
  options?: LztOptionData[]
  open?: boolean
  onInput?: (event: LztSelectEvent) => void
  /** ネイティブの change と同じく、選んだときに呼ばれる */
  onChange?: (event: LztSelectEvent) => void
  /** 利用者の操作で一覧が開閉した後に呼ばれる */
  onOpenChange?: (event: CustomEvent<{ open: boolean }> & { currentTarget: LztSelect }) => void
}

const LztSelectReactBase = createComponent({
  tagName: 'lzt-select',
  elementClass: LztSelect,
  react: React,
  events: {
    onInput: 'input',
    onChange: 'change',
    onOpenChange: 'openchange'
  }
})

// Type assertion to give the events the type of the element
export const LztSelectReact = LztSelectReactBase as unknown as React.ForwardRefExoticComponent<
  LztSelectProps & React.RefAttributes<LztSelect>
>

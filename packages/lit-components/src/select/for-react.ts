import React from 'react'
import { createComponent } from '@lit/react'
import { Select as SelectElement, type OptionData } from './select.js'

type SelectEvent = Event & { currentTarget: SelectElement }

export interface SelectProps extends Omit<React.HTMLAttributes<SelectElement>, 'onInput' | 'onChange'> {
  name?: string
  /** フォームの id。部品をフォームの外に置くときに使う */
  form?: string
  label?: string
  help?: string
  error?: string
  invalid?: boolean
  required?: boolean
  disabled?: boolean
  size?: 'sm' | 'md' | 'lg'
  value?: string
  placeholder?: string
  options?: OptionData[]
  open?: boolean
  onInput?: (event: SelectEvent) => void
  /** ネイティブの change と同じく、選んだときに呼ばれる */
  onChange?: (event: SelectEvent) => void
  /** 利用者の操作で一覧が開閉した後に呼ばれる */
  onOpenChange?: (event: CustomEvent<{ open: boolean }> & { currentTarget: SelectElement }) => void
}

const SelectBase = createComponent({
  tagName: 'lzt-select',
  elementClass: SelectElement,
  react: React,
  events: {
    onInput: 'input',
    onChange: 'change',
    onOpenChange: 'openchange'
  }
})

// Type assertion to give the events the type of the element
export const Select = SelectBase as unknown as React.ForwardRefExoticComponent<
  SelectProps & React.RefAttributes<SelectElement>
>

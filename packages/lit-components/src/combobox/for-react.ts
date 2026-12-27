import React from 'react'
import { createComponent } from '@lit/react'
import { Combobox as ComboboxElement, type OptionData } from './combobox.js'

type ComboboxEvent = Event & { currentTarget: ComboboxElement }

export interface ComboboxProps extends Omit<React.HTMLAttributes<ComboboxElement>, 'onInput' | 'onChange'> {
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
  readOnly?: boolean
  onInput?: (event: ComboboxEvent) => void
  /** ネイティブの change と同じく、選んだときと、文字を消して欄を離れたときに呼ばれる */
  onChange?: (event: ComboboxEvent) => void
  /** 利用者の操作で一覧が開閉した後に呼ばれる */
  onOpenChange?: (event: CustomEvent<{ open: boolean }> & { currentTarget: ComboboxElement }) => void
}

const ComboboxBase = createComponent({
  tagName: 'lzt-combobox',
  elementClass: ComboboxElement,
  react: React,
  events: {
    onInput: 'input',
    onChange: 'change',
    onOpenChange: 'openchange'
  }
})

// Type assertion to give the events the type of the element
export const Combobox = ComboboxBase as unknown as React.ForwardRefExoticComponent<
  ComboboxProps & React.RefAttributes<ComboboxElement>
>

import React from 'react'
import { createComponent } from '@lit/react'
import { LztCombobox, type LztOptionData } from './combobox.js'

type LztComboboxEvent = Event & { currentTarget: LztCombobox }

export interface LztComboboxProps extends Omit<React.HTMLAttributes<LztCombobox>, 'onInput' | 'onChange'> {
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
  readOnly?: boolean
  onInput?: (event: LztComboboxEvent) => void
  /** ネイティブの change と同じく、選んだときと、文字を消して欄を離れたときに呼ばれる */
  onChange?: (event: LztComboboxEvent) => void
  /** 利用者の操作で一覧が開閉した後に呼ばれる */
  onOpenChange?: (event: CustomEvent<{ open: boolean }> & { currentTarget: LztCombobox }) => void
}

const LztComboboxReactBase = createComponent({
  tagName: 'lzt-combobox',
  elementClass: LztCombobox,
  react: React,
  events: {
    onInput: 'input',
    onChange: 'change',
    onOpenChange: 'openchange'
  }
})

// Type assertion to give the events the type of the element
export const LztComboboxReact = LztComboboxReactBase as unknown as React.ForwardRefExoticComponent<
  LztComboboxProps & React.RefAttributes<LztCombobox>
>

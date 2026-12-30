import React from 'react'
import { createComponent } from '@lit/react'
import { Checkbox as CheckboxElement } from './checkbox.js'

type CheckboxEvent = Event & { currentTarget: CheckboxElement }

export interface CheckboxProps extends Omit<React.HTMLAttributes<CheckboxElement>, 'onInput' | 'onChange'> {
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
  checked?: boolean
  indeterminate?: boolean
  value?: string
  onInput?: (event: CheckboxEvent) => void
  /** ネイティブの change と同じく、値が確定したときに呼ばれる。React の onChange のように入力のたびではない */
  onChange?: (event: CheckboxEvent) => void
}

const CheckboxBase = createComponent({
  tagName: 'lzt-checkbox',
  elementClass: CheckboxElement,
  react: React,
  events: {
    onInput: 'input',
    onChange: 'change'
  }
})

// Type assertion to give the events the type of the element
export const Checkbox = CheckboxBase as unknown as React.ForwardRefExoticComponent<
  CheckboxProps & React.RefAttributes<CheckboxElement>
>

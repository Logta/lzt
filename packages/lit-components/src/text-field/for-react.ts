import React from 'react'
import { createComponent } from '@lit/react'
import { TextField as TextFieldElement, type TextFieldType } from './text-field.js'

type TextFieldEvent = Event & { currentTarget: TextFieldElement }

export interface TextFieldProps extends Omit<React.HTMLAttributes<TextFieldElement>, 'onInput' | 'onChange'> {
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
  readOnly?: boolean
  minLength?: number
  maxLength?: number
  autocomplete?: string
  type?: TextFieldType
  min?: string | number
  max?: string | number
  step?: string | number
  pattern?: string
  onInput?: (event: TextFieldEvent) => void
  /** ネイティブの change と同じく、値が確定したときに呼ばれる。React の onChange のように入力のたびではない */
  onChange?: (event: TextFieldEvent) => void
}

const TextFieldBase = createComponent({
  tagName: 'lzt-text-field',
  elementClass: TextFieldElement,
  react: React,
  events: {
    onInput: 'input',
    onChange: 'change'
  }
})

// Type assertion to give the events the type of the element
export const TextField = TextFieldBase as unknown as React.ForwardRefExoticComponent<
  TextFieldProps & React.RefAttributes<TextFieldElement>
>

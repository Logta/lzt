import React from 'react'
import { createComponent } from '@lit/react'
import { Textarea as TextareaElement } from './textarea.js'

type TextareaEvent = Event & { currentTarget: TextareaElement }

export interface TextareaProps extends Omit<React.HTMLAttributes<TextareaElement>, 'onInput' | 'onChange'> {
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
  rows?: number
  onInput?: (event: TextareaEvent) => void
  /** ネイティブの change と同じく、値が確定したときに呼ばれる。React の onChange のように入力のたびではない */
  onChange?: (event: TextareaEvent) => void
}

const TextareaBase = createComponent({
  tagName: 'lzt-textarea',
  elementClass: TextareaElement,
  react: React,
  events: {
    onInput: 'input',
    onChange: 'change'
  }
})

// Type assertion to give the events the type of the element
export const Textarea = TextareaBase as unknown as React.ForwardRefExoticComponent<
  TextareaProps & React.RefAttributes<TextareaElement>
>

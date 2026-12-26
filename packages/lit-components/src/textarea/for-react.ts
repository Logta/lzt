import React from 'react'
import { createComponent } from '@lit/react'
import { LztTextarea } from './textarea.js'

type LztTextareaEvent = Event & { currentTarget: LztTextarea }

export interface LztTextareaProps extends Omit<React.HTMLAttributes<LztTextarea>, 'onInput' | 'onChange'> {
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
  readOnly?: boolean
  minLength?: number
  maxLength?: number
  autocomplete?: string
  rows?: number
  onInput?: (event: LztTextareaEvent) => void
  /** ネイティブの change と同じく、値が確定したときに呼ばれる。React の onChange のように入力のたびではない */
  onChange?: (event: LztTextareaEvent) => void
}

const LztTextareaReactBase = createComponent({
  tagName: 'lzt-textarea',
  elementClass: LztTextarea,
  react: React,
  events: {
    onInput: 'input',
    onChange: 'change'
  }
})

// Type assertion to give the events the type of the element
export const LztTextareaReact = LztTextareaReactBase as unknown as React.ForwardRefExoticComponent<
  LztTextareaProps & React.RefAttributes<LztTextarea>
>

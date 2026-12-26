import React from 'react'
import { createComponent } from '@lit/react'
import { LztTextField, type LztTextFieldType } from './text-field.js'

type LztTextFieldEvent = Event & { currentTarget: LztTextField }

export interface LztTextFieldProps extends Omit<React.HTMLAttributes<LztTextField>, 'onInput' | 'onChange'> {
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
  type?: LztTextFieldType
  min?: string | number
  max?: string | number
  step?: string | number
  pattern?: string
  onInput?: (event: LztTextFieldEvent) => void
  /** ネイティブの change と同じく、値が確定したときに呼ばれる。React の onChange のように入力のたびではない */
  onChange?: (event: LztTextFieldEvent) => void
}

const LztTextFieldReactBase = createComponent({
  tagName: 'lzt-text-field',
  elementClass: LztTextField,
  react: React,
  events: {
    onInput: 'input',
    onChange: 'change'
  }
})

// Type assertion to give the events the type of the element
export const LztTextFieldReact = LztTextFieldReactBase as unknown as React.ForwardRefExoticComponent<
  LztTextFieldProps & React.RefAttributes<LztTextField>
>

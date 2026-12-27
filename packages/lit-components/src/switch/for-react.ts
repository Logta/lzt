import React from 'react'
import { createComponent } from '@lit/react'
import { Switch as SwitchElement } from './switch.js'

type SwitchEvent = Event & { currentTarget: SwitchElement }

export interface SwitchProps extends Omit<React.HTMLAttributes<SwitchElement>, 'onInput' | 'onChange'> {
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
  value?: string
  onInput?: (event: SwitchEvent) => void
  /** ネイティブの change と同じく、値が確定したときに呼ばれる。React の onChange のように入力のたびではない */
  onChange?: (event: SwitchEvent) => void
}

const SwitchBase = createComponent({
  tagName: 'lzt-switch',
  elementClass: SwitchElement,
  react: React,
  events: {
    onInput: 'input',
    onChange: 'change'
  }
})

// Type assertion to give the events the type of the element
export const Switch = SwitchBase as unknown as React.ForwardRefExoticComponent<
  SwitchProps & React.RefAttributes<SwitchElement>
>

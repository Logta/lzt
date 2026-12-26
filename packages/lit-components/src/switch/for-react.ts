import React from 'react'
import { createComponent } from '@lit/react'
import { LztSwitch } from './switch.js'

type LztSwitchEvent = Event & { currentTarget: LztSwitch }

export interface LztSwitchProps extends Omit<React.HTMLAttributes<LztSwitch>, 'onInput' | 'onChange'> {
  name?: string
  label?: string
  help?: string
  error?: string
  invalid?: boolean
  required?: boolean
  disabled?: boolean
  size?: 'sm' | 'md' | 'lg'
  checked?: boolean
  value?: string
  onInput?: (event: LztSwitchEvent) => void
  /** ネイティブの change と同じく、値が確定したときに呼ばれる。React の onChange のように入力のたびではない */
  onChange?: (event: LztSwitchEvent) => void
}

const LztSwitchReactBase = createComponent({
  tagName: 'lzt-switch',
  elementClass: LztSwitch,
  react: React,
  events: {
    onInput: 'input',
    onChange: 'change'
  }
})

// Type assertion to give the events the type of the element
export const LztSwitchReact = LztSwitchReactBase as unknown as React.ForwardRefExoticComponent<
  LztSwitchProps & React.RefAttributes<LztSwitch>
>

import React from 'react'
import { createComponent } from '@lit/react'
import { Slider as SliderElement } from './slider.js'

type SliderEvent = Event & { currentTarget: SliderElement }

export interface SliderProps extends Omit<React.HTMLAttributes<SliderElement>, 'onInput' | 'onChange'> {
  name?: string
  /** フォームの id。部品をフォームの外に置くときに使う */
  form?: string
  label?: string
  help?: string
  error?: string
  invalid?: boolean
  disabled?: boolean
  size?: 'sm' | 'md' | 'lg'
  value?: string | number
  min?: string | number
  max?: string | number
  step?: string | number
  /** 見せる値の書式。読み上げにも使う */
  format?: (value: number) => string
  /** 動かしている間、値が変わるたびに呼ばれる */
  onInput?: (event: SliderEvent) => void
  /** ネイティブの change と同じく、値が確定したときに呼ばれる。React の onChange のように動かすたびではない */
  onChange?: (event: SliderEvent) => void
}

const SliderBase = createComponent({
  tagName: 'lzt-slider',
  elementClass: SliderElement,
  react: React,
  events: {
    onInput: 'input',
    onChange: 'change'
  }
})

// Type assertion to give the events the type of the element
export const Slider = SliderBase as unknown as React.ForwardRefExoticComponent<
  SliderProps & React.RefAttributes<SliderElement>
>

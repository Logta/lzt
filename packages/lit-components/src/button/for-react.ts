import React from 'react'
import { createComponent } from '@lit/react'
import { Button as ButtonElement } from './button.js'

export interface ButtonProps extends React.HTMLAttributes<ButtonElement> {
  variant?: ButtonElement['variant']
  tone?: ButtonElement['tone']
  size?: ButtonElement['size']
  disabled?: boolean
  loading?: boolean
  type?: ButtonElement['type']
  /** 送信・リセットするフォームの id。ボタンをフォームの外に置くときに使う */
  form?: string
  /** @deprecated 文言は子要素に書く */
  label?: string
  /** @deprecated `onClick` を使う */
  onButtonClick?: (event: CustomEvent) => void
}

const ButtonBase = createComponent({
  tagName: 'lzt-button',
  elementClass: ButtonElement,
  react: React,
  events: {
    onButtonClick: 'button-click'
  }
})

// Type assertion to override @lit/react's Event type with CustomEvent
export const Button = ButtonBase as unknown as React.ForwardRefExoticComponent<
  ButtonProps & React.RefAttributes<ButtonElement>
>

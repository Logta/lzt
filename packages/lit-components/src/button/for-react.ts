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
}

export const Button = createComponent({
  tagName: 'lzt-button',
  elementClass: ButtonElement,
  react: React
}) as unknown as React.ForwardRefExoticComponent<ButtonProps & React.RefAttributes<ButtonElement>>

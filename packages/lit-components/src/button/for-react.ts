import React from 'react'
import { createComponent } from '@lit/react'
import { Button as ButtonElement } from './button.js'

export interface ButtonProps {
  variant?: ButtonElement['variant']
  tone?: ButtonElement['tone']
  size?: ButtonElement['size']
  disabled?: boolean
  loading?: boolean
  type?: ButtonElement['type']
  onClick?: React.MouseEventHandler<ButtonElement>
  /** @deprecated 文言は子要素に書く */
  label?: string
  /** @deprecated `onClick` を使う */
  onButtonClick?: (event: CustomEvent) => void
  children?: React.ReactNode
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
export const Button = ButtonBase as React.ForwardRefExoticComponent<
  ButtonProps & React.RefAttributes<ButtonElement>
>

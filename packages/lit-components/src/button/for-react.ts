import React from 'react'
import { createComponent } from '@lit/react'
import { LztButton } from './button.js'

export interface LztButtonProps {
  variant?: LztButton['variant']
  tone?: LztButton['tone']
  size?: LztButton['size']
  disabled?: boolean
  loading?: boolean
  type?: LztButton['type']
  onClick?: React.MouseEventHandler<LztButton>
  /** @deprecated 文言は子要素に書く */
  label?: string
  /** @deprecated `onClick` を使う */
  onButtonClick?: (event: CustomEvent) => void
  children?: React.ReactNode
}

const LztButtonReactBase = createComponent({
  tagName: 'lzt-button',
  elementClass: LztButton,
  react: React,
  events: {
    onButtonClick: 'button-click'
  }
})

// Type assertion to override @lit/react's Event type with CustomEvent
export const LztButtonReact = LztButtonReactBase as React.ForwardRefExoticComponent<
  LztButtonProps & React.RefAttributes<LztButton>
>

import React from 'react'
import { createComponent } from '@lit/react'
import { Dropdown as DropdownElement, DropdownItem as DropdownItemElement } from './dropdown.js'

export interface DropdownProps {
  label?: string
  value?: string
  options?: Array<{ label: string; value: string }>
  onChange?: (event: CustomEvent) => void
  children?: React.ReactNode
}

export interface DropdownItemProps {
  value: string
  selected?: boolean
  children?: React.ReactNode
}

const DropdownBase = createComponent({
  tagName: 'lzt-dropdown',
  elementClass: DropdownElement,
  react: React,
  events: {
    onChange: 'change'
  }
})

// Type assertion to override @lit/react's Event type with CustomEvent
/** @deprecated `Select` を使う */
export const Dropdown = DropdownBase as React.ForwardRefExoticComponent<
  DropdownProps & React.RefAttributes<DropdownElement>
>

/** @deprecated `Option` を使う */
export const DropdownItem = createComponent({
  tagName: 'lzt-dropdown-item',
  elementClass: DropdownItemElement,
  react: React
}) as unknown as React.ForwardRefExoticComponent<
  DropdownItemProps & React.RefAttributes<DropdownItemElement>
>

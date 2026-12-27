import React from 'react'
import { createComponent } from '@lit/react'
import { Option as OptionElement } from './option.js'

export interface OptionProps extends React.HTMLAttributes<OptionElement> {
  value?: string
  disabled?: boolean
}

export const Option = createComponent({
  tagName: 'lzt-option',
  elementClass: OptionElement,
  react: React
}) as unknown as React.ForwardRefExoticComponent<OptionProps & React.RefAttributes<OptionElement>>

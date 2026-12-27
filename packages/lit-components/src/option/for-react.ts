import React from 'react'
import { createComponent } from '@lit/react'
import { LztOption } from './option.js'

export interface LztOptionProps extends React.HTMLAttributes<LztOption> {
  value?: string
  disabled?: boolean
}

export const LztOptionReact = createComponent({
  tagName: 'lzt-option',
  elementClass: LztOption,
  react: React
}) as unknown as React.ForwardRefExoticComponent<LztOptionProps & React.RefAttributes<LztOption>>

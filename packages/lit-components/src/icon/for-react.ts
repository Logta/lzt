import React from 'react'
import { createComponent } from '@lit/react'
import { Icon as IconElement } from './icon.js'

export interface IconProps extends React.HTMLAttributes<IconElement> {
  name?: IconElement['name']
  label?: string
}

export const Icon = createComponent({
  tagName: 'lzt-icon',
  elementClass: IconElement,
  react: React
}) as unknown as React.ForwardRefExoticComponent<IconProps & React.RefAttributes<IconElement>>

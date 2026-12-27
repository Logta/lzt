import React from 'react'
import { createComponent } from '@lit/react'
import { Badge as BadgeElement } from './badge.js'

export interface BadgeProps extends React.HTMLAttributes<BadgeElement> {
  tone?: BadgeElement['tone']
}

export const Badge = createComponent({
  tagName: 'lzt-badge',
  elementClass: BadgeElement,
  react: React
}) as unknown as React.ForwardRefExoticComponent<BadgeProps & React.RefAttributes<BadgeElement>>

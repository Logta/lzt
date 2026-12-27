import React from 'react'
import { createComponent } from '@lit/react'
import { Tooltip as TooltipElement } from './tooltip.js'

export type TooltipProps = React.HTMLAttributes<TooltipElement>

export const Tooltip = createComponent({
  tagName: 'lzt-tooltip',
  elementClass: TooltipElement,
  react: React
}) as unknown as React.ForwardRefExoticComponent<TooltipProps & React.RefAttributes<TooltipElement>>

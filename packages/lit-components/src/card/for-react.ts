import React from 'react'
import { createComponent } from '@lit/react'
import { Card as CardElement } from './card.js'

export interface CardProps extends React.HTMLAttributes<CardElement> {
  padding?: CardElement['padding']
}

export const Card = createComponent({
  tagName: 'lzt-card',
  elementClass: CardElement,
  react: React
}) as unknown as React.ForwardRefExoticComponent<CardProps & React.RefAttributes<CardElement>>

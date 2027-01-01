import React from 'react'
import { createComponent } from '@lit/react'
import { Split as SplitElement, type SplitOrientation } from './split.js'

type SplitEvent = Event & { currentTarget: SplitElement }

export interface SplitProps extends Omit<React.HTMLAttributes<SplitElement>, 'onInput' | 'onChange'> {
  label?: string
  orientation?: SplitOrientation
  value?: number
  min?: number
  max?: number
  /** 境目を動かしている間に呼ばれる。値は `event.currentTarget.value`。中の部品のものも届くので、`event.target === event.currentTarget` で見分ける */
  onInput?: (event: SplitEvent) => void
  /** 動かし終えると呼ばれる。中の部品のものも届く */
  onChange?: (event: SplitEvent) => void
}

export const Split = createComponent({
  tagName: 'lzt-split',
  elementClass: SplitElement,
  react: React,
  events: {
    onInput: 'input',
    onChange: 'change'
  }
}) as unknown as React.ForwardRefExoticComponent<SplitProps & React.RefAttributes<SplitElement>>

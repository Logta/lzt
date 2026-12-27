import React from 'react'
import { createComponent } from '@lit/react'
import { Dialog as DialogElement } from './dialog.js'

export interface DialogProps extends React.HTMLAttributes<DialogElement> {
  open?: boolean
  label?: string
  size?: DialogElement['size']
  closedBy?: DialogElement['closedBy']
  /** 利用者の操作で閉じた後に呼ばれる。中の部品の開閉でも呼ばれるので、`event.target` で見分ける */
  onOpenChange?: (event: CustomEvent<{ open: boolean }> & { currentTarget: DialogElement }) => void
}

const DialogBase = createComponent({
  tagName: 'lzt-dialog',
  elementClass: DialogElement,
  react: React,
  events: {
    onOpenChange: 'openchange'
  }
})

// Type assertion to give the event the type of the element
export const Dialog = DialogBase as unknown as React.ForwardRefExoticComponent<
  DialogProps & React.RefAttributes<DialogElement>
>

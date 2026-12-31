import { css, html, unsafeCSS } from 'lit'
import { customElement, property } from 'lit/decorators.js'
import { BaseElement } from '../utils/base-element.js'
import cardStyles from './card.css?inline'

export type CardPadding = 'none' | 'sm' | 'md' | 'lg'

const paddings: readonly unknown[] = ['none', 'sm', 'md', 'lg'] satisfies CardPadding[]

/** Hides the header or footer around a slot that has nothing in it. */
const toggle = ({ currentTarget }: Event) => {
  const slot = currentTarget as HTMLSlotElement
  slot.parentElement!.hidden = slot.assignedElements().length === 0
}

/** 関係のある内容を、1つのまとまりに見せる面。 */
@customElement('lzt-card')
export class Card extends BaseElement {
  static override styles = [
    ...BaseElement.styles,
    css`
      ${unsafeCSS(cardStyles)}
    `
  ]

  /** 本文の内側の余白。`none` は、画像や表を端まで見せるときに使う */
  @property()
  padding: CardPadding = 'md'

  override render() {
    return html`
      <div id="card" class=${paddings.includes(this.padding) ? this.padding : 'md'}>
        <header hidden><slot name="header" @slotchange=${toggle}></slot></header>
        <div id="body"><slot></slot></div>
        <footer hidden><slot name="footer" @slotchange=${toggle}></slot></footer>
      </div>
    `
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'lzt-card': Card
  }
}

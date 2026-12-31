import { css, html, unsafeCSS } from 'lit'
import { customElement, property } from 'lit/decorators.js'
import { BaseElement } from '../utils/base-element.js'
import badgeStyles from './badge.css?inline'

export type BadgeTone = 'neutral' | 'accent' | 'danger' | 'success' | 'warning'

const tones: readonly unknown[] = ['neutral', 'accent', 'danger', 'success', 'warning'] satisfies BadgeTone[]

/** 状態や分類を示す、短い文字。色だけでは伝わらないので、必ず文字を入れる。 */
@customElement('lzt-badge')
export class Badge extends BaseElement {
  static override styles = [
    ...BaseElement.styles,
    css`
      ${unsafeCSS(badgeStyles)}
    `
  ]

  @property()
  tone: BadgeTone = 'neutral'

  override render() {
    return html`<span class=${tones.includes(this.tone) ? this.tone : 'neutral'}
      ><slot name="prefix"></slot><slot></slot
    ></span>`
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'lzt-badge': Badge
  }
}

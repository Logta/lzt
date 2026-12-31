import { nothing } from 'lit'
import { customElement, property } from 'lit/decorators.js'
import { BaseElement } from '../utils/base-element.js'

/** `lzt-select` の選択肢。文言は中身に書く。表示は親の部品が受け持つ */
@customElement('lzt-option')
export class Option extends BaseElement {
  // Reflected, so that the parent sees every change as a mutation
  /** フォームで送る値。指定しなければ、文言が値になる */
  @property({ reflect: true })
  value?: string

  @property({ type: Boolean, reflect: true })
  disabled = false

  override render() {
    return nothing
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'lzt-option': Option
  }
}

import { css, html, nothing, unsafeCSS } from 'lit'
import { customElement, property } from 'lit/decorators.js'
import { TextControlElement } from '../utils/form-control.js'
import styles from './textarea.css?inline'

@customElement('lzt-textarea')
export class Textarea extends TextControlElement {
  static override styles = [
    ...TextControlElement.styles,
    css`
      ${unsafeCSS(styles)}
    `
  ]

  /** 見える行数 */
  @property({ type: Number })
  rows = 3

  protected renderControl() {
    const { label, describedBy, invalid } = this.controlState
    return html`
      <textarea
        id="control"
        class="box ${this.sizeClass} ${this.isInvalid ? 'invalid' : ''}"
        rows="${this.rows || 3}"
        placeholder="${this.placeholder || nothing}"
        minlength="${this.minLength ?? nothing}"
        maxlength="${this.maxLength ?? nothing}"
        autocomplete="${this.autocomplete ?? nothing}"
        inputmode="${this.hostInputMode ?? nothing}"
        ?readonly="${this.readOnly}"
        ?required="${this.required}"
        ?disabled="${this.isDisabled}"
        aria-label="${label}"
        aria-describedby="${describedBy}"
        aria-invalid="${invalid}"
        @input="${this.handleInput}"
        @change="${this.handleChange}"
      ></textarea>
    `
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'lzt-textarea': Textarea
  }
}

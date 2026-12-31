import { css, html, nothing, unsafeCSS } from 'lit'
import { customElement, property } from 'lit/decorators.js'
import { TextControlElement } from '../utils/form-control.js'
import styles from './text-field.css?inline'

export type TextFieldType = 'text' | 'email' | 'password' | 'search' | 'tel' | 'url' | 'number'
const types: readonly string[] = [
  'text',
  'email',
  'password',
  'search',
  'tel',
  'url',
  'number'
] satisfies TextFieldType[]

@customElement('lzt-text-field')
export class TextField extends TextControlElement {
  static override styles = [
    ...TextControlElement.styles,
    css`
      ${unsafeCSS(styles)}
    `
  ]

  @property()
  type: TextFieldType = 'text'

  @property()
  min?: string | number

  @property()
  max?: string | number

  @property()
  step?: string | number

  @property()
  pattern?: string

  constructor() {
    super()
    // On the host, so that a keydown listener of the app can cancel it
    this.addEventListener('keydown', this.submitOnEnter)
  }

  protected renderControl() {
    const { label, describedBy, invalid } = this.controlState
    return html`
      <div class="box ${this.sizeClass} ${this.isInvalid ? 'invalid' : ''}">
        <slot name="prefix"></slot>
        <input
          id="control"
          type="${types.includes(this.type) ? this.type : 'text'}"
          placeholder="${this.placeholder || nothing}"
          min="${this.min ?? nothing}"
          max="${this.max ?? nothing}"
          step="${this.step ?? nothing}"
          minlength="${this.minLength ?? nothing}"
          maxlength="${this.maxLength ?? nothing}"
          pattern="${this.pattern ?? nothing}"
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
        />
        <slot name="suffix"></slot>
      </div>
    `
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'lzt-text-field': TextField
  }
}

import { css, html, nothing, unsafeCSS } from 'lit'
import { customElement, property } from 'lit/decorators.js'
import { TextControlElement } from '../utils/form-control.js'
import styles from './text-field.css?inline'

export type LztTextFieldType = 'text' | 'email' | 'password' | 'search' | 'tel' | 'url' | 'number'
const types: readonly string[] = ['text', 'email', 'password', 'search', 'tel', 'url', 'number'] satisfies LztTextFieldType[]

@customElement('lzt-text-field')
export class LztTextField extends TextControlElement {
  static styles = [...TextControlElement.styles, css`${unsafeCSS(styles)}`]

  @property()
  type: LztTextFieldType = 'text'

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
    this.addEventListener('keydown', this.handleKeydown)
  }

  // Enter in a shadow root does not submit the form outside
  private handleKeydown = (event: KeyboardEvent) => {
    // Safari has isComposing false for the Enter that ends a conversion, but keyCode 229
    if (event.isComposing || event.keyCode === 229) return
    if (event.key !== 'Enter' || event.ctrlKey || event.altKey || event.metaKey) return
    // Not for a key pressed on something focusable in a slot
    if (event.composedPath()[0] !== this.control) return
    setTimeout(() => {
      if (event.defaultPrevented) return
      this.handleChange()
      this.submit()
    })
  }

  // Like a native input: through the submit button, which does nothing while it is disabled
  private submit() {
    const form = this.form
    if (!form) return
    const button = [...form.elements].find(element => (element as HTMLButtonElement).type === 'submit')
    if (button) (button as HTMLElement).click()
    else form.requestSubmit()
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
        >
        <slot name="suffix"></slot>
      </div>
    `
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'lzt-text-field': LztTextField
  }
}

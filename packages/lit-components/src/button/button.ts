import { html, css, unsafeCSS, type PropertyValues } from 'lit'
import { customElement, property, state } from 'lit/decorators.js'
import { BaseElement } from '../utils/base-element.js'
import buttonStyles from './button.css?inline'

@customElement('lzt-button')
export class LztButton extends BaseElement {
  static styles = [
    ...BaseElement.styles,
    css`${unsafeCSS(buttonStyles)}`,
    css`
      :host {
        display: inline-block;
      }
    `
  ]

  // The inner button lives in the shadow root, so the host has to take part in the form itself
  static formAssociated = true

  private internals = this.attachInternals()

  @property({ type: String })
  label = 'Button'

  @property({ type: String })
  variant: 'default' | 'primary' | 'secondary' | 'success' | 'danger' = 'default'

  @property({ type: String })
  size: 'small' | 'medium' | 'large' = 'medium'

  @property({ type: Boolean })
  disabled = false

  @property({ type: String })
  type: 'button' | 'submit' | 'reset' = 'button'

  // Set by the browser for <fieldset disabled>
  @state()
  private formDisabled = false

  constructor() {
    super()
    // On the host, so that click() on the element works like it does on a native button
    this.addEventListener('click', this.submitOrReset)
  }

  formDisabledCallback(disabled: boolean) {
    this.formDisabled = disabled
  }

  // A leftover disabled attribute keeps a form-associated element disabled, so keep it in step.
  // Not reflect: true, which writes during rendering and loses the formDisabledCallback update.
  protected willUpdate(changed: PropertyValues<this>) {
    if (changed.has('disabled')) this.toggleAttribute('disabled', !!this.disabled)
  }

  private get isDisabled() {
    return this.disabled || this.formDisabled
  }

  private submitOrReset = (e: MouseEvent) => {
    const form = this.internals.form
    if (!form || this.type === 'button') return

    // A native button acts only after the whole dispatch, so that any listener can cancel it
    setTimeout(() => {
      if (e.defaultPrevented || this.isDisabled) return
      if (this.type === 'submit') form.requestSubmit()
      else if (this.type === 'reset') form.reset()
    })
  }

  private handleClick(e: MouseEvent) {
    if (this.isDisabled) {
      e.preventDefault()
      e.stopPropagation()
      return
    }

    this.dispatchEvent(
      new CustomEvent('button-click', {
        detail: { originalEvent: e },
        bubbles: true,
        composed: true
      })
    )
  }

  private getButtonClasses(): string {
    return `${this.size} ${this.variant}`
  }

  render() {
    return html`
      <button
        class="${this.getButtonClasses()}"
        ?disabled="${this.isDisabled}"
        type="${this.type}"
        @click="${this.handleClick}"
      >
        <slot>${this.label}</slot>
      </button>
    `
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'lzt-button': LztButton
  }
}

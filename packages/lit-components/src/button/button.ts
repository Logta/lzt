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
    this.addEventListener('click', this.handleClick)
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

  private handleClick = (e: MouseEvent) => {
    if (this.isDisabled) {
      e.preventDefault()
      e.stopImmediatePropagation()
      return
    }

    if (this.isOutsideInnerButton(e)) return

    this.dispatchEvent(
      new CustomEvent('button-click', {
        detail: { originalEvent: e },
        bubbles: true,
        composed: true
      })
    )
    this.submitOrReset(e)
  }

  // A pointer click on the host's own area, e.g. its padding, is not on the visible button.
  // click() (detail 0) and labels (pointer elsewhere) also target the host, but do activate it.
  private isOutsideInnerButton(e: MouseEvent) {
    if (e.composedPath()[0] !== this || e.detail === 0) return false
    const { left, right, top, bottom } = this.getBoundingClientRect()
    return e.clientX >= left && e.clientX <= right && e.clientY >= top && e.clientY <= bottom
  }

  private submitOrReset(e: MouseEvent) {
    const form = this.internals.form
    if (!form || this.type === 'button') return

    // A native button acts only after the whole dispatch, so that any listener can cancel it
    setTimeout(() => {
      if (e.defaultPrevented || this.isDisabled) return
      if (this.type === 'submit') form.requestSubmit()
      else if (this.type === 'reset') form.reset()
    })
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

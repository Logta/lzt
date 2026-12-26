import { css, html, unsafeCSS } from 'lit'
import { customElement, property } from 'lit/decorators.js'
import { FormControlElement } from '../utils/form-control.js'
import styles from './switch.css?inline'

@customElement('lzt-switch')
export class LztSwitch extends FormControlElement {
  static styles = [...FormControlElement.styles, css`${unsafeCSS(styles)}`]

  private isChecked = false

  /** 入のときにフォームで送る値。ネイティブのチェックボックスと同じ */
  @property()
  value = 'on'

  /** 入か切か。属性は初期値で、リセットするとこの値に戻る */
  @property({ type: Boolean })
  get checked(): boolean {
    return this.isChecked
  }

  set checked(checked: boolean) {
    this.isChecked = !!checked
    this.syncValue()
  }

  constructor() {
    super()
    this.addEventListener('click', this.handleHostClick)
  }

  // click() on the element and a click on an outer label reach the host, not the native control
  private handleHostClick = (event: MouseEvent) => {
    if (event.composedPath()[0] !== this || this.isBesideControl(event)) return
    setTimeout(() => {
      if (event.defaultPrevented) return
      const control = this.control
      // The app has already seen this click
      control?.addEventListener('click', click => click.stopPropagation(), { once: true })
      control?.click()
    })
  }

  // A pointer click on the host's own area, e.g. its padding. click() has detail 0, a label lies elsewhere.
  private isBesideControl({ detail, clientX, clientY }: MouseEvent) {
    const { left, right, top, bottom } = this.getBoundingClientRect()
    return detail !== 0 && clientX >= left && clientX <= right && clientY >= top && clientY <= bottom
  }

  protected get formValue() {
    return this.isChecked ? this.value ?? 'on' : null
  }

  protected get formState() {
    return this.isChecked ? 'on' : 'off'
  }

  protected restore(state: string) {
    this.checked = state === 'on'
  }

  protected resetValue() {
    this.checked = this.hasAttribute('checked')
  }

  protected readControl() {
    this.isChecked = (this.control as HTMLInputElement).checked
  }

  protected writeControl() {
    (this.control as HTMLInputElement).checked = this.isChecked
  }

  protected renderControl() {
    const { label, describedBy, invalid } = this.controlState
    return html`
      <div class="row ${this.sizeClass}">
        <input
          id="control"
          type="checkbox"
          role="switch"
          class="${this.sizeClass} ${this.isInvalid ? 'invalid' : ''}"
          ?required="${this.required}"
          ?disabled="${this.isDisabled}"
          aria-label="${label}"
          aria-describedby="${describedBy}"
          aria-invalid="${invalid}"
          @input="${this.handleInput}"
          @change="${this.handleChange}"
        >
        ${super.renderLabel()}
      </div>
    `
  }

  // The label is beside the switch, in renderControl()
  protected renderLabel() {
    return html``
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'lzt-switch': LztSwitch
  }
}

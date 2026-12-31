import { css, html, nothing, unsafeCSS, type PropertyValues } from 'lit'
import { customElement, property } from 'lit/decorators.js'
import { FormControlElement } from '../utils/form-control.js'
import styles from './slider.css?inline'

@customElement('lzt-slider')
export class Slider extends FormControlElement {
  static override styles = [
    ...FormControlElement.styles,
    css`
      ${unsafeCSS(styles)}
    `
  ]

  private currentValue = ''

  // What was asked for, until the next rendering: min and max may be set after the value
  private wantedValue = ''

  /** 今の値。属性は初期値で、リセットするとこの値に戻る。無ければ範囲の中央 */
  @property()
  get value(): string {
    return this.currentValue
  }

  set value(value: string | number) {
    this.wantedValue = this.currentValue = `${value ?? ''}`
    this.syncValue()
    this.requestUpdate()
  }

  @property()
  min: string | number = 0

  @property()
  max: string | number = 100

  @property()
  step: string | number = 1

  /** 見せる値の書式。読み上げにも使う。フォームの値は変わらない */
  @property({ attribute: false })
  format?: (value: number) => string

  protected override get showsRequired() {
    return false
  }

  protected get formValue() {
    return this.currentValue
  }

  protected get formState() {
    return this.currentValue
  }

  protected restore(state: string) {
    this.value = state
  }

  protected resetValue() {
    this.value = this.getAttribute('value') ?? ''
  }

  protected readControl() {
    this.wantedValue = this.control!.value
  }

  protected writeControl() {
    const control = this.control as HTMLInputElement
    if (control.value !== this.wantedValue) control.value = this.wantedValue
    // The native control keeps to the range and the steps
    this.currentValue = control.value
    this.showValue(control)
  }

  protected override updated(changed: PropertyValues<this>) {
    super.updated(changed)
    this.wantedValue = this.currentValue
  }

  // Written directly, because the value is known only after the native control has its range
  private showValue(control: HTMLInputElement) {
    const value = Number(this.currentValue)
    const min = Number(this.min)
    const max = Number(this.max)
    const text = this.format?.(value) ?? this.currentValue
    const suffix = [...this.querySelectorAll(':scope > [slot="suffix"]')]
      .map(element => element.textContent?.trim())
      .join('')
    this.renderRoot.querySelector('#number')!.textContent = text
    control.style.setProperty('--fill', `${max > min ? (value - min) / (max - min) : 0}`)
    if (text + suffix === this.currentValue) control.removeAttribute('aria-valuetext')
    else control.setAttribute('aria-valuetext', text + suffix)
  }

  // The shown value is hidden, because assistive technology gets it from the control
  protected override renderLabel() {
    return html`
      <div class="header">
        ${super.renderLabel()}
        <span id="value" aria-hidden="true"
          ><span id="number"></span><slot name="suffix" @slotchange="${this.slotChanged}"></slot
        ></span>
      </div>
    `
  }

  protected renderControl() {
    const { label, describedBy, invalid } = this.controlState
    return html`
      <input
        id="control"
        type="range"
        class="${this.sizeClass} ${this.isInvalid ? 'invalid' : ''}"
        min="${this.min ?? nothing}"
        max="${this.max ?? nothing}"
        step="${this.step ?? nothing}"
        ?disabled="${this.isDisabled}"
        aria-label="${label}"
        aria-describedby="${describedBy}"
        aria-invalid="${invalid}"
        @input="${this.handleInput}"
        @change="${this.handleChange}"
      />
    `
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'lzt-slider': Slider
  }
}

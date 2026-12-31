import { html } from 'lit'
import { property } from 'lit/decorators.js'
import { FormControlElement } from './form-control.js'

/** Base of the elements that are on or off: a native checkbox does the work, with its label beside it. */
export abstract class CheckedControlElement extends FormControlElement {
  private isChecked = false

  /** 入のとき(選んでいるとき)にフォームで送る値。ネイティブのチェックボックスと同じ */
  @property()
  value = 'on'

  /** 入か切か(選んでいるか)。属性は初期値で、リセットするとこの値に戻る */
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

  // As a click of the native control. Firefox does not take the host for a control, so a label around it would click it again
  override click() {
    if (this.control) this.control.click()
    else super.click()
  }

  // A click on an outer label reaches the host, not the native control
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

  // A pointer click on the host's own area, e.g. its padding. A label lies elsewhere, and its click can have detail 0.
  private isBesideControl({ detail, clientX, clientY }: MouseEvent) {
    const { left, right, top, bottom } = this.getBoundingClientRect()
    return detail !== 0 && clientX >= left && clientX <= right && clientY >= top && clientY <= bottom
  }

  protected get formValue() {
    return this.isChecked ? (this.value ?? 'on') : null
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
    ;(this.control as HTMLInputElement).checked = this.isChecked
  }

  // The label is beside the control, in renderControl()
  protected override renderLabel() {
    return html``
  }

  protected renderSideLabel() {
    return super.renderLabel()
  }
}

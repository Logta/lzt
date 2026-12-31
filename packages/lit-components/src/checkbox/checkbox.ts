import { css, html, unsafeCSS } from 'lit'
import { customElement, property } from 'lit/decorators.js'
import { CheckedControlElement } from '../utils/checked-control.js'
import styles from './checkbox.css?inline'

@customElement('lzt-checkbox')
export class Checkbox extends CheckedControlElement {
  static override styles = [
    ...CheckedControlElement.styles,
    css`
      ${unsafeCSS(styles)}
    `
  ]

  private isIndeterminate = false

  /**
   * 一部だけ選んでいることを、横線で見せる。`checked` より優先して見え、フォームで送る値は変わらない。
   * 利用者が押すと `false` になる。属性は初期値で、リセットするとこの値に戻る
   */
  @property({ type: Boolean })
  get indeterminate(): boolean {
    return this.isIndeterminate
  }

  set indeterminate(indeterminate: boolean) {
    this.isIndeterminate = !!indeterminate
    this.syncValue()
  }

  protected override resetValue() {
    this.indeterminate = this.hasAttribute('indeterminate')
    super.resetValue()
  }

  protected override readControl() {
    super.readControl()
    this.isIndeterminate = (this.control as HTMLInputElement).indeterminate
  }

  protected override writeControl() {
    super.writeControl()
    ;(this.control as HTMLInputElement).indeterminate = this.isIndeterminate
  }

  protected renderControl() {
    const { label, describedBy, invalid } = this.controlState
    return html`
      <div class="row ${this.sizeClass}">
        <input
          id="control"
          type="checkbox"
          class="${this.isInvalid ? 'invalid' : ''}"
          ?required="${this.required}"
          ?disabled="${this.isDisabled}"
          aria-label="${label}"
          aria-describedby="${describedBy}"
          aria-invalid="${invalid}"
          @input="${this.handleInput}"
          @change="${this.handleChange}"
        />
        ${this.renderSideLabel()}
      </div>
    `
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'lzt-checkbox': Checkbox
  }
}

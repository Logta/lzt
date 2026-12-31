import { css, html, unsafeCSS } from 'lit'
import { customElement } from 'lit/decorators.js'
import { CheckedControlElement } from '../utils/checked-control.js'
import styles from './switch.css?inline'

@customElement('lzt-switch')
export class Switch extends CheckedControlElement {
  static override styles = [
    ...CheckedControlElement.styles,
    css`
      ${unsafeCSS(styles)}
    `
  ]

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
        />
        ${this.renderSideLabel()}
      </div>
    `
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'lzt-switch': Switch
  }
}

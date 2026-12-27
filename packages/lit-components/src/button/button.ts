import { html, css } from 'lit'
import { customElement, property } from 'lit/decorators.js'
import { BaseElement } from '../utils/base-element.js'

type ButtonVariant = 'default' | 'primary' | 'secondary' | 'success' | 'danger'
type ButtonSize = 'small' | 'medium' | 'large'

// クラス名は Tailwind がビルド時に検出できるよう、省略せずに書く
const baseClasses =
  'cursor-pointer rounded-md border border-transparent [font-family:inherit] font-medium leading-control ' +
  'transition-[background-color,scale] enabled:active:scale-95 ' +
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ' +
  'disabled:cursor-not-allowed disabled:opacity-50'

const sizeClasses: Record<ButtonSize, string> = {
  small: 'min-h-control-sm px-control-x-sm py-control-y-sm text-control-sm',
  medium: 'min-h-control-md px-control-x-md py-control-y-md text-control-md',
  large: 'min-h-control-lg px-control-x-lg py-control-y-lg text-control-lg'
}

const variantClasses: Record<ButtonVariant, string> = {
  default: 'bg-neutral text-on-neutral enabled:hover:bg-neutral-hover',
  primary: 'bg-primary text-on-primary enabled:hover:bg-primary-hover',
  secondary: 'bg-neutral-strong text-on-neutral-strong enabled:hover:bg-neutral-strong-hover',
  success: 'bg-success text-on-success enabled:hover:bg-success-hover',
  danger: 'bg-danger text-on-danger enabled:hover:bg-danger-hover'
}

@customElement('lzt-button')
export class LztButton extends BaseElement {
  static styles = [
    ...BaseElement.styles,
    css`
      :host {
        display: inline-block;
      }
    `
  ]

  @property({ type: String })
  label = 'Button'

  @property({ type: String })
  variant: ButtonVariant = 'default'

  @property({ type: String })
  size: ButtonSize = 'medium'

  @property({ type: Boolean })
  disabled = false

  @property({ type: String })
  type: 'button' | 'submit' | 'reset' = 'button'

  private handleClick(e: MouseEvent) {
    if (this.disabled) {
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
    // HTML の属性からは型に無い値も渡せるため、該当なしは空にする
    return `${baseClasses} ${sizeClasses[this.size] ?? ''} ${variantClasses[this.variant] ?? ''}`
  }

  render() {
    return html`
      <button
        class="${this.getButtonClasses()}"
        ?disabled="${this.disabled}"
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

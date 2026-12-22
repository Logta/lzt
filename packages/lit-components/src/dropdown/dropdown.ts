import { html, css, unsafeCSS } from 'lit'
import { customElement, property } from 'lit/decorators.js'
import * as menu from '@zag-js/menu'
import { BaseElement } from '../utils/base-element.js'
import { useMachine } from '../utils/use-machine.js'
import dropdownStyles from './dropdown.css?inline'

interface MenuOption {
  label: string
  value: string
}

interface MenuApi {
  getTriggerProps: () => Record<string, any>
  getContentProps: () => Record<string, any>
  getItemProps: (option: MenuOption) => Record<string, any>
}

@customElement('lzt-dropdown')
export class LztDropdown extends BaseElement {
  static styles = [
    ...BaseElement.styles,
    css`${unsafeCSS(dropdownStyles)}`,
    css`
      :host {
        display: inline-block;
        position: relative;
      }
    `
  ]

  @property({ type: String })
  label = 'Select...'

  @property({ type: String })
  value = ''

  @property({ type: Array })
  options: MenuOption[] = []

  // Items may be parsed after the first render (e.g. when the script is in <head>)
  private itemsObserver = new MutationObserver(() => this.requestUpdate())

  private service = useMachine(menu.machine, {
    context: {
      open: false,
    },
  })

  connectedCallback() {
    super.connectedCallback()
    document.addEventListener('click', this.handleOutsideClick)
    this.itemsObserver.observe(this, { childList: true, characterData: true, subtree: true })
  }

  disconnectedCallback() {
    super.disconnectedCallback()
    document.removeEventListener('click', this.handleOutsideClick)
    this.itemsObserver.disconnect()
  }

  // The options property takes precedence over child lzt-dropdown-item elements
  private getOptions(): MenuOption[] {
    if (this.options.length > 0) return this.options
    return (Array.from(this.children) as LztDropdownItem[]).map(item => ({
      label: item.textContent?.trim() || '',
      value: item.value
    }))
  }

  private handleOutsideClick = (e: MouseEvent) => {
    if (!this.contains(e.target as Node)) {
      this.service.context.set('open', false)
      this.requestUpdate()
    }
  }

  private connectApi(): MenuApi {
    const isOpen = this.service.context.get('open') || false

    return {
      getTriggerProps: () => ({
        'aria-haspopup': 'menu',
        'aria-expanded': isOpen,
        role: 'button',
        tabindex: 0,
      }),
      getContentProps: () => ({
        role: 'menu',
        hidden: !isOpen,
      }),
      getItemProps: (option: MenuOption) => ({
        role: 'menuitem',
        'data-value': option.value,
      }),
    }
  }

  private toggleDropdown() {
    const currentOpen = this.service.context.get('open') || false
    this.service.context.set('open', !currentOpen)
    this.requestUpdate()
  }

  private handleItemClick(option: MenuOption) {
    const previousValue = this.value
    this.value = option.value
    this.service.context.set('open', false)

    this.dispatchEvent(
      new CustomEvent('change', {
        detail: {
          value: this.value,
          previousValue,
          label: option.label
        },
        bubbles: true,
        composed: true
      })
    )

    this.requestUpdate()
  }

  render() {
    const api = this.connectApi()
    const triggerProps = api.getTriggerProps()
    const contentProps = api.getContentProps()
    const options = this.getOptions()
    const displayLabel = options.find(option => option.value === this.value)?.label || this.label
    const isOpen = this.service.context.get('open') || false

    return html`
      <div class="dropdown-container">
        <button
          class="dropdown-trigger ${isOpen ? 'open' : ''}"
          @click="${this.toggleDropdown}"
          aria-haspopup="${triggerProps['aria-haspopup']}"
          aria-expanded="${triggerProps['aria-expanded']}"
          role="${triggerProps.role}"
          tabindex="${triggerProps.tabindex}"
        >
          <span class="dropdown-trigger-label">${displayLabel}</span>
          <div class="dropdown-arrow ${isOpen ? 'open' : ''}"></div>
        </button>

        ${!contentProps.hidden ? html`
          <div
            class="dropdown-content"
            role="${contentProps.role}"
          >
            ${options.map(option => {
              const itemProps = api.getItemProps(option)
              const isSelected = this.value === option.value
              return html`
                <div
                  class="dropdown-item ${isSelected ? 'selected' : ''}"
                  role="${itemProps.role}"
                  data-value="${itemProps['data-value']}"
                  @click="${() => this.handleItemClick(option)}"
                >
                  ${option.label}
                </div>
              `
            })}
          </div>
        ` : ''}
      </div>
    `
  }
}

@customElement('lzt-dropdown-item')
export class LztDropdownItem extends BaseElement {
  static styles = [
    ...BaseElement.styles,
    css`${unsafeCSS(dropdownStyles)}`,
    css`
      :host {
        display: block;
      }
    `
  ]

  @property({ type: String })
  value = ''

  @property({ type: Boolean })
  selected = false

  render() {
    return html`
      <div class="dropdown-item ${this.selected ? 'selected' : ''}" role="option">
        <slot></slot>
      </div>
    `
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'lzt-dropdown': LztDropdown
    'lzt-dropdown-item': LztDropdownItem
  }
}

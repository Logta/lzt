import { html, css, unsafeCSS, type PropertyValues } from 'lit'
import { customElement, property, query, state } from 'lit/decorators.js'
import { BaseElement } from '../utils/base-element.js'
import { warnDeprecated } from '../utils/deprecation.js'
import dropdownStyles from './dropdown.css?inline'

interface MenuOption {
  label: string
  value: string
}

/** @deprecated `lzt-select` を使う */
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

  @state()
  private open = false

  @query('.dropdown-trigger')
  private trigger!: HTMLButtonElement

  connectedCallback() {
    super.connectedCallback()
    warnDeprecated('lzt-dropdown', 'lzt-dropdown', 'lzt-select')
    document.addEventListener('click', this.handleOutsideClick)
    this.itemsObserver.observe(this, { childList: true, characterData: true, subtree: true })
  }

  disconnectedCallback() {
    super.disconnectedCallback()
    document.removeEventListener('click', this.handleOutsideClick)
    this.itemsObserver.disconnect()
  }

  // The options property takes precedence over child lzt-dropdown-item elements.
  // Anything but a non-empty array is ignored: an attribute that is not JSON becomes null.
  private getOptions(): MenuOption[] {
    if (Array.isArray(this.options) && this.options.length > 0) return this.options
    return (Array.from(this.children) as LztDropdownItem[]).map(item => ({
      label: item.textContent?.trim() || '',
      value: item.value
    }))
  }

  private handleOutsideClick = (e: MouseEvent) => {
    if (!this.contains(e.target as Node)) {
      this.open = false
    }
  }

  private getOptionElements(): HTMLElement[] {
    return Array.from(this.renderRoot.querySelectorAll<HTMLElement>('[role="option"]'))
  }

  private async openDropdown(initialFocus: 'first' | 'last' = 'first') {
    this.open = true
    await this.updateComplete
    const elements = this.getOptionElements()
    const selected = elements.find(element => element.getAttribute('aria-selected') === 'true')
    const target = selected ?? elements[initialFocus === 'first' ? 0 : elements.length - 1]
    target?.focus()
  }

  private closeDropdown() {
    this.open = false
    this.trigger.focus()
  }

  private toggleDropdown() {
    if (this.open) {
      this.closeDropdown()
    } else {
      this.openDropdown()
    }
  }

  private handleKeydown(e: KeyboardEvent) {
    if (!this.open) {
      // Enter and Space open the list through the native button click
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
      e.preventDefault()
      this.openDropdown(e.key === 'ArrowDown' ? 'first' : 'last')
      return
    }

    if (e.key === 'Tab') {
      // Continue from the trigger, because the focused option is about to be removed
      this.closeDropdown()
      return
    }

    const elements = this.getOptionElements()
    const index = elements.indexOf(e.target as HTMLElement)
    switch (e.key) {
      case 'Escape':
        this.closeDropdown()
        break
      case 'ArrowDown':
        elements[Math.min(index + 1, elements.length - 1)]?.focus()
        break
      case 'ArrowUp':
        elements[Math.max(index - 1, 0)]?.focus()
        break
      case 'Home':
        elements[0]?.focus()
        break
      case 'End':
        elements[elements.length - 1]?.focus()
        break
      case 'Enter':
      case ' ':
        // On the trigger, leave it to the native button click
        if (index === -1) return
        elements[index].click()
        break
      default:
        return
    }
    e.preventDefault()
  }

  private handleItemClick(option: MenuOption) {
    const previousValue = this.value
    this.value = option.value
    this.closeDropdown()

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
  }

  render() {
    const options = this.getOptions()
    const displayLabel = options.find(option => option.value === this.value)?.label || this.label

    return html`
      <div class="dropdown-container" @keydown="${this.handleKeydown}">
        <button
          class="dropdown-trigger ${this.open ? 'open' : ''}"
          @click="${this.toggleDropdown}"
          aria-haspopup="listbox"
          aria-expanded="${this.open}"
        >
          <span class="dropdown-trigger-label">${displayLabel}</span>
          <div class="dropdown-arrow ${this.open ? 'open' : ''}"></div>
        </button>

        ${this.open ? html`
          <div
            class="dropdown-content"
            role="listbox"
            aria-label="${this.label}"
          >
            ${options.map(option => {
              const isSelected = this.value === option.value
              return html`
                <div
                  class="dropdown-item ${isSelected ? 'selected' : ''}"
                  role="option"
                  aria-selected="${isSelected}"
                  tabindex="-1"
                  data-value="${option.value}"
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

/** @deprecated `lzt-option` を使う */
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

  // value is not reflected to an attribute, so the parent's MutationObserver cannot see
  // property assignments (React wrapper, plain JS). Ask the parent to re-render instead.
  protected updated(changed: PropertyValues<this>) {
    if (changed.has('value')) this.closest('lzt-dropdown')?.requestUpdate()
  }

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

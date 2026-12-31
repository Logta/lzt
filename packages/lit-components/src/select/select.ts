import { css, html, unsafeCSS, type PropertyValues } from 'lit'
import { customElement } from 'lit/decorators.js'
import { ListControlElement, type OptionData } from '../utils/list-control.js'
import styles from './select.css?inline'

export type { OptionData } from '../utils/list-control.js'

const gap = 4

@customElement('lzt-select')
export class Select extends ListControlElement {
  static override styles = [
    ...ListControlElement.styles,
    css`
      ${unsafeCSS(styles)}
    `
  ]

  private typed = ''
  private typedTimer?: ReturnType<typeof setTimeout>

  // The place of the focused option, to go on from there when it is removed
  private focusedIndex = -1

  constructor() {
    super()
    this.addEventListener('click', this.handleLabelClick)
  }

  override disconnectedCallback() {
    super.disconnectedCallback()
    this.followControl(false)
  }

  private get list() {
    return this.renderRoot.querySelector<HTMLElement>('#list')!
  }

  private get optionElements() {
    return [...this.renderRoot.querySelectorAll<HTMLElement>('[role="option"]')]
  }

  private get activeIndex() {
    return this.optionElements.indexOf((this.renderRoot as ShadowRoot).activeElement as HTMLElement)
  }

  // A label clicks its button, which would open the list. A native select is only focused.
  private handleLabelClick = (event: MouseEvent) => {
    const path = event.composedPath() as Element[]
    const index = path.findIndex(element => element.id === 'label' && element.getRootNode() === this.renderRoot)
    if (index < 0 || path.slice(0, index).some(element => element.matches?.('a, button, input'))) return
    event.preventDefault()
    this.control?.focus()
  }

  protected override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed)
    this.focusedIndex = this.hasUpdated ? this.activeIndex : -1
  }

  protected override updated(changed: PropertyValues<this>) {
    super.updated(changed)
    this.syncList()
    if (this.open && this.focusedIndex >= 0 && this.activeIndex < 0) this.focusNear(this.focusedIndex)
  }

  private focusNear(index: number) {
    const last = this.optionElements.length - 1
    const target = this.optionElements[Math.min(index, last)]
    if (target) target.focus()
    else this.control?.focus()
  }

  private syncList() {
    const list = this.list
    if (!this.isConnected || list.matches(':popover-open') === this.open) return
    if (this.open) {
      // jsdom has no popovers, and apps test their screens there
      list.showPopover?.()
      this.followControl(true)
    } else {
      list.hidePopover()
      this.followControl(false)
    }
  }

  private setOpenByUser(open: boolean) {
    if (this.open === open) return
    this.open = open
    this.syncList()
    this.sendOpenChange()
  }

  private show(edge: 'first' | 'last' = 'first') {
    this.setOpenByUser(true)
    const enabled = this.items.flatMap((item, index) => (item.disabled ? [] : [index]))
    const selected = this.items.findIndex(item => item.value === this.value)
    const index = selected >= 0 ? selected : enabled[edge === 'first' ? 0 : enabled.length - 1]
    if (index !== undefined) this.optionElements[index]?.focus()
  }

  private hide() {
    this.setOpenByUser(false)
    this.control?.focus()
  }

  // The browser closes the list by itself for a click outside
  private handleToggle = (event: ToggleEvent) => {
    if (event.newState !== 'closed' || !this.open || this.list.matches(':popover-open')) return
    this.followControl(false)
    this.setOpenByUser(false)
    if (document.activeElement === document.body) this.control?.focus()
  }

  private handleClick = (event: Event) => {
    // popovertarget only keeps the click from closing the list first
    event.preventDefault()
    if (this.open) this.hide()
    else this.show()
  }

  private choose(item: OptionData) {
    if (item.disabled) return
    this.setByUser(item.value)
    this.hide()
    this.handleChange()
  }

  private handleControlKeydown = (event: KeyboardEvent) => {
    if (event.isComposing || event.keyCode === 229) return
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    event.preventDefault()
    this.show(event.key === 'ArrowDown' ? 'first' : 'last')
  }

  private handleListKeydown = (event: KeyboardEvent) => {
    // Safari has isComposing false for the Enter that ends a conversion, but keyCode 229
    if (event.isComposing || event.keyCode === 229) return
    const { key } = event
    const index = this.activeIndex
    if (key === 'Tab') {
      // Goes on from the button
      this.hide()
      return
    }
    if (key === 'Escape') this.hide()
    else if (key === 'ArrowDown') this.focusFrom(index + 1, 1)
    else if (key === 'ArrowUp') this.focusFrom(index - 1, -1)
    else if (key === 'Home') this.focusFrom(0, 1)
    else if (key === 'End') this.focusFrom(this.items.length - 1, -1)
    else if (key === 'Enter' || (key === ' ' && !this.typed)) {
      const item = this.items[index]
      if (item) this.choose(item)
    } else if (key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) this.focusTyped(key, index)
    else return
    event.preventDefault()
  }

  /** Focuses the first enabled option from the index on, in steps. */
  private focusFrom(index: number, step: 1 | -1) {
    while (this.items[index]?.disabled) index += step
    this.optionElements[index]?.focus()
  }

  private focusTyped(key: string, index: number) {
    clearTimeout(this.typedTimer)
    this.typedTimer = setTimeout(() => {
      this.typed = ''
    }, 500)
    this.typed += key.toLowerCase()
    // The same letter again goes through the options that start with it
    const first = this.typed.charAt(0)
    const repeated = Array.from(this.typed).every(letter => letter === first)
    const start = repeated ? index + 1 : Math.max(index, 0)
    const text = repeated ? first : this.typed
    const order = this.items.map((_, offset) => (start + offset) % this.items.length)
    const found = order.find(at => {
      const item = this.items[at]
      return item !== undefined && !item.disabled && item.label.toLowerCase().startsWith(text)
    })
    if (found !== undefined) this.optionElements[found]?.focus()
  }

  /** Without CSS anchor positioning, the place is computed here for as long as the list is open. */
  private followControl(follow: boolean) {
    removeEventListener('scroll', this.placeList, true)
    removeEventListener('resize', this.placeList)
    if (!follow || CSS.supports('position-area: bottom')) return
    addEventListener('scroll', this.placeList, true)
    addEventListener('resize', this.placeList)
    this.placeList()
  }

  private placeList = () => {
    const control = this.control!.getBoundingClientRect()
    const { style } = this.list
    style.setProperty('position-area', 'none')
    style.margin = '0'
    style.width = `${control.width}px`
    const height = this.list.offsetHeight
    const isAbove = innerHeight - control.bottom < height + gap && control.top >= height + gap
    style.inset = `${isAbove ? control.top - height - gap : control.bottom + gap}px auto auto ${control.left}px`
  }

  protected renderControl() {
    const { label, describedBy, invalid } = this.controlState
    const { label: listLabel, labelledBy } = this.listName
    const selected = this.selectedItem
    return html`
      <button
        id="control"
        class="box ${this.sizeClass} ${this.isInvalid ? 'invalid' : ''}"
        type="button"
        role="combobox"
        popovertarget="list"
        ?disabled="${this.isDisabled}"
        aria-haspopup="listbox"
        aria-controls="list"
        aria-expanded="${this.open}"
        aria-required="${!!this.required}"
        aria-label="${label}"
        aria-describedby="${describedBy}"
        aria-invalid="${invalid}"
        @click="${this.handleClick}"
        @keydown="${this.handleControlKeydown}"
      >
        <span class="value ${selected ? '' : 'placeholder'}">${selected ? selected.label : this.placeholder}</span>
        ${this.renderArrow()}
      </button>
      <div
        id="list"
        class="${this.sizeClass}"
        popover
        role="listbox"
        aria-label="${listLabel}"
        aria-labelledby="${labelledBy}"
        @toggle="${this.handleToggle}"
        @keydown="${this.handleListKeydown}"
      >
        ${this.items.map(
          item => html`
            <div
              role="option"
              tabindex="-1"
              aria-selected="${item.value === this.value}"
              aria-disabled="${!!item.disabled}"
              @click="${() => this.choose(item)}"
            >
              ${this.renderItem(item)}
            </div>
          `
        )}
      </div>
    `
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'lzt-select': Select
  }
}

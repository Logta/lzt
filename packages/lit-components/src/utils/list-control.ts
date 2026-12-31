import { css, html, nothing, unsafeCSS, type PropertyValues } from 'lit'
import { property } from 'lit/decorators.js'
import '../option/option.js'
import type { Option } from '../option/option.js'
import { FormControlElement } from './form-control.js'
import styles from './list-control.css?inline'

export interface OptionData {
  value: string
  label: string
  disabled?: boolean
}

// The words of the browser for this case, in its language
let missingMessage: string | undefined
function getMissingMessage() {
  if (missingMessage === undefined) {
    const select = document.createElement('select')
    select.required = true
    missingMessage = select.validationMessage
  }
  return missingMessage
}

/** Base of the elements whose value is chosen from a list of options. */
export abstract class ListControlElement extends FormControlElement {
  static override styles = [
    ...FormControlElement.styles,
    css`
      ${unsafeCSS(styles)}
    `
  ]

  private currentValue = ''

  /** 未選択のときの表示 */
  @property()
  placeholder = ''

  /** 選択肢。1件以上あるときは、子の `lzt-option` より優先する */
  @property({ attribute: false })
  options: OptionData[] = []

  /** 一覧が開いているか */
  @property({ type: Boolean })
  open = false

  /** 選んだ選択肢の値。属性は初期値で、リセットするとこの値に戻る */
  @property()
  get value(): string {
    return this.currentValue
  }

  set value(value: string) {
    this.currentValue = String(value ?? '')
    this.syncValue()
  }

  /** The options to offer, read again for every rendering. */
  protected items: OptionData[] = []

  private childrenObserver = new MutationObserver(() => this.requestUpdate())

  override connectedCallback() {
    super.connectedCallback()
    this.childrenObserver.observe(this, {
      childList: true,
      characterData: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['value', 'disabled']
    })
  }

  override disconnectedCallback() {
    super.disconnectedCallback()
    this.childrenObserver.disconnect()
    this.open = false
  }

  protected get selectedItem() {
    return this.items.find(item => item.value === this.currentValue)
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

  // The value is not in the native control, which only shows the text of the option
  protected readControl() {}
  protected writeControl() {}

  protected override checkValue() {
    return this.required && !this.currentValue
      ? { flags: { valueMissing: true }, message: getMissingMessage() }
      : { flags: {}, message: '' }
  }

  protected override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed)
    this.items = this.readItems()
    if (this.isDisabled) this.open = false
  }

  // An attribute or a framework may give anything for the options
  private readItems(): OptionData[] {
    if (Array.isArray(this.options) && this.options.length > 0) return this.options
    return [...this.querySelectorAll<Option>(':scope > lzt-option')].map(option => {
      const label = option.textContent?.trim() ?? ''
      return { label, value: option.value ?? label, disabled: option.disabled }
    })
  }

  /** Takes over what the user chose. */
  protected setByUser(value: string) {
    if (value === this.currentValue) return
    this.currentValue = value
    this.handleInput()
    this.requestUpdate()
    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }))
  }

  /** Tells the app that the user opened or closed the list. */
  protected sendOpenChange() {
    this.dispatchEvent(new CustomEvent('openchange', { detail: { open: this.open }, bubbles: true }))
  }

  /** The name of the list, which is the one of the control. */
  protected get listName() {
    return {
      label: this.controlState.label,
      labelledBy: this.hasOwnLabel ? 'label' : nothing
    }
  }

  protected renderArrow() {
    return html`
      <svg
        class="arrow"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="m4 6 4 4 4-4"></path>
      </svg>
    `
  }

  /** The content of an option. The mark shows the selection without relying on the color. */
  protected renderItem(item: OptionData) {
    return html`
      <svg
        class="mark"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        stroke-width="1.75"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="m3.5 8.5 3 3 6-7"></path>
      </svg>
      <span>${item.label}</span>
    `
  }
}

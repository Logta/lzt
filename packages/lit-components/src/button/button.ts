import { html, css, nothing, unsafeCSS, type PropertyValues } from 'lit'
import { customElement, property, state } from 'lit/decorators.js'
import { BaseElement } from '../utils/base-element.js'
import { warnDeprecated } from '../utils/deprecation.js'
import buttonStyles from './button.css?inline'

export type ButtonVariant = 'solid' | 'outline' | 'ghost'
export type ButtonTone = 'neutral' | 'accent' | 'danger' | 'success'
export type ButtonSize = 'sm' | 'md' | 'lg'

/** @deprecated `variant` と `tone` に分けて指定する */
export type ButtonLegacyVariant = 'default' | 'primary' | 'secondary' | 'success' | 'danger'
/** @deprecated `sm` / `md` / `lg` を使う */
export type ButtonLegacySize = 'small' | 'medium' | 'large'

const variants: readonly unknown[] = ['solid', 'outline', 'ghost'] satisfies ButtonVariant[]
const tones: readonly unknown[] = ['neutral', 'accent', 'danger', 'success'] satisfies ButtonTone[]
const sizes: readonly unknown[] = ['sm', 'md', 'lg'] satisfies ButtonSize[]

const legacyVariants = new Map<unknown, { variant: ButtonVariant, tone: ButtonTone }>([
  ['default', { variant: 'solid', tone: 'neutral' }],
  ['primary', { variant: 'solid', tone: 'accent' }],
  ['secondary', { variant: 'outline', tone: 'neutral' }],
  ['success', { variant: 'solid', tone: 'success' }],
  ['danger', { variant: 'solid', tone: 'danger' }]
])
const legacySizes = new Map<unknown, ButtonSize>([['small', 'sm'], ['medium', 'md'], ['large', 'lg']])

@customElement('lzt-button')
export class Button extends BaseElement {
  static styles = [
    ...BaseElement.styles,
    css`${unsafeCSS(buttonStyles)}`,
    css`
      :host {
        display: inline-block;
      }
    `
  ]

  static shadowRootOptions = { ...BaseElement.shadowRootOptions, delegatesFocus: true }

  // The inner button lives in the shadow root, so the host has to take part in the form itself
  static formAssociated = true

  // happy-dom has none, and apps test their screens there
  private internals = this.attachInternals?.() ?? {} as ElementInternals

  /** @deprecated 文言は中身に書く */
  @property({ type: String })
  label = ''

  /** 形。旧い値(`default` など)は非推奨 */
  @property({ type: String })
  variant: ButtonVariant | ButtonLegacyVariant = 'outline'

  /** 意味。指定が無ければ `neutral`。旧い `variant` より優先するため、指定の有無を区別する */
  @property({ type: String })
  tone?: ButtonTone

  /** 大きさ。旧い値(`small` など)は非推奨 */
  @property({ type: String })
  size: ButtonSize | ButtonLegacySize = 'md'

  @property({ type: Boolean })
  disabled = false

  /** 処理中。押しても何も起きないが、フォーカスは失わない */
  @property({ type: Boolean })
  loading = false

  @property({ type: String })
  type: 'button' | 'submit' | 'reset' = 'button'

  // An ARIA attribute on the host does not reach the native button.
  // Not named ariaLabel, which would replace the native property that writes the attribute.
  @property({ attribute: 'aria-label' })
  private hostLabel: string | null = null

  @property({ attribute: 'aria-pressed' })
  private hostPressed: string | null = null

  @property({ attribute: 'aria-expanded' })
  private hostExpanded: string | null = null

  @property({ attribute: 'aria-haspopup' })
  private hostHasPopup: string | null = null

  @state()
  private iconOnly = false

  // Set by the browser for <fieldset disabled>
  @state()
  private formDisabled = false

  constructor() {
    super()
    // On the host, so that click() on the element works like it does on a native button
    this.addEventListener('click', this.handleClick)
  }

  // As a click of the inner button. Firefox does not take the host for a control, so a label around it would click it again
  click() {
    const button = this.renderRoot?.querySelector('button')
    if (button) button.click()
    else super.click()
  }

  formDisabledCallback(disabled: boolean) {
    this.formDisabled = disabled
  }

  // A leftover disabled attribute keeps a form-associated element disabled, so keep it in step.
  // Not reflect: true, which writes during rendering and loses the formDisabledCallback update.
  protected willUpdate(changed: PropertyValues<this>) {
    if (changed.has('disabled')) this.toggleAttribute('disabled', !!this.disabled)
    this.warnDeprecatedValues(changed)
  }

  private warnDeprecatedValues(changed: PropertyValues<this>) {
    const variant = legacyVariants.get(this.variant)
    if (changed.has('variant') && variant) {
      warnDeprecated('lzt-button', `variant="${this.variant}"`, `variant="${variant.variant}" tone="${variant.tone}"`)
    }
    const size = legacySizes.get(this.size)
    if (changed.has('size') && size) warnDeprecated('lzt-button', `size="${this.size}"`, `size="${size}"`)
    if (changed.has('label') && this.label) warnDeprecated('lzt-button', 'label', '中身の文言')
  }

  private get isDisabled() {
    return this.disabled || this.formDisabled
  }

  private handleClick = (e: MouseEvent) => {
    if (this.isDisabled || this.loading) {
      e.preventDefault()
      e.stopImmediatePropagation()
      return
    }

    if (this.isOutsideInnerButton(e)) return

    // Deprecated: the native click carries the same information
    this.dispatchEvent(
      new CustomEvent('button-click', {
        detail: { originalEvent: e },
        bubbles: true,
        composed: true
      })
    )
    this.submitOrReset(e)
  }

  // A pointer click on the host's own area, e.g. its padding, is not on the visible button.
  // click() (detail 0) and labels (pointer elsewhere) also target the host, but do activate it.
  private isOutsideInnerButton(e: MouseEvent) {
    if (e.composedPath()[0] !== this || e.detail === 0) return false
    const { left, right, top, bottom } = this.getBoundingClientRect()
    return e.clientX >= left && e.clientX <= right && e.clientY >= top && e.clientY <= bottom
  }

  private submitOrReset(e: MouseEvent) {
    const form = this.internals.form
    if (!form || this.type === 'button') return

    // A native button acts only after the whole dispatch, so that any listener can cancel it.
    // loading does not stop it: the listener of this very click may have turned it on.
    setTimeout(() => {
      if (e.defaultPrevented || this.isDisabled) return
      if (this.type === 'submit') form.requestSubmit()
      else if (this.type === 'reset') form.reset()
    })
  }

  private get classes() {
    const legacy = legacyVariants.get(this.variant)
    const variant = variants.includes(this.variant) ? this.variant : legacy?.variant ?? 'outline'
    const tone = tones.includes(this.tone) ? this.tone : legacy?.tone ?? 'neutral'
    const size = sizes.includes(this.size) ? this.size : legacySizes.get(this.size) ?? 'md'
    return [variant, tone, size, this.loading && 'loading', this.iconOnly && 'icon-only'].filter(Boolean).join(' ')
  }

  // Only spacing depends on this. Text that is filled in later without a slotchange stays visible.
  private updateIconOnly = () => {
    const slots = [...this.renderRoot.querySelectorAll('slot')]
    const filled = (slot: HTMLSlotElement) =>
      slot.assignedNodes({ flatten: true }).some(node => node instanceof Element || node.textContent?.trim())
    const content = slots.find(slot => !slot.name)
    this.iconOnly = !!content && !filled(content) && slots.some(slot => slot.name && filled(slot))
  }

  // An SVG keeps its shape with forced colors, where a border would become a full ring
  private renderSpinner() {
    return html`
      <svg class="spinner" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <circle cx="8" cy="8" r="6" opacity="0.3"></circle>
        <path d="M8 2a6 6 0 0 1 6 6" stroke-linecap="round"></path>
      </svg>
    `
  }

  render() {
    return html`
      <button
        class="${this.classes}"
        ?disabled="${this.isDisabled}"
        type="${this.type}"
        aria-label="${this.hostLabel || nothing}"
        aria-pressed="${this.hostPressed ?? nothing}"
        aria-expanded="${this.hostExpanded ?? nothing}"
        aria-haspopup="${this.hostHasPopup ?? nothing}"
        aria-busy="${this.loading ? 'true' : nothing}"
        aria-disabled="${this.loading ? 'true' : nothing}"
      >
        ${this.loading ? this.renderSpinner() : nothing}
        <slot name="prefix" ?hidden="${this.loading}" @slotchange="${this.updateIconOnly}"></slot>
        <span><slot @slotchange="${this.updateIconOnly}">${this.label}</slot></span>
        <slot name="suffix" @slotchange="${this.updateIconOnly}"></slot>
      </button>
    `
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'lzt-button': Button
  }
}

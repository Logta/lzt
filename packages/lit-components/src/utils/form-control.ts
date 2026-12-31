import { css, html, nothing, unsafeCSS, type PropertyValues, type TemplateResult } from 'lit'
import { property, state } from 'lit/decorators.js'
import { BaseElement } from './base-element.js'
import styles from './form-control.css?inline'

export type FieldSize = 'sm' | 'md' | 'lg'

type TextControl = HTMLInputElement | HTMLTextAreaElement
type NativeControl = TextControl | HTMLButtonElement
type SelectionDirection = 'forward' | 'backward' | 'none'

/** Text that a wrapping <label> gives, without the content of the controls inside it. */
function labelText(label: Node, control: Element) {
  const copy = label.cloneNode(true) as Element
  copy.querySelectorAll(control.localName).forEach(element => element.remove())
  return copy.textContent?.trim() ?? ''
}

/**
 * Base of the elements that hold a form value. A native control in the shadow root does the work:
 * it is rendered with id="control", and its validity becomes the validity of the element.
 */
export abstract class FormControlElement extends BaseElement {
  static override styles = [
    ...BaseElement.styles,
    css`
      ${unsafeCSS(styles)}
    `
  ]
  static override shadowRootOptions = { ...BaseElement.shadowRootOptions, delegatesFocus: true }
  static formAssociated = true

  // happy-dom has none, and jsdom only a part of it. Apps test their screens there.
  protected internals = this.attachInternals?.() ?? ({} as ElementInternals)

  // Reflected, because the browser reads the attribute for the form data
  @property({ reflect: true, useDefault: true })
  name = ''

  /** 見出し。リンクなどを含めるときは slot の `label` を使う */
  @property()
  label = ''

  /** 補足 */
  @property()
  help = ''

  /** エラー文。`invalid` のときと、入力の検証に失敗したときに出す */
  @property()
  error = ''

  /** アプリが見つけた誤りがある。フォームの送信は止めない */
  @property({ type: Boolean })
  invalid = false

  @property({ type: Boolean })
  required = false

  @property({ type: Boolean })
  disabled = false

  @property()
  size: FieldSize = 'md'

  // Not named ariaLabel, which would replace the native property that writes the attribute
  @property({ attribute: 'aria-label' })
  private hostLabel: string | null = null

  // Set by the browser for <fieldset disabled>. Apart from disabled, so that it can be undone
  @state()
  private formDisabled = false

  // An own error is shown only after the user left the control or tried to submit
  @state()
  private revealed = false

  private ownError = ''
  private outerLabel = ''

  // The user changed the value since the last change event
  private edited = false

  constructor() {
    super()
    this.addEventListener('invalid', () => {
      this.revealed = true
    })
    // Labels outside cannot be observed, so they are read again at the latest when it matters
    this.addEventListener('focusin', this.updateOuterLabel)
  }

  /** The value for the form data, or null for none. */
  protected abstract get formValue(): string | null
  /** What the browser keeps to restore the element later. */
  protected abstract get formState(): string
  protected abstract restore(state: string): void
  protected abstract resetValue(): void
  /** Takes over what the user entered. */
  protected abstract readControl(): void
  /** Brings the native control to the value of the element. */
  protected abstract writeControl(): void
  protected abstract renderControl(): TemplateResult

  protected get control() {
    return this.renderRoot?.querySelector<NativeControl>('#control') ?? null
  }

  /** 属しているフォーム。フォームの外に置くときは、フォームの id を入れる。ネイティブと違い、`form` 属性に書き込む */
  get form(): HTMLFormElement | null {
    return this.internals.form ?? null
  }
  // React and Solid 1.9 assign to it, which would throw without a setter
  set form(id: string | null | undefined) {
    if (id == null) this.removeAttribute('form')
    else this.setAttribute('form', id)
  }

  get validity() {
    return this.internals.validity
  }

  get validationMessage() {
    return this.internals.validationMessage ?? ''
  }

  get willValidate() {
    return this.internals.willValidate ?? false
  }

  checkValidity() {
    return this.internals.checkValidity?.() ?? true
  }

  reportValidity() {
    return this.internals.reportValidity?.() ?? true
  }

  override connectedCallback() {
    super.connectedCallback()
    // While the page is parsed, a label may still follow
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', this.updateOuterLabel, { once: true })
    }
  }

  formDisabledCallback(disabled: boolean) {
    this.formDisabled = disabled
  }

  formResetCallback() {
    this.resetValue()
    this.edited = false
    this.revealed = false
  }

  formStateRestoreCallback(restored: string) {
    this.restore(restored)
  }

  protected get isDisabled() {
    return this.disabled || this.formDisabled
  }

  protected get sizeClass(): FieldSize {
    return this.size === 'sm' || this.size === 'lg' ? this.size : 'md'
  }

  /** Whether the label says so. Not for a control that always has a value. */
  protected get showsRequired() {
    return this.required
  }

  protected get isInvalid() {
    return this.invalid || (this.revealed && !!this.ownError)
  }

  /** What is wrong with the value, which is what the native control finds unless overridden. */
  protected checkValue(control: NativeControl): { flags: ValidityStateFlags; message: string } {
    return control.validity.valid
      ? { flags: {}, message: '' }
      : { flags: control.validity, message: control.validationMessage || ' ' }
  }

  /** Passes the value on at once, so that the form data is right before the next rendering. */
  protected syncValue() {
    const control = this.control
    if (control) this.writeControl()
    // jsdom has no form methods in ElementInternals, and apps test their screens there
    this.internals.setFormValue?.(this.formValue, this.formState)
    if (!control) return
    const { flags, message } = this.checkValue(control)
    this.internals.setValidity?.(flags, message, control)
    const error = this.internals.willValidate ? this.internals.validationMessage : ''
    if (error === this.ownError) return
    this.ownError = error
    if (this.revealed) this.requestUpdate()
  }

  // A leftover disabled attribute keeps a form-associated element disabled, so keep it in step.
  // Not reflect: true, which writes during rendering and loses the formDisabledCallback update.
  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('disabled')) this.toggleAttribute('disabled', !!this.disabled)
    this.outerLabel = this.readOuterLabel()
  }

  protected override updated(_changed: PropertyValues<this>) {
    this.syncValue()
  }

  private readOuterLabel() {
    return [...(this.internals.labels ?? [])]
      .map(label => labelText(label, this))
      .filter(Boolean)
      .join(' ')
  }

  private updateOuterLabel = () => {
    if (this.readOuterLabel() !== this.outerLabel) this.requestUpdate()
  }

  protected handleInput = () => {
    this.edited = true
    this.readControl()
    this.syncValue()
    // Once corrected, the next error waits for the next change again
    if (!this.ownError) this.revealed = false
  }

  /** The native change event does not leave the shadow root, so the element sends its own. */
  protected handleChange = () => {
    if (!this.edited) return
    this.edited = false
    this.revealed = true
    this.dispatchEvent(new Event('change', { bubbles: true }))
  }

  /** For controls of one line, because Enter in a shadow root does not submit the form outside. */
  protected submitOnEnter = (event: KeyboardEvent) => {
    // Safari has isComposing false for the Enter that ends a conversion, but keyCode 229
    if (event.isComposing || event.keyCode === 229) return
    if (event.key !== 'Enter' || event.ctrlKey || event.altKey || event.metaKey) return
    // Not for a key pressed on something focusable in a slot
    if (event.composedPath()[0] !== this.control) return
    setTimeout(() => {
      if (event.defaultPrevented) return
      this.handleChange()
      this.submit()
    })
  }

  // Like a native input: through the submit button, which does nothing while it is disabled
  private submit() {
    const form = this.form
    if (!form) return
    const button = [...form.elements].find(element => (element as HTMLButtonElement).type === 'submit')
    if (button) (button as HTMLElement).click()
    else form.requestSubmit()
  }

  private hasSlotted(name: string) {
    return !!this.querySelector(`:scope > [slot="${name}"]`)
  }

  protected get hasOwnLabel() {
    return !!this.label || this.hasSlotted('label')
  }

  /** Attributes that every native control gets. */
  protected get controlState() {
    const describedBy = [(this.help || this.hasSlotted('help')) && 'help', this.isInvalid && 'error']
      .filter(Boolean)
      .join(' ')
    return {
      label: (!this.hasOwnLabel && (this.hostLabel || this.outerLabel)) || nothing,
      describedBy: describedBy || nothing,
      invalid: this.isInvalid ? ('true' as const) : nothing
    }
  }

  protected slotChanged = () => this.requestUpdate()

  protected renderLabel() {
    return html`
      <label id="label" for="control" ?hidden="${!this.hasOwnLabel}">
        <slot name="label" @slotchange="${this.slotChanged}">${this.label}</slot>${
          this.showsRequired ? html`<span class="required" aria-hidden="true">必須</span>` : nothing
        }
      </label>
    `
  }

  // The text says what is wrong, so the icon is only for the eye
  private renderErrorIcon() {
    return html`
      <svg
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        stroke-linecap="round"
        aria-hidden="true"
      >
        <circle cx="8" cy="8" r="6.5"></circle>
        <path d="M8 4.75v4M8 11.25v0"></path>
      </svg>
    `
  }

  protected renderMessages() {
    return html`
      <div id="help" ?hidden="${!this.help && !this.hasSlotted('help')}">
        <slot name="help" @slotchange="${this.slotChanged}">${this.help}</slot>
      </div>
      <div id="error" class="${this.isInvalid ? 'shown' : ''}" aria-live="polite">
        ${this.isInvalid ? this.renderErrorIcon() : nothing}
        <span
          ><slot name="error" ?hidden="${!this.isInvalid}"
            >${this.isInvalid ? this.error || this.ownError : nothing}</slot
          ></span
        >
      </div>
    `
  }

  override render() {
    return html`
      <div class="field ${this.isDisabled ? 'disabled' : ''}">
        ${this.renderLabel()} ${this.renderControl()} ${this.renderMessages()}
      </div>
    `
  }
}

/** Base of the elements whose value is a text. */
export abstract class TextControlElement extends FormControlElement {
  private currentValue = ''

  // What the app did to the selection before there was a native control
  private pendingSelection: ((control: TextControl) => void)[] = []

  @property()
  placeholder = ''

  @property({ type: Boolean, attribute: 'readonly' })
  readOnly = false

  @property({ type: Number, attribute: 'minlength' })
  minLength?: number

  @property({ type: Number, attribute: 'maxlength' })
  maxLength?: number

  @property()
  autocomplete?: string

  // Observed as an attribute, because the native inputMode property already writes it
  @property({ attribute: 'inputmode' })
  protected hostInputMode: string | null = null

  /** 今の値。属性は初期値で、リセットするとこの値に戻る */
  @property()
  get value(): string {
    return this.currentValue
  }

  set value(value: string) {
    this.currentValue = String(value ?? '')
    this.syncValue()
  }

  /** 選択範囲の始まり。何も選んでいないときは、カーソルの位置。`email` や `number` では、ネイティブと同じく使えない */
  get selectionStart(): number | null {
    return this.textControl?.selectionStart ?? null
  }

  set selectionStart(position: number | null) {
    this.changeSelection(control => {
      control.selectionStart = position
    })
  }

  /** 選択範囲の終わり */
  get selectionEnd(): number | null {
    return this.textControl?.selectionEnd ?? null
  }

  set selectionEnd(position: number | null) {
    this.changeSelection(control => {
      control.selectionEnd = position
    })
  }

  /** 選択した向き */
  get selectionDirection(): SelectionDirection | null {
    return this.textControl?.selectionDirection ?? null
  }

  set selectionDirection(direction: SelectionDirection | null) {
    this.changeSelection(control => {
      control.selectionDirection = direction as SelectionDirection
    })
  }

  /** 選択範囲を決める。始まりと終わりを同じにすると、カーソルがそこに移る */
  setSelectionRange(start: number | null, end: number | null, direction?: SelectionDirection) {
    this.changeSelection(control => control.setSelectionRange(start, end, direction))
  }

  /** 文字をすべて選ぶ */
  select() {
    this.changeSelection(control => control.select())
  }

  /** Straight to the native control: through delegatesFocus, Chromium selects the whole text. */
  override focus(options?: FocusOptions) {
    if (this.textControl) this.textControl.focus(options)
    else super.focus(options)
  }

  private get textControl() {
    return this.control as TextControl | null
  }

  private changeSelection(change: (control: TextControl) => void) {
    if (this.textControl) change(this.textControl)
    else this.pendingSelection.push(change)
  }

  protected override updated(changed: PropertyValues<this>) {
    super.updated(changed)
    for (const change of this.pendingSelection.splice(0)) {
      // The app cannot catch what the native control says about its type anymore
      try {
        change(this.textControl!)
      } catch {
        /* as if not called */
      }
    }
  }

  protected get formValue() {
    return this.currentValue
  }

  protected get formState() {
    return this.currentValue
  }

  protected restore(restored: string) {
    this.value = restored
  }

  protected resetValue() {
    // An unfinished number reads as '', so it would stay when '' is set
    if (this.control) this.control.value = ''
    this.value = this.getAttribute('value') ?? ''
  }

  protected readControl() {
    this.currentValue = this.control!.value
  }

  protected writeControl() {
    const control = this.control!
    if (control.value !== this.currentValue) control.value = this.currentValue
    // The native control drops what its type does not allow, e.g. letters in a number
    this.currentValue = control.value
  }
}

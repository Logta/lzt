import { css, html, nothing, unsafeCSS } from 'lit'
import { customElement, property, state } from 'lit/decorators.js'
import { BaseElement } from '../utils/base-element.js'
import styles from './dialog.css?inline'

export type DialogSize = 'sm' | 'md' | 'lg'
export type DialogClosedBy = 'any' | 'closerequest' | 'none'

/** The focused element, also inside of other shadow roots. */
function findFocused() {
  let element = document.activeElement
  while (element?.shadowRoot?.activeElement) element = element.shadowRoot.activeElement
  return element as HTMLElement | null
}

// A modal dialog keeps the page from being operated, but not from being scrolled
const openDialogs = new Set<Dialog>()
let unlockPage: (() => void) | undefined

/** Stops the scrolling of the page, and gives back what puts the inline styles of the app back. */
function lockPage() {
  const root = document.documentElement
  const { body } = document
  const visible = (element: Element) => {
    const { overflowX, overflowY } = getComputedStyle(element)
    return overflowX === 'visible' && overflowY === 'visible'
  }
  // The page scrolls by the overflow of the body if only the body has one. It would become a scroll
  // container of its own once the root has one too, and the page would jump to the top.
  const scroller = visible(root) && !visible(body) ? body : root
  const { overflow } = scroller.style
  const { paddingRight } = root.style
  // Not clientWidth, which grows even if scrollbar-gutter keeps the room of the scrollbar
  const width = () => root.getBoundingClientRect().width
  const before = width()
  scroller.style.overflow = 'hidden'
  const scrollbar = width() - before
  if (scrollbar > 0) root.style.paddingRight = `calc(${getComputedStyle(root).paddingRight} + ${scrollbar}px)`
  return () => {
    scroller.style.overflow = overflow
    root.style.paddingRight = paddingRight
  }
}

function holdPage(dialog: Dialog) {
  openDialogs.add(dialog)
  unlockPage ??= lockPage()
}

function releasePage(dialog: Dialog) {
  openDialogs.delete(dialog)
  if (openDialogs.size > 0) return
  unlockPage?.()
  unlockPage = undefined
}

@customElement('lzt-dialog')
export class Dialog extends BaseElement {
  static override styles = [
    ...BaseElement.styles,
    css`
      ${unsafeCSS(styles)}
    `
  ]

  private isOpen = false

  /** 見出し。リンクや強調を含むときは `label` の slot を使う */
  @property()
  label = ''

  /** 幅 */
  @property()
  size: DialogSize = 'md'

  /**
   * 利用者が閉じられる方法。HTML の `<dialog>` の `closedby` と同じ。
   * `closerequest` は Escape など、`any` はそれに加えて背景、`none` はどちらでも閉じない
   */
  @property({ attribute: 'closedby' })
  closedBy: DialogClosedBy = 'closerequest'

  @state()
  private hasFooter = false

  // A long body has to be reachable for the keyboard, to scroll it
  @state()
  private isScrollable = false

  // Whether the press began on the backdrop. A selection of text may end there.
  private isBackdropPressed = false

  private opener: HTMLElement | null = null

  // jsdom has none, and apps test their screens there
  private resizeObserver = globalThis.ResizeObserver && new ResizeObserver(() => this.checkScrollable())

  /** 開いているか。閉じるとすぐに、開いた元の要素へフォーカスが戻る */
  @property({ type: Boolean })
  get open(): boolean {
    return this.isOpen
  }

  set open(open: boolean) {
    this.isOpen = !!open
    // Not later with the rendering, so that the app can move the focus elsewhere right away
    if (!this.isOpen) this.close()
  }

  private get dialog() {
    return this.renderRoot?.querySelector('dialog')
  }

  private get body() {
    return this.renderRoot.querySelector<HTMLElement>('#body')!
  }

  private close() {
    this.dialog?.close?.()
    releasePage(this)
  }

  override connectedCallback() {
    super.connectedCallback()
    // The browser does not keep a moved dialog modal
    if (this.hasUpdated) this.requestUpdate()
  }

  override disconnectedCallback() {
    super.disconnectedCallback()
    this.resizeObserver?.disconnect()
    const wasOpen = this.dialog?.open
    this.close()
    if (!wasOpen) return
    // The browser gives the focus back only while the dialog is in the page
    if (document.activeElement === document.body) this.opener?.focus()
  }

  protected override updated() {
    const dialog = this.dialog!
    if (!this.isConnected || !this.isOpen || dialog.open) return
    this.opener = findFocused()
    dialog.showModal()
    holdPage(this)
    this.observeSize()
    void this.moveFocusIn()
  }

  private observeSize() {
    this.resizeObserver?.disconnect()
    this.resizeObserver?.observe(this.body)
    this.resizeObserver?.observe(this.body.firstElementChild!)
    this.checkScrollable()
  }

  private checkScrollable() {
    const { scrollHeight, clientHeight } = this.body
    this.isScrollable = scrollHeight > clientHeight
  }

  /** The browser looks for the first control in the shadow root only, but the content is in slots. */
  private async moveFocusIn() {
    // Components in the content that are new as well cannot take the focus before their first rendering
    await Promise.all([...this.querySelectorAll<BaseElement>('*')].map(element => element.updateComplete))
    if (!this.dialog!.open) return
    const contents = (selector: string) =>
      this.renderRoot
        .querySelector<HTMLSlotElement>(selector)!
        .assignedElements({ flatten: true })
        .flatMap(element => [element, ...element.querySelectorAll('*')]) as HTMLElement[]
    const focus = (elements: HTMLElement[]) =>
      elements.some(element => {
        element.focus()
        return element.matches(':focus-within')
      })
    const body = contents('#body slot')
    const footer = contents('footer slot')
    const operable = (elements: HTMLElement[]) => elements.filter(element => element.getAttribute('tabindex') !== '-1')

    const isInBody = focus([...body, ...footer].filter(element => element.hasAttribute('autofocus')))
      ? body.some(element => element.matches(':focus-within'))
      : focus(operable(body))
    if (!isInBody && !footer.some(element => element.matches(':focus-within')) && !focus(operable(footer))) {
      this.renderRoot.querySelector<HTMLElement>('header button')!.focus()
    }

    // A short text would be skipped, but a long one or a form is better read step by step
    if (!isInBody && !this.isScrollable) this.dialog!.setAttribute('aria-describedby', 'body')
    else this.dialog!.removeAttribute('aria-describedby')
  }

  private closeByUser() {
    this.open = false
    this.dispatchEvent(new CustomEvent('openchange', { detail: { open: false }, bubbles: true }))
  }

  // Not disabled, which would lose the focus
  private handleCloseButton = () => {
    if (this.closedBy !== 'none') this.closeByUser()
  }

  private handleKeydown = (event: KeyboardEvent) => {
    if (event.key !== 'Escape') return
    // Safari has isComposing false for a key of the input method, but keyCode 229
    if (event.isComposing || event.keyCode === 229 || this.closedBy === 'none') event.preventDefault()
  }

  // Escape, or the back gesture of a phone
  private handleCancel = (event: Event) => {
    if (event.target !== this.dialog) return
    event.preventDefault()
    if (this.closedBy !== 'none') this.closeByUser()
  }

  // Some browsers close without a cancel event that can be prevented
  private handleClose = (event: Event) => {
    if (event.target !== this.dialog || !this.isConnected || !this.isOpen || this.dialog!.open) return
    if (this.closedBy === 'none') this.requestUpdate()
    else this.closeByUser()
  }

  private isOnBackdrop({ target, clientX, clientY }: MouseEvent) {
    if (target !== this.dialog) return false
    const { left, right, top, bottom } = this.dialog!.getBoundingClientRect()
    return clientX < left || clientX > right || clientY < top || clientY > bottom
  }

  private handlePointerdown = (event: PointerEvent) => {
    this.isBackdropPressed = this.isOnBackdrop(event)
  }

  private handleClick = (event: MouseEvent) => {
    if (this.closedBy === 'any' && this.isBackdropPressed && this.isOnBackdrop(event)) this.closeByUser()
    this.isBackdropPressed = false
  }

  private updateFooter = (event: Event) => {
    this.hasFooter = (event.target as HTMLSlotElement).assignedElements({ flatten: true }).length > 0
  }

  override render() {
    return html`
      <dialog
        class="${this.size}"
        aria-labelledby="label"
        closedby="${this.closedBy === 'none' ? 'none' : 'closerequest'}"
        @keydown="${this.handleKeydown}"
        @cancel="${this.handleCancel}"
        @close="${this.handleClose}"
        @pointerdown="${this.handlePointerdown}"
        @click="${this.handleClick}"
      >
        <header>
          <h2 id="label"><slot name="label">${this.label}</slot></h2>
          <button
            type="button"
            aria-label="閉じる"
            aria-disabled="${this.closedBy === 'none' ? 'true' : nothing}"
            @click="${this.handleCloseButton}"
          >
            <svg
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linecap="round"
              aria-hidden="true"
            >
              <path d="m4 4 8 8M12 4l-8 8"></path>
            </svg>
          </button>
        </header>
        <div
          id="body"
          tabindex="${this.isScrollable ? 0 : nothing}"
          role="${this.isScrollable ? 'group' : nothing}"
          aria-labelledby="${this.isScrollable ? 'label' : nothing}"
        >
          <div><slot></slot></div>
        </div>
        <footer ?hidden="${!this.hasFooter}"><slot name="footer" @slotchange="${this.updateFooter}"></slot></footer>
      </dialog>
    `
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'lzt-dialog': Dialog
  }
}

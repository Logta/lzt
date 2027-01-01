import { css, html, nothing, unsafeCSS } from 'lit'
import { customElement, property } from 'lit/decorators.js'
import { BaseElement } from '../utils/base-element.js'
import styles from './split.css?inline'

export type SplitOrientation = 'horizontal' | 'vertical'

const keyStep = 2
const pressStep = 5
/** A press that moves less than this is a click. */
const threshold = 3
/** Between the buttons and the edge of the window. */
const edge = 8

const numberOr = (value: unknown, fallback: number) => {
  const number = Number(value ?? fallback)
  return Number.isFinite(number) ? number : fallback
}

/** 2つの領域に分け、境目を動かせるようにする。3つ以上に分けるときは、入れ子にする。 */
@customElement('lzt-split')
export class Split extends BaseElement {
  static override styles = [
    ...BaseElement.styles,
    css`
      ${unsafeCSS(styles)}
    `
  ]

  /** 境目の名前。「ファイル一覧の幅」のように、`start` の何の大きさが変わるかを書く。読み上げに使う */
  @property()
  label = ''

  /** 領域を並べる向き。`horizontal` は左右、`vertical` は上下 */
  @property()
  orientation: SplitOrientation = 'horizontal'

  /** `start` の領域の大きさ。全体に対する百分率 */
  @property({ type: Number })
  value = 50

  /** `value` の下限 */
  @property({ type: Number })
  min = 10

  /** `value` の上限 */
  @property({ type: Number })
  max = 90

  // Where the pointer took the handle, so that it does not jump to the pointer
  private drag?: { offset: number; from: number; start: number; hasMoved: boolean }

  // The release after dragging is a click too
  private hasDragged = false

  private isMenuOpen = false

  // At the press, which closes the buttons before the click comes
  private wasMenuOpen = false

  // The browser closes the buttons and lets go of the pointer without an event for them
  override disconnectedCallback() {
    super.disconnectedCallback()
    this.isMenuOpen = this.wasMenuOpen = false
    this.drag = undefined
  }

  private get isVertical() {
    return this.orientation === 'vertical'
  }

  private get range() {
    const min = numberOr(this.min, 10)
    return { min, max: Math.max(min, numberOr(this.max, 90)) }
  }

  private clamp(value: number) {
    const { min, max } = this.range
    return Math.min(max, Math.max(min, value))
  }

  private get shown() {
    return this.clamp(numberOr(this.value, 50))
  }

  private get handle() {
    return this.renderRoot.querySelector<HTMLElement>('#handle')!
  }

  private get menu() {
    return this.renderRoot.querySelector<HTMLElement>('#menu')!
  }

  private get isMirrored() {
    return !this.isVertical && getComputedStyle(this).direction === 'rtl'
  }

  protected override updated() {
    // Not as an attribute in the template, which the content security policy of an app can forbid
    const panes = this.renderRoot.querySelector<HTMLElement>('#panes')!
    panes.style.setProperty('--start', `${this.shown}fr`)
    panes.style.setProperty('--end', `${100 - this.shown}fr`)
  }

  private move(value: number) {
    const next = this.clamp(value)
    if (next === this.shown) return false
    this.value = next
    this.dispatchEvent(new Event('input', { bubbles: true }))
    return true
  }

  private finish() {
    this.dispatchEvent(new Event('change', { bubbles: true }))
  }

  private handleKeydown = (event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    const { min, max } = this.range
    const [less, more] = this.isVertical ? ['ArrowUp', 'ArrowDown'] : ['ArrowLeft', 'ArrowRight']
    const step = this.isMirrored ? -keyStep : keyStep
    const value = { [less]: this.shown - step, [more]: this.shown + step, Home: min, End: max }[event.key]
    if (value === undefined) return
    event.preventDefault()
    if (this.move(value)) this.finish()
  }

  /** How far the pointer is from the start of the panes, and how much they share. */
  private measure(event: PointerEvent) {
    const box = this.getBoundingClientRect()
    const handle = this.handle.getBoundingClientRect()
    if (this.isVertical) {
      return { at: event.clientY - box.top, handle: handle.top - box.top, size: box.height - handle.height }
    }
    if (this.isMirrored) {
      return { at: box.right - event.clientX, handle: box.right - handle.right, size: box.width - handle.width }
    }
    return { at: event.clientX - box.left, handle: handle.left - box.left, size: box.width - handle.width }
  }

  private handlePointerdown = (event: PointerEvent) => {
    if (event.button !== 0) return
    this.wasMenuOpen = this.isMenuOpen
    const { at, handle } = this.measure(event)
    this.drag = { offset: at - handle, from: this.shown, start: at, hasMoved: false }
    // The panes can hold a frame, which would take the pointer
    this.handle.setPointerCapture(event.pointerId)
  }

  private handlePointermove = (event: PointerEvent) => {
    if (!this.drag) return
    const { at, size } = this.measure(event)
    this.drag.hasMoved ||= Math.abs(at - this.drag.start) >= threshold
    if (!this.drag.hasMoved) return
    if (size > 0) this.move(Math.round(((at - this.drag.offset) / size) * 1000) / 10)
  }

  // Also when the browser takes the pointer away
  private handleLostpointercapture = () => {
    const { drag } = this
    this.drag = undefined
    this.hasDragged = !!drag?.hasMoved
    setTimeout(() => (this.hasDragged = false))
    if (drag && drag.from !== this.shown) this.finish()
  }

  // The buttons, which do the same without dragging

  private handleClick = (event: MouseEvent) => {
    const { handle, menu, wasMenuOpen } = this
    this.wasMenuOpen = false
    if (this.hasDragged) return
    // jsdom has no popovers, and apps test their screens there
    if (wasMenuOpen || this.isMenuOpen) return menu.hidePopover?.()
    handle.focus()
    menu.showPopover?.()
    this.placeMenu(event)
    this.buttons.find(button => button.ariaDisabled !== 'true')?.focus({ preventScroll: true })
  }

  private get buttons() {
    return [...this.menu.querySelectorAll('button')]
  }

  /** Where the press was, and not with the handle: the next press would miss a button that has moved. */
  private placeMenu({ detail, clientX, clientY }: MouseEvent) {
    const { menu } = this
    const box = this.handle.getBoundingClientRect()
    // A screen reader presses without a place
    const x = detail ? clientX : box.left + box.width / 2
    const y = detail ? clientY : box.top + box.height / 2
    const { offsetWidth: width, offsetHeight: height } = menu
    const within = (at: number, space: number) => Math.max(edge, Math.min(at, space - edge))
    const left = within(x + (this.isVertical ? -width / 2 : edge), document.documentElement.clientWidth - width)
    const top = within(y + (this.isVertical ? edge : -height / 2), innerHeight - height)
    menu.style.inset = `${top}px auto auto ${left}px`
  }

  private handleBeforetoggle = (event: ToggleEvent) => {
    this.isMenuOpen = event.newState === 'open'
    // Not when the user has pressed something else, which has the focus by now
    if (!this.isMenuOpen && this.menu.contains(this.shadowRoot!.activeElement)) this.handle.focus()
  }

  // Goes on from the handle
  private handleMenuKeydown = (event: KeyboardEvent) => {
    if (event.key !== 'Tab') return
    const { buttons } = this
    if (event.composedPath()[0] !== buttons[event.shiftKey ? 0 : buttons.length - 1]) return
    this.handle.focus()
    this.menu.hidePopover?.()
  }

  private renderMenu() {
    const { min, max } = this.range
    const { shown } = this
    // From the value at the press, which can be newer than what is rendered
    const moves: { text: string; target: (from: number) => number }[] = [
      { text: '最小', target: () => min },
      { text: '小さく', target: from => from - pressStep },
      { text: '大きく', target: from => from + pressStep },
      { text: '最大', target: () => max }
    ]
    // Not disabled, which would lose the focus when the handle arrives at the end
    return html`
      <div
        id="menu"
        popover
        role="group"
        aria-label="${this.label || nothing}"
        @beforetoggle="${this.handleBeforetoggle}"
        @keydown="${this.handleMenuKeydown}"
      >
        ${moves.map(
          ({ text, target }) =>
            html`<button
              type="button"
              aria-disabled="${this.clamp(target(shown)) === shown ? 'true' : nothing}"
              @click="${() => this.move(target(this.shown)) && this.finish()}"
            >
              ${text}
            </button>`
        )}
        <span role="status">${Math.round(shown)}%</span>
      </div>
    `
  }

  override render() {
    const { min, max } = this.range
    return html`
      <div id="panes" class="${this.isVertical ? 'vertical' : ''}">
        <div id="start" class="pane"><slot name="start"></slot></div>
        <div
          id="handle"
          role="separator"
          tabindex="0"
          aria-label="${this.label}"
          aria-controls="start"
          aria-orientation="${this.isVertical ? 'horizontal' : 'vertical'}"
          aria-valuenow="${Math.round(this.shown)}"
          aria-valuemin="${min}"
          aria-valuemax="${max}"
          @click="${this.handleClick}"
          @keydown="${this.handleKeydown}"
          @pointerdown="${this.handlePointerdown}"
          @pointermove="${this.handlePointermove}"
          @lostpointercapture="${this.handleLostpointercapture}"
        ></div>
        <div class="pane"><slot name="end"></slot></div>
      </div>
      ${this.renderMenu()}
    `
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'lzt-split': Split
  }
}

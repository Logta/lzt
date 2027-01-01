import { css, html, unsafeCSS } from 'lit'
import { customElement, property } from 'lit/decorators.js'
import { BaseElement } from '../utils/base-element.js'
import styles from './split.css?inline'

export type SplitOrientation = 'horizontal' | 'vertical'

const keyStep = 2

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

  /** 境目の名前。「ファイル一覧の幅」のように、何の大きさが変わるかを書く。読み上げに使う */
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
  private drag?: { offset: number; from: number }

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
    const { at, handle } = this.measure(event)
    this.drag = { offset: at - handle, from: this.shown }
    // The panes can hold a frame, which would take the pointer
    this.handle.setPointerCapture(event.pointerId)
  }

  private handlePointermove = (event: PointerEvent) => {
    if (!this.drag) return
    const { at, size } = this.measure(event)
    if (size > 0) this.move(Math.round(((at - this.drag.offset) / size) * 1000) / 10)
  }

  // Also when the browser takes the pointer away
  private handleLostpointercapture = () => {
    const { drag } = this
    this.drag = undefined
    if (drag && drag.from !== this.shown) this.finish()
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
          @keydown="${this.handleKeydown}"
          @pointerdown="${this.handlePointerdown}"
          @pointermove="${this.handlePointermove}"
          @lostpointercapture="${this.handleLostpointercapture}"
        ></div>
        <div class="pane"><slot name="end"></slot></div>
      </div>
    `
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'lzt-split': Split
  }
}

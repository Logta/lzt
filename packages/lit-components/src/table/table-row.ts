import { css, html, nothing, svg, unsafeCSS, type PropertyValues } from 'lit'
import { customElement, property, state } from 'lit/decorators.js'
import { BaseElement } from '../utils/base-element.js'
import { TableHeader } from './table-cell.js'
import type { Table } from './table.js'
import styles from './table-row.css?inline'

/** The first of them in a row is what a press on the row stands for. */
const pressable = 'a[href], button, lzt-button, [role=button], [role=link]'
/** What does something of its own when it is pressed. */
const operable = `${pressable}, input, select, textarea, label, summary, audio, video, [contenteditable], [tabindex]`

/** 表の行。`slot="header"` を付けると見出しの行になる。 */
@customElement('lzt-table-row')
export class TableRow extends BaseElement {
  static override styles = [
    ...BaseElement.styles,
    css`
      ${unsafeCSS(styles)}
    `
  ]

  /** 行の余白を押しても、行の中の最初のリンクかボタンを押したことにする。キーボードでは、そのリンクかボタンを使う */
  @property({ type: Boolean })
  interactive = false

  /** 今の行。詳細を開いている行などに付ける */
  @property({ type: Boolean })
  current = false

  // Told by the table. The number is how many rows the header has, or which one of the others it is
  @state()
  private handle?: { kind: 'header' | 'button' | 'empty'; number: number; name: string }

  @state()
  private isDragged = false

  constructor() {
    super()
    this.addEventListener('click', this.handleClick)
  }

  override connectedCallback() {
    super.connectedCallback()
    this.setAttribute('role', 'row')
  }

  static override get observedAttributes() {
    return [...super.observedAttributes, 'slot']
  }

  override attributeChangedCallback(name: string, old: string | null, value: string | null) {
    super.attributeChangedCallback(name, old, value)
    if (name !== 'slot') return
    // The React wrapper sets it after the cells are in the page
    for (const cell of this.children) if (cell instanceof TableHeader) cell.updateRole()
  }

  protected override updated(changed: PropertyValues<this>) {
    // Not as an attribute in the template, which the content security policy of an app can forbid
    const header = this.renderRoot.querySelector<HTMLElement>('[role=columnheader]')
    if (header) header.style.gridRow = `span ${this.handle?.number ?? 1}`
    if (!changed.has('current')) return
    if (this.current) this.setAttribute('aria-current', 'true')
    else if (changed.get('current')) this.removeAttribute('aria-current')
  }

  private handleClick = (event: MouseEvent) => {
    if (!this.interactive || event.defaultPrevented) return
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    // Also what is in the shadow root of a component. The press that is passed on ends here as well.
    const path = event.composedPath()
    const inside = path.slice(0, path.indexOf(this)).filter(node => node instanceof Element)
    if (inside.some(element => element.matches(operable))) return
    const selection = getSelection()
    if (selection && !selection.isCollapsed && selection.containsNode(this, true)) return
    this.querySelector<HTMLElement>(pressable)?.click()
  }

  /** @internal Shows the column to move the rows by, which the table has if it is `reorderable`. */
  showHandle(kind: 'header' | 'button' | 'empty' | undefined, number: number) {
    const name = kind === 'button' ? this.name || `${number}行目` : ''
    const { handle } = this
    if (handle?.kind === kind && (!kind || (handle?.number === number && handle.name === name))) return
    this.handle = kind && { kind, number, name }
  }

  /** @internal */
  showDragged(isDragged: boolean) {
    this.isDragged = isDragged
  }

  /** @internal */
  showExpanded(isExpanded: boolean) {
    this.handleButton?.setAttribute('aria-expanded', `${isExpanded}`)
  }

  /** @internal */
  focusHandle() {
    this.handleButton?.focus({ preventScroll: true })
  }

  /** @internal */
  isHandle(node: EventTarget) {
    return !!this.handleButton && node === this.handleButton
  }

  /** @internal */
  get handleLabel() {
    return `${this.handle?.name ?? ''} を移動`
  }

  private get handleButton() {
    return this.renderRoot?.querySelector<HTMLElement>('#handle')
  }

  /** What the row is about: its header, or else its first cell. */
  private get name() {
    const cell = [...this.children].find(child => child instanceof TableHeader) ?? this.firstElementChild
    return cell?.textContent?.replace(/\s+/g, ' ').trim() ?? ''
  }

  private handleSlotchange = () => {
    ;(this.parentElement as Partial<Table> | null)?.countCells?.(this)
  }

  override render() {
    const classes = `${this.interactive ? 'interactive' : ''} ${this.current ? 'current' : ''} ${this.isDragged ? 'dragged' : ''}`
    return html`<div class="${classes}">
      ${this.handle ? this.renderHandle(this.handle) : nothing}<slot @slotchange="${this.handleSlotchange}"></slot>
    </div>`
  }

  private renderHandle({ kind, number }: { kind: string; number: number }) {
    if (kind === 'header') {
      return html`<span role="columnheader" aria-rowspan="${number > 1 ? number : nothing}"
        ><span class="text">移動</span></span
      >`
    }
    if (kind === 'empty') return html`<span role="cell"></span>`
    return html`
      <span role="cell">
        <button id="handle" type="button" aria-label="${this.handleLabel}" aria-expanded="false">
          <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
            ${[4, 8, 12].map(y => svg`<circle cx="5.5" cy="${y}" r="1.25"></circle><circle cx="10.5" cy="${y}" r="1.25"></circle>`)}
          </svg>
        </button>
      </span>
    `
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'lzt-table-row': TableRow
  }
}

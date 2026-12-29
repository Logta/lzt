import { css, html, unsafeCSS, type PropertyValues } from 'lit'
import { customElement, property } from 'lit/decorators.js'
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
  static styles = [...BaseElement.styles, css`${unsafeCSS(styles)}`]

  /** 行の余白を押しても、行の中の最初のリンクかボタンを押したことにする。キーボードでは、そのリンクかボタンを使う */
  @property({ type: Boolean })
  interactive = false

  /** 今の行。詳細を開いている行などに付ける */
  @property({ type: Boolean })
  current = false

  constructor() {
    super()
    this.addEventListener('click', this.handleClick)
  }

  connectedCallback() {
    super.connectedCallback()
    this.setAttribute('role', 'row')
  }

  static get observedAttributes() {
    return [...super.observedAttributes, 'slot']
  }

  attributeChangedCallback(name: string, old: string | null, value: string | null) {
    super.attributeChangedCallback(name, old, value)
    if (name !== 'slot') return
    // The React wrapper sets it after the cells are in the page
    for (const cell of this.children) if (cell instanceof TableHeader) cell.updateRole()
  }

  protected updated(changed: PropertyValues<this>) {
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

  private handleSlotchange = () => {
    (this.parentElement as Partial<Table> | null)?.countCells?.(this)
  }

  render() {
    const classes = `${this.interactive ? 'interactive' : ''} ${this.current ? 'current' : ''}`
    return html`<div class="${classes}"><slot @slotchange="${this.handleSlotchange}"></slot></div>`
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'lzt-table-row': TableRow
  }
}

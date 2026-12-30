import { css, html, nothing, unsafeCSS } from 'lit'
import { customElement, property, state } from 'lit/decorators.js'
import { BaseElement } from '../utils/base-element.js'
import styles from './table.css?inline'
import { TableRow } from './table-row.js'

export { TableRow } from './table-row.js'
export { TableCell, TableHeader } from './table-cell.js'
export type { SortChangeEvent, TableAlign, TableSort } from './table-cell.js'

/** A column that shares what is left would otherwise shrink until its text cannot be read. */
const narrowest = '6rem'

/** 読むための表。行と列は `lzt-table-row` と `lzt-table-header` / `lzt-table-cell` で書く。 */
@customElement('lzt-table')
export class Table extends BaseElement {
  static styles = [...BaseElement.styles, css`${unsafeCSS(styles)}`]

  /** 表の名前。画面には出さず、読み上げに使う */
  @property()
  label = ''

  /**
   * 列の幅を左から並べる(`"2fr 6rem"`)。長さか、残りを分ける比(`fr`)で書く。
   * 比の列は 6rem より狭くならない。無ければ等分する
   */
  @property()
  columns = ''

  private firstRow?: TableRow

  // Told apart from the columns, because the rows can come later
  @state()
  private cellCount = 0

  // A part that has no row is not told to assistive technology
  @state()
  private hasHeader = false

  @state()
  private hasBody = false

  // What scrolls has to be reachable for the keyboard
  @state()
  private isScrollable = false

  // jsdom has none, and apps test their screens there
  private resizeObserver = globalThis.ResizeObserver && new ResizeObserver(() => this.checkSize())

  connectedCallback() {
    super.connectedCallback()
    if (this.hasUpdated) this.observeSize()
  }

  disconnectedCallback() {
    super.disconnectedCallback()
    this.resizeObserver?.disconnect()
  }

  protected firstUpdated() {
    this.observeSize()
  }

  protected updated() {
    // Every row is a grid of its own, which lines up because the widths do not depend on the content
    const widths = (this.columns ?? '').split(/\s+/).filter(Boolean).map(width => /^(\d*\.)?\d+[a-z]+$/.test(width) ? width : '1fr')
    while (widths.length < this.cellCount) widths.push('1fr')
    const { style } = this.byId('content')
    style.setProperty('--columns', widths.map(width => width.endsWith('fr') ? `minmax(${narrowest}, ${width})` : width).join(' ') || 'none')
    style.minWidth = widths.length ? `calc(${widths.map(width => width.endsWith('fr') ? narrowest : width).join(' + ')})` : ''
  }

  private byId(id: string) {
    return this.renderRoot.querySelector<HTMLElement>(`#${id}`)!
  }

  private observeSize() {
    for (const id of ['scroll', 'content', 'head']) this.resizeObserver?.observe(this.byId(id))
  }

  private checkSize() {
    const scroll = this.byId('scroll')
    this.isScrollable = scroll.scrollWidth > scroll.clientWidth || scroll.scrollHeight > scroll.clientHeight
    // Keeps what receives the focus from being hidden under the header
    scroll.style.scrollPaddingTop = `${this.byId('head').offsetHeight}px`
  }

  // WebKit ignores the scroll padding for the focus, and Firefox does for what is visible in part.
  // Not for a click, whose target must not move away from the pointer
  private revealFocused = (event: FocusEvent) => {
    const target = event.composedPath()[0] as Element
    if (!target.matches(':focus-visible')) return
    const covered = this.byId('head').getBoundingClientRect().bottom - target.getBoundingClientRect().top
    if (covered > 0) this.byId('scroll').scrollTop -= Math.ceil(covered)
  }

  private rowsOf(id: string) {
    return this.byId(id).querySelector('slot')!.assignedElements({ flatten: true }).filter(row => row instanceof TableRow)
  }

  private updateRows = () => {
    const header = this.rowsOf('head')
    const body = this.rowsOf('body')
    this.hasHeader = header.length > 0
    this.hasBody = body.length > 0
    this.firstRow = header[0] ?? body[0]
    this.countCells(this.firstRow)
  }

  /** @internal Called by every row, whose cells can come later. The first one says how many columns there are. */
  countCells(row: TableRow | undefined) {
    if (row !== this.firstRow) return
    this.cellCount = [...row?.children ?? []].reduce((count, cell) => count + ((cell as { colSpan?: number }).colSpan ?? 1), 0)
  }

  render() {
    // A table must not contain anything that has the focus but no role, so the frame that scrolls is around it
    return html`
      <div
        id="scroll"
        tabindex="${this.isScrollable ? 0 : nothing}"
        role="${this.isScrollable ? 'group' : nothing}"
        aria-label="${(this.isScrollable && this.label) || nothing}"
      >
        <div id="content" role="table" aria-label="${this.label || nothing}">
          <div id="head" role="rowgroup" ?hidden="${!this.hasHeader}"><slot name="header" @slotchange="${this.updateRows}"></slot></div>
          <div id="body" role="rowgroup" ?hidden="${!this.hasBody}" @focusin="${this.revealFocused}"><slot @slotchange="${this.updateRows}"></slot></div>
        </div>
      </div>
    `
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'lzt-table': Table
  }
}

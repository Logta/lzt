import { css, html, nothing, unsafeCSS, type PropertyValues } from 'lit'
import { customElement, property, state } from 'lit/decorators.js'
import { BaseElement } from '../utils/base-element.js'
import { Reorder } from './reorder.js'
import styles from './table.css?inline'
import { TableRow } from './table-row.js'

export { TableRow } from './table-row.js'
export { TableCell, TableHeader } from './table-cell.js'
export type { RowMoveEvent } from './reorder.js'
export type { SortChangeEvent, TableAlign, TableSort } from './table-cell.js'

/** A column that shares what is left would otherwise shrink until its text cannot be read. */
const narrowest = '6rem'
/** The column of the handles, which the app does not count. */
const handleWidth = '2.5rem'

/** 読むための表。行と列は `lzt-table-row` と `lzt-table-header` / `lzt-table-cell` で書く。 */
@customElement('lzt-table')
export class Table extends BaseElement {
  static override styles = [
    ...BaseElement.styles,
    css`
      ${unsafeCSS(styles)}
    `
  ]

  /** 表の名前。画面には出さず、読み上げに使う */
  @property()
  label = ''

  /**
   * 列の幅を左から並べる(`"2fr 6rem"`)。長さか、残りを分ける比(`fr`)で書く。
   * 比の列は 6rem より狭くならない。無ければ等分する
   */
  @property()
  columns = ''

  /**
   * 利用者が、本文の行を並べ替えられるようにする。行の先頭に、つかむためのボタンの列が出る。
   * 部品は行を動かさず、`rowmove` でアプリに頼む。どれかの列で並べ替えている間は、ボタンを出さない
   */
  @property({ type: Boolean })
  reorderable = false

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

  // The columns whose cell in the first row is not shown, e.g. hidden by the app in a narrow window
  @state()
  private hiddenColumns: number[] = []

  private reorder = new Reorder(
    this,
    id => this.byId(id),
    () => this.rowsOf('body')
  )

  // The names of the rows, and the columns that sort
  private contentObserver = new MutationObserver(() => this.updateHandles())

  private sizeFrame = 0

  // jsdom has none, and apps test their screens there.
  // Not at once: Firefox reports an error to the page if the layout is read here while rows come into view
  private resizeObserver =
    globalThis.ResizeObserver &&
    new ResizeObserver(() => {
      this.sizeFrame ||= requestAnimationFrame(() => {
        this.sizeFrame = 0
        this.checkSize()
      })
    })

  private columnFrame = 0

  // A cell that the CSS of the app hides or shows changes its size.
  // Not at once: the widths change the sizes that are observed here
  private cellObserver =
    globalThis.ResizeObserver &&
    new ResizeObserver(() => {
      this.columnFrame ||= requestAnimationFrame(() => {
        this.columnFrame = 0
        this.checkColumns()
      })
    })

  override connectedCallback() {
    super.connectedCallback()
    if (!this.hasUpdated) return
    this.observeSize()
    this.observeContent()
    this.observeCells()
  }

  override disconnectedCallback() {
    super.disconnectedCallback()
    this.resizeObserver?.disconnect()
    cancelAnimationFrame(this.sizeFrame)
    this.sizeFrame = 0
    this.contentObserver.disconnect()
    this.reorder.stop()
    this.cellObserver?.disconnect()
    cancelAnimationFrame(this.columnFrame)
    this.columnFrame = 0
  }

  protected override firstUpdated() {
    this.observeSize()
  }

  protected override updated(changed: PropertyValues<this>) {
    if (changed.has('reorderable') && (this.reorderable || changed.get('reorderable'))) {
      this.observeContent()
      this.updateHandles()
    }
    // Every row is a grid of its own, which lines up because the widths do not depend on the content
    const all = (this.columns ?? '')
      .split(/\s+/)
      .filter(Boolean)
      .map(width => (/^(\d*\.)?\d+[a-z]+$/.test(width) ? width : '1fr'))
    while (all.length < this.cellCount) all.push('1fr')
    const widths = all.filter((_, column) => !this.hiddenColumns.includes(column))
    if (this.reorderable) widths.unshift(handleWidth)
    const { style } = this.byId('content')
    style.setProperty(
      '--columns',
      widths.map(width => (width.endsWith('fr') ? `minmax(${narrowest}, ${width})` : width)).join(' ') || 'none'
    )
    style.minWidth = widths.length
      ? `calc(${widths.map(width => (width.endsWith('fr') ? narrowest : width)).join(' + ')})`
      : ''
  }

  private byId(id: string) {
    return this.renderRoot.querySelector<HTMLElement>(`#${id}`)!
  }

  private observeSize() {
    for (const id of ['scroll', 'content', 'head']) this.resizeObserver?.observe(this.byId(id))
  }

  private observeCells() {
    this.cellObserver?.disconnect()
    for (const cell of this.firstRow?.children ?? []) this.cellObserver?.observe(cell)
    this.checkColumns()
  }

  /** The cells of the other rows have to be hidden by the app as well. */
  private checkColumns() {
    const hidden: number[] = []
    let column = 0
    for (const cell of this.firstRow?.children ?? []) {
      const span = (cell as { colSpan?: number }).colSpan ?? 1
      const isHidden = (cell as HTMLElement).hidden || getComputedStyle(cell).display === 'none'
      if (isHidden) {
        for (let index = column; index < column + span; index++) hidden.push(index)
      }
      column += span
    }
    if (hidden.join(',') !== this.hiddenColumns.join(',')) this.hiddenColumns = hidden
  }

  private observeContent() {
    this.contentObserver.disconnect()
    if (!this.reorderable) return
    this.contentObserver.observe(this, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['sort']
    })
  }

  // The order of the user and the one of a column would be in the way of each other
  private get isSorted() {
    return this.rowsOf('head').some(row => row.querySelector(':scope > [sort=ascending], :scope > [sort=descending]'))
  }

  private updateHandles() {
    const header = this.rowsOf('head')
    const canMove = this.reorderable && !this.isSorted
    if (!canMove) this.reorder.stop()
    header.forEach((row, index) => row.showHandle(this.reorderable && !index ? 'header' : undefined, header.length))
    this.rowsOf('body').forEach((row, index) =>
      row.showHandle(canMove ? 'button' : this.reorderable ? 'empty' : undefined, index + 1)
    )
  }

  private checkSize() {
    const scroll = this.byId('scroll')
    this.isScrollable = scroll.scrollWidth > scroll.clientWidth || scroll.scrollHeight > scroll.clientHeight
    // Keeps what receives the focus from being hidden under the header
    scroll.style.scrollPaddingTop = `${this.byId('head').offsetHeight}px`
    // The browser does not tell of the cells of a row that it skips out of sight
    this.checkColumns()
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
    return this.byId(id)
      .querySelector('slot')!
      .assignedElements({ flatten: true })
      .filter(row => row instanceof TableRow)
  }

  private updateBody = () => {
    this.updateRows()
    if (this.reorderable) this.reorder.rowsChanged()
  }

  private updateRows = () => {
    const header = this.rowsOf('head')
    const body = this.rowsOf('body')
    this.hasHeader = header.length > 0
    this.hasBody = body.length > 0
    this.firstRow = header[0] ?? body[0]
    this.countCells(this.firstRow)
    if (this.reorderable) this.updateHandles()
  }

  /** @internal Called by every row, whose cells can come later. The first one says how many columns there are. */
  countCells(row: TableRow | undefined) {
    if (row !== this.firstRow) return
    this.cellCount = [...(row?.children ?? [])].reduce(
      (count, cell) => count + ((cell as { colSpan?: number }).colSpan ?? 1),
      0
    )
    this.observeCells()
  }

  override render() {
    // A table must not contain anything that has the focus but no role, so the frame that scrolls is around it
    return html`
      <div
        id="scroll"
        tabindex="${this.isScrollable ? 0 : nothing}"
        role="${this.isScrollable ? 'group' : nothing}"
        aria-label="${(this.isScrollable && this.label) || nothing}"
      >
        <div id="content" role="table" aria-label="${this.label || nothing}">
          <div id="head" role="rowgroup" ?hidden="${!this.hasHeader}">
            <slot name="header" @slotchange="${this.updateRows}"></slot>
          </div>
          <div id="body" role="rowgroup" ?hidden="${!this.hasBody}" @focusin="${this.revealFocused}">
            <slot @slotchange="${this.updateBody}"></slot>
            ${this.reorderable ? html`<div id="line" aria-hidden="true" hidden></div>` : nothing}
          </div>
        </div>
      </div>
      ${this.reorderable ? this.reorder.render() : nothing}
    `
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'lzt-table': Table
  }
}

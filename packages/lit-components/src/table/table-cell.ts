import { adoptStyles, css, html, render, unsafeCSS } from 'lit'
import { customElement } from 'lit/decorators.js'
import internalTokens from '../styles/internal-tokens.css?inline'
import styles from './table-header.css?inline'

export type TableAlign = 'start' | 'center' | 'end'
export type TableSort = 'none' | 'ascending' | 'descending'
/** `sort` は、押した列の次の向き。 */
export type SortChangeEvent = CustomEvent<{ sort: 'ascending' | 'descending' }>

const sorts: readonly unknown[] = ['none', 'ascending', 'descending'] satisfies TableSort[]

/**
 * Not a Lit element and without a shadow root: there are thousands of cells, and 1,000 rows would take
 * half as long again to show. The row styles its cells.
 */
abstract class Cell extends HTMLElement {
  protected abstract readonly cellRole: string

  /** 中身を寄せる向き。`end` では、数字の幅もそろえる */
  get align(): TableAlign {
    return (this.getAttribute('align') ?? 'start') as TableAlign
  }

  set align(align: TableAlign | undefined) {
    this.write('align', align)
  }

  connectedCallback() {
    this.updateRole()
  }

  /** @internal */
  updateRole() {
    this.setAttribute('role', this.cellRole)
  }

  protected write(name: string, value: string | number | boolean | null | undefined) {
    if (value == null) this.removeAttribute(name)
    else this.setAttribute(name, `${value}`)
  }
}

/** 表のセル。 */
@customElement('lzt-table-cell')
export class TableCell extends Cell {
  protected readonly cellRole = 'cell'
}

/** 列の見出し。本文の行に置くと、その行の見出しになる。 */
@customElement('lzt-table-header')
export class TableHeader extends Cell {
  static observedAttributes = ['sort', 'colspan', 'rowspan']
  private static styles = [
    css`
      ${unsafeCSS(internalTokens)}
    `,
    css`
      ${unsafeCSS(styles)}
    `
  ]

  protected get cellRole() {
    return this.parentElement?.slot === 'header' ? 'columnheader' : 'rowheader'
  }

  /** この列での行の順。付けると見出しがボタンになる。押しても、部品は値を変えない */
  get sort(): TableSort | undefined {
    return (this.getAttribute('sort') ?? undefined) as TableSort | undefined
  }

  set sort(sort: TableSort | undefined) {
    this.write('sort', sort)
  }

  /** 何列にまたがるか */
  get colSpan(): number {
    return this.span('colspan')
  }

  set colSpan(columns: number | undefined) {
    this.write('colspan', columns)
  }

  /** 何行にまたがるか。見出しの行だけで使える */
  get rowSpan(): number {
    return this.span('rowspan')
  }

  set rowSpan(rows: number | undefined) {
    this.write('rowspan', rows)
  }

  attributeChangedCallback(name: string) {
    if (name === 'sort') return this.showSort()
    const isColumn = name === 'colspan'
    const span = isColumn ? this.colSpan : this.rowSpan
    this.style[isColumn ? 'gridColumn' : 'gridRow'] = span > 1 ? `span ${span}` : ''
    this.write(`aria-${name}`, span > 1 ? span : null)
  }

  private span(name: string) {
    return Math.max(1, Math.trunc(Number(this.getAttribute(name))) || 1)
  }

  // Only what can be pressed needs a shadow root: a button in the light DOM would be in the way of the framework
  private showSort() {
    const sort = sorts.includes(this.sort) ? this.sort! : null
    this.write('aria-sort', sort)
    if (!sort && !this.shadowRoot) return
    if (!this.shadowRoot) adoptStyles(this.attachShadow({ mode: 'open', delegatesFocus: true }), TableHeader.styles)
    render(sort ? this.renderButton(sort) : html`<slot></slot>`, this.shadowRoot!)
  }

  private renderButton(sort: TableSort) {
    return html`
      <button type="button" @click="${this.handleClick}">
        <span><slot></slot></span>
        <svg
          class="${sort}"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path
            d="${{ none: 'm5 6 3-3 3 3M5 10l3 3 3-3', ascending: 'M8 13V3M4 7l4-4 4 4', descending: 'M8 3v10M4 9l4 4 4-4' }[sort]}"
          ></path>
        </svg>
      </button>
    `
  }

  private handleClick = () => {
    const sort = this.sort === 'ascending' ? 'descending' : 'ascending'
    this.dispatchEvent(new CustomEvent('sortchange', { detail: { sort }, bubbles: true }) satisfies SortChangeEvent)
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'lzt-table-cell': TableCell
    'lzt-table-header': TableHeader
  }
}

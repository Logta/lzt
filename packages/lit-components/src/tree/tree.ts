import { css, html, nothing, svg, unsafeCSS, type PropertyValues } from 'lit'
import { customElement, property } from 'lit/decorators.js'
import { BaseElement } from '../utils/base-element.js'
import itemStyles from './tree-item.css?inline'
import treeStyles from './tree.css?inline'

/** `value` は、利用者が押した項目の値。 */
export type ItemPressEvent = CustomEvent<{ value: string }>

/** How long the letters of a search belong together. */
const searchTime = 500

const itemsIn = (parent: Element) =>
  [...parent.children].filter(child => child instanceof TreeItem).filter(item => !item.hidden)

/** ツリーの項目。子の項目は、そのまま中に置く。 */
@customElement('lzt-tree-item')
export class TreeItem extends BaseElement {
  static override styles = [
    ...BaseElement.styles,
    css`
      ${unsafeCSS(itemStyles)}
    `
  ]

  /** この項目を表す値 */
  @property()
  value = ''

  /** 項目の文言 */
  @property()
  label = ''

  /** 子を持てる。押すと、子を開閉する。子がまだ無くても付けられる */
  @property({ type: Boolean })
  expandable = false

  /** 子を見せているか */
  @property({ type: Boolean })
  open = false

  /** 今の項目。表示しているファイルなどに付ける */
  @property({ type: Boolean })
  current = false

  override connectedCallback() {
    super.connectedCallback()
    // Where it is in the tree
    this.requestUpdate()
  }

  static override get observedAttributes() {
    return [...super.observedAttributes, 'hidden']
  }

  override attributeChangedCallback(name: string, old: string | null, value: string | null) {
    super.attributeChangedCallback(name, old, value)
    if (name === 'hidden') this.sync()
  }

  private get row() {
    return this.renderRoot?.querySelector<HTMLElement>('.row')
  }

  override focus(options?: FocusOptions) {
    this.row?.focus(options)
  }

  /** @internal Not on the host: one with tabindex="-1" takes what is inside it, the children, out of the Tab order as well. */
  setReachable(isReachable: boolean) {
    if (this.row) this.row.tabIndex = isReachable ? 0 : -1
  }

  /** @internal */
  get level(): number {
    const parent = this.parentElement
    return parent instanceof TreeItem ? parent.level + 1 : 1
  }

  /** @internal */
  toggle() {
    this.open = !this.open
    this.dispatchEvent(new CustomEvent('openchange', { detail: { open: this.open }, bubbles: true }))
  }

  protected override updated() {
    // Not as an attribute in the template, which the content security policy of an app can forbid
    this.row!.style.setProperty('--level', `${this.level - 1}`)
    this.sync()
  }

  // In a page that was there before the components, the tree is still a plain element here. It updates by itself
  private sync = () => {
    ;(this.closest('lzt-tree') as Partial<Tree> | null)?.sync?.()
  }

  override render() {
    return html`
      <div
        class="row ${this.current ? 'current' : ''}"
        role="treeitem"
        aria-level="${this.level}"
        aria-expanded="${this.expandable ? `${this.open}` : nothing}"
        aria-current="${this.current ? 'true' : nothing}"
      >
        <svg
          class="${this.expandable ? '' : 'leaf'} ${this.open ? 'open' : ''}"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          ${this.expandable ? svg`<path d="m6 4 4 4-4 4"></path>` : nothing}
        </svg>
        <slot name="prefix"></slot>
        <span class="label">${this.label}</span>
      </div>
      ${this.expandable && this.open ? html`<div role="group"><slot @slotchange="${this.sync}"></slot></div>` : nothing}
    `
  }
}

/** 入れ子の一覧。項目は `lzt-tree-item` で書く。 */
@customElement('lzt-tree')
export class Tree extends BaseElement {
  static override styles = [
    ...BaseElement.styles,
    css`
      ${unsafeCSS(treeStyles)}
    `
  ]

  /** 一覧の名前。画面には出さず、読み上げに使う */
  @property()
  label = ''

  // The one that had the focus last
  private active?: TreeItem

  private isSyncing = false

  private search = { text: '', time: 0 }

  constructor() {
    super()
    this.addEventListener('click', this.handleClick)
    this.addEventListener('focusin', this.handleFocusin)
    this.addEventListener('keydown', this.handleKeydown)
  }

  override connectedCallback() {
    super.connectedCallback()
    this.setAttribute('role', 'tree')
  }

  protected override updated(changed: PropertyValues<this>) {
    if (!changed.has('label')) return
    if (this.label) this.setAttribute('aria-label', this.label)
    else if (changed.get('label')) this.removeAttribute('aria-label')
  }

  /** The items that are shown, from top to bottom. */
  private get shown() {
    const walk = (parent: Element): TreeItem[] =>
      itemsIn(parent).flatMap(item => [item, ...(item.expandable && item.open ? walk(item) : [])])
    return walk(this)
  }

  /** @internal Keeps exactly one item in the order of the Tab key. Once for all items that change together. */
  sync() {
    if (this.isSyncing) return
    this.isSyncing = true
    queueMicrotask(() => {
      this.isSyncing = false
      this.updateReachable()
    })
  }

  private updateReachable() {
    const { shown } = this
    const reachable = shown.find(item => item === this.active) ?? shown.find(item => item.current) ?? shown[0]
    for (const item of this.querySelectorAll('lzt-tree-item')) item.setReachable(item === reachable)
  }

  private press(item: TreeItem) {
    if (item.expandable) return item.toggle()
    const { value } = item
    this.dispatchEvent(new CustomEvent('itempress', { detail: { value }, bubbles: true }) satisfies ItemPressEvent)
  }

  private handleClick = (event: MouseEvent) => {
    const item = (event.target as Element).closest('lzt-tree-item')
    if (!item || event.defaultPrevented) return
    item.focus()
    this.press(item)
  }

  private handleFocusin = (event: FocusEvent) => {
    if (!(event.target instanceof TreeItem)) return
    this.active = event.target
    this.sync()
  }

  private handleKeydown = (event: KeyboardEvent) => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return
    const item = event.target
    if (!(item instanceof TreeItem)) return
    if (event.key === 'Enter' || event.key === ' ') this.press(item)
    else {
      const next = this.target(item, event.key)
      if (next === undefined) return
      next?.focus()
    }
    event.preventDefault()
  }

  /** Where a key leads: `null` if it has done its work, or has nowhere to go, and `undefined` if it is not for the tree. */
  private target(item: TreeItem, key: string): TreeItem | null | undefined {
    const { shown } = this
    const index = shown.indexOf(item)
    const isOpen = item.expandable && item.open
    const isMirrored = getComputedStyle(this).direction === 'rtl'
    switch (key) {
      case 'ArrowDown':
        return shown[index + 1] ?? null
      case 'ArrowUp':
        return shown[index - 1] ?? null
      case 'Home':
        return shown[0] ?? null
      case 'End':
        return shown[shown.length - 1] ?? null
      case isMirrored ? 'ArrowLeft' : 'ArrowRight':
        if (isOpen) return itemsIn(item)[0] ?? null
        if (item.expandable) item.toggle()
        return null
      case isMirrored ? 'ArrowRight' : 'ArrowLeft':
        if (!isOpen) return item.parentElement instanceof TreeItem ? item.parentElement : null
        item.toggle()
        return null
      default:
        return key.length === 1 ? this.find(shown, index, key) : undefined
    }
  }

  /** The same letter again goes on to the next item, and more letters make the search narrower. */
  private find(shown: TreeItem[], index: number, letter: string) {
    const now = performance.now()
    const text = (now - this.search.time < searchTime ? this.search.text : '') + letter.toLowerCase()
    this.search = { text, time: now }
    const isRepeated = text === letter.toLowerCase().repeat(text.length)
    const wanted = isRepeated ? letter.toLowerCase() : text
    const from = isRepeated ? index + 1 : index
    const order = [...shown.slice(from), ...shown.slice(0, from)]
    return order.find(({ label }) => label.toLowerCase().startsWith(wanted)) ?? null
  }

  override render() {
    return html`<slot @slotchange="${() => this.sync()}"></slot>`
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'lzt-tree': Tree
    'lzt-tree-item': TreeItem
  }
}

import { css, html, nothing, unsafeCSS, type PropertyValues } from 'lit'
import { customElement, property } from 'lit/decorators.js'
import { BaseElement } from '../utils/base-element.js'
import tabStyles from './tab.css?inline'
import tabsStyles from './tabs.css?inline'

/** `value` は、利用者が閉じようとしたタブの値。 */
export type TabCloseEvent = CustomEvent<{ value: string }>

/** タブ。`lzt-tabs` の中に置く。 */
@customElement('lzt-tab')
export class Tab extends BaseElement {
  static override styles = [
    ...BaseElement.styles,
    css`
      ${unsafeCSS(tabStyles)}
    `
  ]

  /** このタブを表す値。並びの中で重ならないようにする */
  @property()
  value = ''

  /** 利用者が閉じられるようにする。部品はタブを取り除かず、`tabclose` でアプリに頼む */
  @property({ type: Boolean })
  closable = false

  override connectedCallback() {
    super.connectedCallback()
    this.setAttribute('role', 'tab')
  }

  protected override updated(changed: PropertyValues<this>) {
    if (changed.has('closable')) {
      if (this.closable) this.setAttribute('aria-keyshortcuts', 'Delete')
      else this.removeAttribute('aria-keyshortcuts')
    }
    // The framework can set it after the tab is in the page
    if (changed.has('value')) this.closest('lzt-tabs')?.sync()
  }

  // What is in a tab is not told to assistive technology, so the mark is only for the pointer. The key is for everyone
  override render() {
    return html`
      <span class="text"><slot></slot></span>
      ${
        this.closable
          ? html`<span class="close" aria-hidden="true">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
                <path d="m4.5 4.5 7 7m0-7-7 7"></path>
              </svg>
            </span>`
          : nothing
      }
    `
  }
}

/** タブの並び。中身の切り替えは、`change` を受けてアプリがする。 */
@customElement('lzt-tabs')
export class Tabs extends BaseElement {
  static override styles = [
    ...BaseElement.styles,
    css`
      ${unsafeCSS(tabsStyles)}
    `
  ]

  /** 並びの名前。画面には出さず、読み上げに使う */
  @property()
  label = ''

  /** 選んでいるタブの値 */
  @property()
  value = ''

  // Closed with the key: when the app removes it, the focus would be lost
  private closing?: Tab

  constructor() {
    super()
    this.addEventListener('click', this.handleClick)
    this.addEventListener('auxclick', this.handleAuxclick)
    this.addEventListener('keydown', this.handleKeydown)
  }

  override connectedCallback() {
    super.connectedCallback()
    this.setAttribute('role', 'tablist')
  }

  private get tabs() {
    return [...this.children].filter(child => child instanceof Tab)
  }

  protected override updated(changed: PropertyValues<this>) {
    if (changed.has('label')) {
      if (this.label) this.setAttribute('aria-label', this.label)
      else if (changed.get('label')) this.removeAttribute('aria-label')
    }
    if (changed.has('value')) this.sync()
  }

  /** @internal */
  sync() {
    const { tabs } = this
    const selected = tabs.find(tab => tab.value === this.value)
    const reachable = selected ?? tabs[0]
    for (const tab of tabs) {
      tab.setAttribute('aria-selected', `${tab === selected}`)
      tab.tabIndex = tab === reachable ? 0 : -1
    }
    if (selected) this.reveal(selected)
    if (this.closing && !this.closing.isConnected) {
      this.closing = undefined
      if (!document.activeElement || document.activeElement === document.body) reachable?.focus()
    }
  }

  // Not scrollIntoView(), which scrolls the page as well
  private reveal(tab: Tab) {
    const list = this.getBoundingClientRect()
    const { left, right } = tab.getBoundingClientRect()
    if (left < list.left) this.scrollLeft += left - list.left
    else if (right > list.right) this.scrollLeft += right - list.right
  }

  private select(tab: Tab) {
    tab.focus()
    if (tab.value === this.value) return
    this.value = tab.value
    this.sync()
    this.dispatchEvent(new Event('change', { bubbles: true }))
  }

  private close(tab: Tab) {
    const { value } = tab
    this.dispatchEvent(new CustomEvent('tabclose', { detail: { value }, bubbles: true }) satisfies TabCloseEvent)
  }

  private tabOf(event: Event) {
    return this.tabs.find(tab => event.composedPath().includes(tab))
  }

  private handleClick = (event: MouseEvent) => {
    const tab = this.tabOf(event)
    if (!tab) return
    const isClose = event.composedPath().some(node => node instanceof Element && node.matches('.close'))
    if (isClose && tab.closable) this.close(tab)
    else this.select(tab)
  }

  private handleAuxclick = (event: MouseEvent) => {
    const tab = this.tabOf(event)
    if (event.button === 1 && tab?.closable) this.close(tab)
  }

  private handleKeydown = (event: KeyboardEvent) => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    const { tabs } = this
    const index = tabs.indexOf(event.target as Tab)
    const tab = tabs[index]
    if (!tab) return
    if (event.key === 'Delete') {
      if (!tab.closable) return
      this.closing = tab
      this.close(tab)
    } else {
      const forward = getComputedStyle(this).direction === 'rtl' ? 'ArrowLeft' : 'ArrowRight'
      const backward = forward === 'ArrowLeft' ? 'ArrowRight' : 'ArrowLeft'
      const next = {
        [forward]: (index + 1) % tabs.length,
        [backward]: (index - 1 + tabs.length) % tabs.length,
        Home: 0,
        End: tabs.length - 1,
        Enter: index,
        ' ': index
      }[event.key]
      if (next === undefined) return
      this.select(tabs[next]!)
    }
    event.preventDefault()
  }

  override render() {
    return html`<slot @slotchange="${() => this.sync()}"></slot>`
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'lzt-tab': Tab
    'lzt-tabs': Tabs
  }
}

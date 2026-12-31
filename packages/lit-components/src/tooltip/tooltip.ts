import { css, html, unsafeCSS } from 'lit'
import { customElement } from 'lit/decorators.js'
import { BaseElement } from '../utils/base-element.js'
import styles from './tooltip.css?inline'

const gap = 4
const edge = 8
const showDelay = 300
// Enough to cross the gap between the element and the text
const hideDelay = 150

const operable = 'button, input:not([type=hidden]), select, textarea, a[href], [tabindex]'

/** 囲んだ要素の短い説明。文言は `content` の slot に書く */
@customElement('lzt-tooltip')
export class Tooltip extends BaseElement {
  static override styles = [
    ...BaseElement.styles,
    css`
      ${unsafeCSS(styles)}
    `
  ]

  private timer?: ReturnType<typeof setTimeout>
  private isHovered = false
  private isFocused = false
  private described?: Element
  private descriptions: Element[] = []

  constructor() {
    super()
    this.addEventListener('pointerenter', this.handleEnter)
    this.addEventListener('pointerleave', this.handleLeave)
    this.addEventListener('focusin', this.handleFocus)
    this.addEventListener('focusout', this.handleBlur)
  }

  override connectedCallback() {
    super.connectedCallback()
    if (this.hasUpdated) void this.describe()
  }

  override disconnectedCallback() {
    super.disconnectedCallback()
    this.isHovered = this.isFocused = false
    this.hide()
    this.removeDescription()
  }

  private get tip() {
    return this.renderRoot.querySelector<HTMLElement>('[role=tooltip]')
  }

  private assigned(selector: string) {
    return this.renderRoot.querySelector<HTMLSlotElement>(selector)?.assignedElements({ flatten: true }) ?? []
  }

  private get trigger() {
    return this.assigned('slot:not([name])')[0]
  }

  private handleEnter = ({ pointerType }: PointerEvent) => {
    if (pointerType === 'touch') return
    this.isHovered = true
    this.schedule(this.show, showDelay)
  }

  private handleLeave = () => {
    this.isHovered = false
    if (this.isFocused) clearTimeout(this.timer)
    else this.schedule(this.hide, hideDelay)
  }

  private handleFocus = (event: FocusEvent) => {
    // A press focuses too, but its user knows the element already
    if (!(event.composedPath()[0] as Element).matches(':focus-visible')) return
    this.isFocused = true
    this.show()
  }

  private handleBlur = () => {
    this.isFocused = false
    if (!this.isHovered) this.hide()
  }

  private schedule(action: () => void, delay: number) {
    clearTimeout(this.timer)
    this.timer = setTimeout(action, delay)
  }

  private show = () => {
    clearTimeout(this.timer)
    const { tip } = this
    if (!this.isConnected || !tip || tip.matches(':popover-open')) return
    if (!this.assigned('slot[name=content]').some(element => element.textContent?.trim())) return
    // The element may have replaced its description since
    void this.describe()
    tip.showPopover?.()
    addEventListener('keydown', this.handleKeydown, true)
    addEventListener('pointerdown', this.handlePress, true)
    if (CSS.supports('position-area: top')) return
    addEventListener('scroll', this.place, true)
    addEventListener('resize', this.place)
    this.place()
  }

  private hide = () => {
    clearTimeout(this.timer)
    removeEventListener('keydown', this.handleKeydown, true)
    removeEventListener('pointerdown', this.handlePress, true)
    removeEventListener('scroll', this.place, true)
    removeEventListener('resize', this.place)
    if (this.tip?.matches(':popover-open')) this.tip.hidePopover()
  }

  // On the window, because a hovered element does not get the keys
  private handleKeydown = (event: KeyboardEvent) => {
    // Safari has isComposing false for a key of the input method, but keyCode 229
    if (event.key !== 'Escape' || event.isComposing || event.keyCode === 229) return
    // Only the text goes away, not also a dialog around it
    event.preventDefault()
    event.stopPropagation()
    this.hide()
  }

  private handlePress = (event: Event) => {
    if (!event.composedPath().includes(this.tip!)) this.hide()
  }

  /** The place without CSS anchor positioning. */
  private place = () => {
    const tip = this.tip!
    const trigger = this.trigger?.getBoundingClientRect()
    if (!trigger) return
    tip.style.setProperty('position-area', 'none')
    tip.style.margin = '0'
    tip.style.inset = '0 auto auto 0'
    const { offsetWidth: width, offsetHeight: height } = tip
    const left = Math.max(
      edge,
      Math.min(trigger.left + (trigger.width - width) / 2, document.documentElement.clientWidth - width - edge)
    )
    const top = trigger.top >= height + gap ? trigger.top - height - gap : trigger.bottom + gap
    tip.style.inset = `${top}px auto auto ${left}px`
  }

  /**
   * Connects the text to the element that gets the focus. It may be in the shadow root of a component,
   * where no id reaches, but a reference to an element of the page does.
   */
  private describe = async () => {
    const { trigger } = this
    if (trigger?.localName.includes('-')) {
      await customElements.whenDefined(trigger.localName)
      await (trigger as Partial<BaseElement>).updateComplete
    }
    if (!this.isConnected || trigger !== this.trigger) return
    const target = trigger?.shadowRoot?.querySelector(operable) ?? trigger
    if (target !== this.described) this.removeDescription()
    if (!target || !('ariaDescribedByElements' in target)) return
    const others = (target.ariaDescribedByElements ?? []).filter(element => !this.descriptions.includes(element))
    this.described = target
    this.descriptions = this.assigned('slot[name=content]')
    target.ariaDescribedByElements = [...others, ...this.descriptions]
  }

  private removeDescription() {
    const { described, descriptions } = this
    this.described = undefined
    this.descriptions = []
    const others = described?.ariaDescribedByElements?.filter(element => !descriptions.includes(element))
    if (described) described.ariaDescribedByElements = others?.length ? others : null
  }

  override render() {
    return html`
      <slot @slotchange="${this.describe}"></slot>
      <div role="tooltip" popover="manual"><slot name="content" @slotchange="${this.describe}"></slot></div>
    `
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'lzt-tooltip': Tooltip
  }
}

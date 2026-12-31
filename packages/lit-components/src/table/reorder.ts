import { html, nothing } from 'lit'
import { TableRow } from './table-row.js'
import type { Table } from './table.js'

/** どちらも、見出しを除いて 0 から数える。`to` は、動かす行を除いた並びでの位置。 */
export type RowMoveEvent = CustomEvent<{ from: number; to: number }>

const gap = 4
const edge = 8
/** A press that moves less than this is a click. */
const threshold = 5
/** How close to the edge of what scrolls the pointer has to be. */
const scrollZone = 48
/** In pixels per second, at the edge. It grows further outside. */
const scrollSpeed = 900

const moves: { text: string; target: (index: number, last: number) => number }[] = [
  { text: '先頭へ', target: () => 0 },
  { text: '上へ', target: index => index - 1 },
  { text: '下へ', target: index => index + 1 },
  { text: '末尾へ', target: (_, last) => last }
]

const top = (row: TableRow) => row.getBoundingClientRect().top

/** Everything around the element that can scroll it, from the inside to the page. */
function scrollersOf(element: Element) {
  const found: Element[] = []
  for (
    let node: Element | null = element;
    node;
    node = node.assignedSlot ?? node.parentElement ?? (node.getRootNode() as ShadowRoot).host ?? null
  ) {
    if (node !== document.body && /auto|scroll/.test(getComputedStyle(node).overflowY)) found.push(node)
  }
  // A dialog that is open holds the page still
  const isHeld = [document.documentElement, document.body].some(node => getComputedStyle(node).overflowY === 'hidden')
  const page = document.scrollingElement
  if (page && !isHeld && !found.includes(page)) found.push(page)
  return found
}

/**
 * Lets the user move the rows of a table, by dragging or by buttons. It only asks for the move:
 * the rows belong to the app, and a framework would not know of a row that moved without it.
 */
export class Reorder {
  private press?: { row: TableRow; pointer: number; x: number; y: number }
  private drag?: { row: TableRow; y: number; scrollers: Element[]; frame: number; time: number }
  private open?: { row: TableRow; index: number }
  /** What was asked for, until the app has changed the rows. */
  private asked?: { row: TableRow; to: number }
  private message = ''

  constructor(
    private host: Table,
    private part: (id: string) => HTMLElement,
    private rows: () => TableRow[]
  ) {
    // Not in the shadow root: happy-dom, where apps test their screens, does not send events through slots
    host.addEventListener('pointerdown', this.handlePointerdown)
    host.addEventListener('click', this.handleClick)
  }

  /** Ends whatever goes on, without a move. */
  stop() {
    this.endPress()
    this.close()
    this.asked = undefined
  }

  /** The app added, removed or moved rows. */
  rowsChanged() {
    this.endPress()
    const { asked, open } = this
    this.asked = undefined
    const rows = this.rows()
    // An app without keys for its rows may have written them anew
    const moved = asked && (rows.includes(asked.row) ? asked.row : rows[asked.to])
    if (!open) {
      if (moved) void this.keepFocus(moved)
      return
    }
    const row = rows.includes(open.row) ? open.row : moved
    if (!row) {
      const hadFocus = this.hasFocus
      this.close()
      if (hadFocus) rows[Math.min(open.index, rows.length - 1)]?.focusHandle()
      return
    }
    this.open = { row, index: rows.indexOf(row) }
    if (row !== open.row) void row.updateComplete.then(() => row.showExpanded(this.open?.row === row))
    if (moved) row.scrollIntoView({ block: 'nearest', behavior: 'instant' })
    this.place()
    this.host.requestUpdate()
  }

  private handlePointerdown = (event: PointerEvent) => {
    const row = this.rowOfHandle(event)
    if (!row || event.button !== 0 || !event.isPrimary) return
    this.endPress()
    this.press = { row, pointer: event.pointerId, x: event.clientX, y: event.clientY }
    addEventListener('pointermove', this.handlePointermove)
    addEventListener('pointerup', this.handlePointerup)
    addEventListener('pointercancel', this.handlePointercancel)
  }

  private handleClick = (event: Event) => {
    const row = this.rowOfHandle(event)
    if (!row) return
    if (this.open?.row === row) this.close(true)
    else void this.show(row)
  }

  /** The row whose handle the event is on. A table in a cell takes care of its own. */
  private rowOfHandle(event: Event) {
    const path = event.composedPath()
    const row = path.find(node => node instanceof TableRow)
    return row && path.some(node => row.isHandle(node)) && this.rows().includes(row) ? row : undefined
  }

  private ask(row: TableRow, to: number) {
    const from = this.rows().indexOf(row)
    if (from < 0 || from === to) return
    this.asked = { row, to }
    // Not after the app has moved the row, which may take until a server has answered
    this.say(`${to + 1}行目に移動しました`)
    this.host.dispatchEvent(new CustomEvent('rowmove', { detail: { from, to }, bubbles: true }) satisfies RowMoveEvent)
  }

  private say(message: string) {
    this.message = message
    this.host.requestUpdate()
  }

  /** An element that is moved in the page loses the focus. If the user went on elsewhere, it stays there. */
  private async keepFocus(row: TableRow) {
    await row.updateComplete
    const active = (this.host.getRootNode() as Document | ShadowRoot).activeElement ?? document.activeElement
    if (active && active !== document.body && active !== row) return
    row.focusHandle()
    row.scrollIntoView({ block: 'nearest', behavior: 'instant' })
  }

  // Dragging

  private handlePointermove = (event: PointerEvent) => {
    const { press } = this
    if (!press || event.pointerId !== press.pointer) return
    if (this.drag) this.drag.y = event.clientY
    else if (Math.hypot(event.clientX - press.x, event.clientY - press.y) >= threshold) this.startDrag(press.row, event)
  }

  private startDrag(row: TableRow, event: PointerEvent) {
    this.close()
    this.say('')
    const scroll = this.part('scroll')
    // Not from the start, which would take the click away from the handle. And not to the handle:
    // its row is not rendered any more once it has scrolled out of sight
    scroll.setPointerCapture(event.pointerId)
    scroll.classList.add('dragging')
    row.showDragged(true)
    this.drag = { row, y: event.clientY, scrollers: scrollersOf(scroll), frame: 0, time: performance.now() }
    addEventListener('keydown', this.handleKeydown, true)
    this.followPointer(this.drag.time)
  }

  // For every frame, because the rows also move below a pointer that rests
  private followPointer = (time: number) => {
    const { drag } = this
    if (!drag) return
    this.scrollNearEdge(drag, Math.min(100, Math.max(0, time - drag.time)))
    drag.time = time
    this.showLine(drag)
    drag.frame = requestAnimationFrame(this.followPointer)
  }

  /** What of the element can be seen. The header covers the start of the table. */
  private visible(element: Element) {
    if (element === document.scrollingElement) return { start: 0, end: innerHeight }
    const box = element.getBoundingClientRect()
    const header = element === this.part('scroll') ? this.part('head').offsetHeight : 0
    return { start: Math.max(0, box.top + header), end: Math.min(innerHeight, box.bottom) }
  }

  private scrollNearEdge({ y, scrollers }: { y: number; scrollers: Element[] }, elapsed: number) {
    for (const scroller of scrollers) {
      const { start, end } = this.visible(scroller)
      const zone = Math.min(scrollZone, (end - start) / 4)
      const depth = y < start + zone ? y - start - zone : Math.max(0, y - end + zone)
      if (!depth || zone <= 0) continue
      const distance =
        Math.sign(depth) * Math.ceil((Math.min(3, Math.abs(depth) / zone) * scrollSpeed * elapsed) / 1000)
      const before = scroller.scrollTop
      scroller.scrollBy({ top: distance, behavior: 'instant' })
      if (scroller.scrollTop !== before) return
    }
  }

  /** Where the row would go: before which of the rows, and as which one of the others. */
  private targetOf({ row, y }: { row: TableRow; y: number }) {
    const rows = this.rows()
    const { start, end } = this.visible(this.part('scroll'))
    const within = Math.min(Math.max(y, start), end)
    const next = rows.findIndex(other => {
      const box = other.getBoundingClientRect()
      return box.height > 0 && box.top + box.height / 2 > within
    })
    const before = next < 0 ? rows.length : next
    const from = rows.indexOf(row)
    return { next: rows[before], from, to: before > from ? before - 1 : before }
  }

  private showLine(drag: { row: TableRow; y: number }) {
    const { next, from, to } = this.targetOf(drag)
    const line = this.part('line')
    const body = this.part('body')
    line.hidden = from === to
    // Within the rows also at their end, where it would make the table scroll further
    line.style.top = `${Math.max(0, (next ? top(next) - body.getBoundingClientRect().top : body.offsetHeight) - 2)}px`
  }

  private handlePointerup = (event: PointerEvent) => {
    const { press, drag } = this
    if (!press || event.pointerId !== press.pointer) return
    if (!drag) return this.endPress()
    drag.y = event.clientY
    const { to } = this.targetOf(drag)
    this.swallowClick()
    this.endPress()
    // Safari does not focus a button that is pressed
    drag.row.focusHandle()
    this.ask(drag.row, to)
  }

  private handlePointercancel = (event: PointerEvent) => {
    if (event.pointerId === this.press?.pointer) this.endPress()
  }

  /** The release after dragging is a click too, for some browsers on the handle. */
  private swallowClick() {
    const swallow = (event: Event) => {
      event.preventDefault()
      event.stopPropagation()
    }
    addEventListener('click', swallow, { capture: true, once: true })
    setTimeout(() => removeEventListener('click', swallow, true))
  }

  private endPress() {
    const { press, drag } = this
    this.press = this.drag = undefined
    removeEventListener('pointermove', this.handlePointermove)
    removeEventListener('pointerup', this.handlePointerup)
    removeEventListener('pointercancel', this.handlePointercancel)
    if (!press || !drag) return
    cancelAnimationFrame(drag.frame)
    removeEventListener('keydown', this.handleKeydown, true)
    const scroll = this.part('scroll')
    if (scroll.hasPointerCapture(press.pointer)) scroll.releasePointerCapture(press.pointer)
    scroll.classList.remove('dragging')
    const line = this.host.renderRoot.querySelector<HTMLElement>('#line')
    if (line) line.hidden = true
    drag.row.showDragged(false)
  }

  // The buttons, which do the same without dragging

  private async show(row: TableRow) {
    this.close()
    this.open = { row, index: this.rows().indexOf(row) }
    this.say('')
    await this.host.updateComplete
    if (this.open?.row !== row) return
    row.showExpanded(true)
    // jsdom has no popovers, and apps test their screens there
    this.part('moves').showPopover?.()
    addEventListener('keydown', this.handleKeydown, true)
    addEventListener('pointerdown', this.handlePressOutside, true)
    addEventListener('scroll', this.place, true)
    addEventListener('resize', this.place)
    this.place()
    this.buttons.find(button => button.ariaDisabled !== 'true')?.focus({ preventScroll: true })
  }

  private close(withFocus = false) {
    const { open } = this
    if (!open) return
    this.open = undefined
    removeEventListener('keydown', this.handleKeydown, true)
    removeEventListener('pointerdown', this.handlePressOutside, true)
    removeEventListener('scroll', this.place, true)
    removeEventListener('resize', this.place)
    open.row.showExpanded(false)
    if (withFocus) open.row.focusHandle()
    this.host.requestUpdate()
  }

  private get buttons() {
    return [...this.host.renderRoot.querySelectorAll<HTMLElement>('#moves button')]
  }

  private get hasFocus() {
    return this.buttons.includes(this.host.shadowRoot!.activeElement as HTMLElement)
  }

  /**
   * Not by CSS anchor positioning: the handle is in the shadow root of its row, where no anchor name reaches.
   * By the row, because the browser may not have rendered the handle yet.
   */
  private place = () => {
    if (!this.open) return
    const menu = this.part('moves')
    const row = this.open.row.getBoundingClientRect()
    const { offsetWidth: width, offsetHeight: height } = menu
    const below = row.bottom + gap
    const y = below + height + edge > innerHeight ? row.top - height - gap : below
    const within = (at: number, space: number) => Math.max(edge, Math.min(at, space - edge))
    menu.style.inset = `${within(y, innerHeight - height)}px auto auto ${within(row.left + gap, document.documentElement.clientWidth - width)}px`
  }

  // On the window, because the focus can be anywhere while the pointer drags
  private handleKeydown = (event: KeyboardEvent) => {
    // Safari has isComposing false for a key of the input method, but keyCode 229
    if (event.key !== 'Escape' || event.isComposing || event.keyCode === 229) return
    // Only this ends, not also a dialog around it
    event.preventDefault()
    event.stopPropagation()
    if (this.drag) this.endPress()
    else this.close(true)
  }

  private handlePressOutside = (event: Event) => {
    const path = event.composedPath()
    // The click on the handle closes them by itself
    if (!path.includes(this.part('moves')) && !path.some(node => this.open?.row.isHandle(node))) this.close()
  }

  // Goes on from the handle
  private handleMenuKeydown = (event: KeyboardEvent) => {
    if (event.key !== 'Tab') return
    const { buttons } = this
    if (event.composedPath()[0] === buttons[event.shiftKey ? 0 : buttons.length - 1]) this.close(true)
  }

  private handleMove(index: number, target: number) {
    if (this.open && target !== index) this.ask(this.open.row, target)
  }

  render() {
    return html`
      ${this.open ? this.renderMenu(this.open) : nothing}
      <div id="status" role="status">${this.message}</div>
    `
  }

  private renderMenu({ row, index }: { row: TableRow; index: number }) {
    const last = this.rows().length - 1
    // Not disabled, which would lose the focus when the row arrives at the end
    return html`
      <div id="moves" popover="manual" role="group" aria-label="${row.handleLabel}" @keydown="${this.handleMenuKeydown}">
        ${moves.map(({ text, target }) => {
          const to = Math.max(0, Math.min(target(index, last), last))
          return html`<button type="button" aria-disabled="${to === index ? 'true' : nothing}" @click="${() => this.handleMove(index, to)}">${text}</button>`
        })}
      </div>
    `
  }
}

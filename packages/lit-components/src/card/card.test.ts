import { describe, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import { axeViolations, mount, settle } from '../test/utils'
import './card'
import type { Card } from './card'

const part = (host: Element, selector: string) => host.shadowRoot!.querySelector<HTMLElement>(selector)!
const box = (element: Element) => element.getBoundingClientRect()
const bodyPadding = (host: Element) => getComputedStyle(part(host, '#body')).paddingLeft

describe('lzt-card', () => {
  it.each([
    ['none', '0px'],
    ['sm', '12px'],
    ['md', '16px'],
    ['lg', '24px']
  ])('has the padding %s', async (padding, expected) => {
    expect(bodyPadding(await mount(`<lzt-card padding="${padding}">x</lzt-card>`))).toBe(expected)
  })

  it('has the padding md unless told otherwise', async () => {
    expect(bodyPadding(await mount('<lzt-card>x</lzt-card>'))).toBe('16px')
    expect(bodyPadding(await mount('<lzt-card padding="valueOf">x</lzt-card>'))).toBe('16px')
    const card = await mount<Card>('<lzt-card padding="lg">x</lzt-card>')
    Object.assign(card, { padding: undefined })
    await settle()
    expect(bodyPadding(card)).toBe('16px')
  })

  it('shows the header and the footer only while they have content', async () => {
    const card = await mount('<lzt-card>x</lzt-card>')
    const shown = () => ['header', 'footer'].map(name => box(part(card, name)).height > 0)
    expect(shown()).toEqual([false, false])
    card.insertAdjacentHTML('beforeend', '<h3 slot="header">見出し</h3><button slot="footer">開く</button>')
    await settle()
    expect(shown()).toEqual([true, true])
    card.querySelector('button')!.remove()
    await settle()
    expect(shown()).toEqual([true, false])
  })

  it.each([
    ['no styles', ''],
    ['the reset of Tailwind', '@layer base { h2, h6 { font-size: inherit; font-weight: inherit } }'],
    ['styles for its own headings', 'h2, h6 { margin: 7px; font-size: 30px; font-weight: 400; line-height: 3 }']
  ])('gives the heading of any level the same look in an app with %s', async (_, styles) => {
    const page = await mount(`<div><style>${styles}</style>
      <lzt-card><h2 slot="header">見出し</h2>x</lzt-card><lzt-card><h6 slot="header">見出し</h6>x</lzt-card>
    </div>`)
    for (const heading of page.querySelectorAll('h2, h6')) {
      const { marginTop, fontSize, fontWeight, lineHeight } = getComputedStyle(heading)
      expect({ marginTop, fontSize, fontWeight, lineHeight }).toEqual({
        marginTop: '0px',
        fontSize: '18px',
        fontWeight: '700',
        lineHeight: '27px'
      })
    }
  })

  it('has no margin of its own', async () => {
    expect(getComputedStyle(await mount('<lzt-card>x</lzt-card>')).margin).toBe('0px')
  })

  it('clips the content to its corners only without padding', async () => {
    const overflow = async (padding: string) =>
      getComputedStyle(part(await mount(`<lzt-card padding="${padding}">x</lzt-card>`), '#card')).overflow
    expect(await overflow('none')).not.toBe('visible')
    // Otherwise the focus ring of a control near the edge would be cut off
    expect(await overflow('md')).toBe('visible')
  })

  it('lines up the footers of cards with the same height', async () => {
    const card = (text: string) => `<lzt-card>${text}<button slot="footer">開く</button></lzt-card>`
    const row = await mount(
      `<div style="display: grid; grid-template-columns: 1fr 1fr">${card('x')}${card('x<br>x<br>x')}</div>`
    )
    const [first, second] = [...row.children].map(host => box(part(host, 'footer')).bottom)
    expect(first).toBeCloseTo(second)
  })

  it('lets the content reach the bottom of cards with the same height', async () => {
    const page = await mount(`<div style="display: grid; grid-template-columns: 1fr 1fr; width: 400px">
      <lzt-card><div style="height: 100%">short</div></lzt-card>
      <lzt-card><div style="height: 200px">tall</div></lzt-card>
    </div>`)
    expect([...page.children].map(card => (card.firstElementChild as HTMLElement).offsetHeight)).toEqual([200, 200])
  })

  it('does not grow wider than its place', async () => {
    const page = await mount(
      `<div style="width: 200px"><lzt-card><h3 slot="header">${'a'.repeat(80)}</h3>${'b'.repeat(80)}</lzt-card></div>`
    )
    const card = page.firstElementChild!
    expect(card.scrollWidth).toBeLessThanOrEqual(200)
    expect(box(card.querySelector('h3')!).right).toBeLessThanOrEqual(box(card).right)
  })

  it('lets a link in the heading cover the whole card, below the other controls', async () => {
    const page = await mount(`<ul>
      <style>.cover::after { content: ''; position: absolute; inset: 0 } .above { position: relative }</style>
      <li><lzt-card><h3 slot="header"><a class="cover" href="#invoice">INV-001</a></h3>本文<button class="above" slot="footer">複製</button></lzt-card></li>
    </ul>`)
    const pressed: string[] = []
    page.addEventListener('click', event => {
      event.preventDefault()
      pressed.push((event.target as Element).localName)
    })
    const card = page.querySelector('lzt-card')!
    await userEvent.click(card, { position: { x: box(card).width - 5, y: box(card).height / 2 } })
    await userEvent.click(page.querySelector('button')!)
    // The link must not reach beyond its card
    const { left, bottom } = box(card)
    expect(document.elementFromPoint(left + 5, bottom + 5)?.closest('lzt-card') ?? null).toBeNull()
    expect(pressed).toEqual(['a', 'button'])
    expect(await axeViolations(page)).toEqual([])
  })

  it('can be hidden, and has no role of its own', async () => {
    const card = await mount('<lzt-card hidden>x</lzt-card>')
    expect(getComputedStyle(card).display).toBe('none')
    expect(card.hasAttribute('role')).toBe(false)
  })
})

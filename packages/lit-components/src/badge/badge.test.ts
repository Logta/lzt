import { describe, expect, it } from 'vitest'
import { contrast } from '../test/tokens-doc'
import { axeViolations, mount, settle } from '../test/utils'
import './badge'
import type { Badge } from './badge'

const tones = ['neutral', 'accent', 'danger', 'success', 'warning'] as const
const inner = (host: Element) => host.shadowRoot!.querySelector('span')!

/** The channels of a computed color from 0 to 1. The canvas resolves color-mix() as well. */
function channels(color: string) {
  const context = document.createElement('canvas').getContext('2d')!
  context.fillStyle = color
  context.fillRect(0, 0, 1, 1)
  return [...context.getImageData(0, 0, 1, 1).data].slice(0, 3).map(value => value / 255)
}
function look(host: Element) {
  const { backgroundColor, borderTopColor, color } = getComputedStyle(inner(host))
  return { backgroundColor, borderTopColor, color }
}

describe('lzt-badge', () => {
  it('gives every tone its own look', async () => {
    const looks = []
    for (const tone of tones) looks.push(JSON.stringify(look(await mount(`<lzt-badge tone="${tone}">x</lzt-badge>`))))
    expect(new Set(looks).size).toBe(tones.length)
  })

  it('has a border in every tone, so that all have the same size', async () => {
    const page = await mount(`<div>${tones.map(tone => `<lzt-badge tone="${tone}">x</lzt-badge>`).join('')}</div>`)
    const badges = [...page.children].map(badge => inner(badge))
    expect(badges.map(badge => getComputedStyle(badge).borderWidth)).toEqual(tones.map(() => '1px'))
    expect(new Set(badges.map(badge => badge.offsetHeight)).size).toBe(1)
  })

  it('is neutral unless told otherwise', async () => {
    const neutral = look(await mount('<lzt-badge tone="neutral">x</lzt-badge>'))
    expect(look(await mount('<lzt-badge>x</lzt-badge>'))).toEqual(neutral)
    expect(look(await mount('<lzt-badge tone="constructor">x</lzt-badge>'))).toEqual(neutral)
    const badge = await mount<Badge>('<lzt-badge tone="danger">x</lzt-badge>')
    Object.assign(badge, { tone: undefined })
    await settle()
    expect(look(badge)).toEqual(neutral)
  })

  it.each(['light', 'dark'])('has readable text in every tone of the %s theme', async theme => {
    const page = await mount(
      `<div data-lzt-theme="${theme}">${tones.map(tone => `<lzt-badge tone="${tone}">${tone}</lzt-badge>`).join('')}</div>`
    )
    for (const badge of page.children) {
      const { backgroundColor, color } = look(badge)
      expect(contrast(channels(color), channels(backgroundColor)), badge.textContent).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('follows the colors of the app', async () => {
    const before = look(await mount('<lzt-badge tone="success">x</lzt-badge>'))
    const page = await mount(
      '<div style="--lzt-color-success: rgb(1, 2, 3)"><lzt-badge tone="success">x</lzt-badge></div>'
    )
    expect(look(page.firstElementChild!).borderTopColor).toBe('rgb(1, 2, 3)')
    expect(look(page.firstElementChild!).backgroundColor).not.toBe(before.backgroundColor)
  })

  it('puts an icon before the text, and keeps split text together', async () => {
    const badge = await mount('<lzt-badge><svg slot="prefix" aria-hidden="true"></svg></lzt-badge>')
    // The way React writes `FPS: {fps}`
    badge.append('FPS: ', '60')
    await settle()
    const range = document.createRange()
    const box = (node: Node) => {
      range.selectNodeContents(node)
      return range.getBoundingClientRect()
    }
    expect(badge.querySelector('svg')!.getBoundingClientRect().right).toBeLessThan(box(badge.childNodes[1]).left)
    expect(box(badge.childNodes[2]).left - box(badge.childNodes[1]).right).toBeLessThan(1)
  })

  it('is as small as its text, and wraps instead of running over', async () => {
    const page = await mount(
      `<div style="width: 120px; font-size: 40px"><lzt-badge>x</lzt-badge><lzt-badge>${'長い文言'.repeat(8)}</lzt-badge></div>`
    )
    const [short, long] = [...page.children].map(badge => badge.getBoundingClientRect())
    expect(short.height).toBeLessThanOrEqual(24)
    expect(long.width).toBeLessThanOrEqual(120)
    expect(long.height).toBeGreaterThan(40)
  })

  it('can be hidden, and has no role of its own', async () => {
    const badge = await mount('<lzt-badge hidden>x</lzt-badge>')
    expect(getComputedStyle(badge).display).toBe('none')
    expect(badge.hasAttribute('role')).toBe(false)
    expect(await axeViolations(await mount('<p>請求書 <lzt-badge tone="success">支払い済み</lzt-badge></p>'))).toEqual(
      []
    )
  })
})

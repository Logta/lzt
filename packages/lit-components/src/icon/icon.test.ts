import { afterEach, describe, expect, it, vi } from 'vitest'
import { axeViolations, mount, settle } from '../test/utils'
import '../badge/badge'
import '../button/button'
import '../text-field/text-field'
import './icon'
import type { Icon } from './icon'
import { iconNames } from './icons'

const drawing = (host: Element) => host.shadowRoot!.querySelector('svg')
const box = (element: Element) => {
  const { x, y, width, height } = element.getBoundingClientRect()
  return [x, y, width, height].map(value => Math.round(value * 100) / 100)
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('lzt-icon', () => {
  it('draws every icon', async () => {
    const page = await mount(`<div>${iconNames.map(name => `<lzt-icon name="${name}"></lzt-icon>`).join('')}</div>`)
    const drawn = [...page.children].filter(icon => {
      const shapes = [...drawing(icon)!.children] as SVGGraphicsElement[]
      return (
        shapes.length > 0 &&
        shapes.every(shape => {
          const { width, height } = shape.getBBox()
          return width + height > 0
        })
      )
    })
    expect(drawn.map(icon => icon.getAttribute('name'))).toEqual([...iconNames])
    expect(new Set([...page.children].map(icon => drawing(icon)!.innerHTML)).size).toBe(49)
  })

  it('draws nothing for a name it does not know, and says so once', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const page = await mount(
      `<div>${['nope', 'nope', 'constructor', ''].map(name => `<lzt-icon name="${name}"></lzt-icon>`).join('')}<lzt-icon></lzt-icon></div>`
    )
    expect([...page.children].map(drawing)).toEqual([null, null, null, null, null])
    expect(warn.mock.calls.map(([message]) => message.match(/"(.*?)"/)[1])).toEqual(['nope', 'constructor'])
  })

  it('is hidden from screen readers, unless it has a label', async () => {
    const page = await mount(
      '<p>x <lzt-icon name="check"></lzt-icon><lzt-icon name="check" label="完了"></lzt-icon></p>'
    )
    const [plain, labelled] = [...page.children].map(icon => drawing(icon)!)
    expect(['aria-hidden', 'role', 'aria-label'].map(name => plain.getAttribute(name))).toEqual(['true', null, null])
    expect(['aria-hidden', 'role', 'aria-label'].map(name => labelled.getAttribute(name))).toEqual([
      null,
      'img',
      '完了'
    ])
    expect(await axeViolations(page)).toEqual([])
  })

  it('follows changes, and takes undefined as not given', async () => {
    const icon = await mount<Icon>('<lzt-icon name="play" label="再生"></lzt-icon>')
    const play = drawing(icon)!.innerHTML
    Object.assign(icon, { name: 'pause', label: '一時停止' })
    await settle()
    expect(drawing(icon)!.innerHTML).not.toBe(play)
    expect(drawing(icon)!.getAttribute('aria-label')).toBe('一時停止')
    Object.assign(icon, { label: undefined })
    await settle()
    expect(drawing(icon)!.getAttribute('aria-hidden')).toBe('true')
    const warn = vi.spyOn(console, 'warn')
    Object.assign(icon, { name: undefined })
    await settle()
    expect([drawing(icon), warn.mock.calls]).toEqual([null, []])
  })

  it('has the size and the color of the text around it, and leaves the line as high as it was', async () => {
    const line = (content: string) => `<p style="font: 20px/1.5 sans-serif; color: rgb(1, 2, 3)">あx${content}</p>`
    const { height } = (await mount(line(''))).getBoundingClientRect()
    const page = await mount(line('<lzt-icon name="check"></lzt-icon>'))
    const icon = page.firstElementChild!
    expect(box(icon).slice(2)).toEqual([25, 25])
    expect(box(drawing(icon)!)).toEqual(box(icon))
    expect(getComputedStyle(drawing(icon)!).stroke).toBe('rgb(1, 2, 3)')
    expect(page.getBoundingClientRect().height).toBe(height)
    icon.toggleAttribute('hidden', true)
    expect(getComputedStyle(icon).display).toBe('none')
  })

  it.each([
    ...['xs', 'sm', 'md', 'lg'].flatMap(size => [
      `<lzt-button size="${size}">ICON追加</lzt-button>`,
      `<lzt-button size="${size}" aria-label="追加">ICON</lzt-button>`
    ]),
    '<lzt-text-field label="検索">ICON</lzt-text-field>',
    '<lzt-badge>ICON完了</lzt-badge>'
  ])('sits where a plain svg would in %s', async markup => {
    const look = async (icon: string) => {
      const host = await mount(markup.replace('ICON', icon))
      await settle()
      return [box(host.querySelector('[slot]')!), box(host)]
    }
    expect(await look('<lzt-icon slot="prefix" name="plus"></lzt-icon>')).toEqual(
      await look('<svg slot="prefix" viewBox="0 0 24 24"></svg>')
    )
  })

  it('gives way to the spinner of a loading button', async () => {
    const button = await mount('<lzt-button loading><lzt-icon slot="prefix" name="plus"></lzt-icon>追加</lzt-button>')
    expect(box(button.querySelector('lzt-icon')!).slice(2)).toEqual([0, 0])
  })
})

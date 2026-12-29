import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import { axeViolations, emulate, forcesColors, mount, pointerAway, settle } from '../test/utils'
import './button'
import type { Button } from './button'

const inner = (host: Button) => host.shadowRoot!.querySelector('button')!
const variants = ['solid', 'outline', 'ghost'] as const
const tones = ['neutral', 'accent', 'danger', 'success'] as const
const combinations = variants.flatMap(variant => tones.map(tone => ({ variant, tone })))

/** What the variant, tone and size decide about the visible button. */
function look(host: Button) {
  const button = inner(host)
  button.style.transition = 'none'
  const { backgroundColor, color, borderTopColor, minHeight, fontSize, paddingLeft } = getComputedStyle(button)
  return { backgroundColor, color, borderTopColor, minHeight, fontSize, paddingLeft }
}
const lookOf = async (attributes: string) => look(await mount<Button>(`<lzt-button ${attributes}>x</lzt-button>`))

beforeEach(pointerAway)
afterEach(() => vi.restoreAllMocks())

describe('lzt-button', () => {
  it('gives every variant and tone its own look', async () => {
    const looks = []
    for (const { variant, tone } of combinations) looks.push(JSON.stringify(await lookOf(`variant="${variant}" tone="${tone}"`)))
    expect(new Set(looks).size).toBe(combinations.length)
  })

  it('is outline, neutral and md unless told otherwise', async () => {
    const standard = await lookOf('variant="outline" tone="neutral" size="md"')
    expect(await lookOf('')).toEqual(standard)
    expect(await lookOf('variant="nope" tone="nope" size="nope"')).toEqual(standard)
    // Not a name of ours, but every object has it
    expect(await lookOf('variant="toString" tone="constructor" size="valueOf"')).toEqual(standard)

    const button = await mount<Button>('<lzt-button variant="solid" tone="danger" size="lg">x</lzt-button>')
    Object.assign(button, { variant: undefined, tone: undefined, size: undefined })
    await settle()
    expect(look(button)).toEqual(standard)
  })

  it.each([['sm', 32, '14px'], ['md', 40, '16px'], ['lg', 48, '18px']])('has the height and text of size %s', async (size, height, text) => {
    for (const variant of variants) {
      const button = await mount<Button>(`<lzt-button variant="${variant}" size="${size}">x</lzt-button>`)
      expect(inner(button).getBoundingClientRect().height).toBe(height)
      expect(look(button).fontSize).toBe(text)
    }
  })

  // The click target and the focus ring are those of the inner button
  it('is as wide as the app makes it, and as wide as its content otherwise', async () => {
    const page = await mount(`
      <div style="width: 300px">
        <lzt-button>x</lzt-button>
        <lzt-button style="width: 100%">x</lzt-button>
        <div style="display: grid; grid-template-columns: 1fr 1fr"><lzt-button>x</lzt-button><lzt-button size="sm">x</lzt-button></div>
        <div style="display: flex"><lzt-button style="flex: 1">x</lzt-button></div>
      </div>
    `)
    const widths = [...page.querySelectorAll<Button>('lzt-button')].map(button => inner(button).getBoundingClientRect().width)
    expect(widths[0]).toBeLessThan(60)
    expect(widths.slice(1)).toEqual([300, 150, 150, 300])
  })

  it('grows instead of cutting off text that wraps', async () => {
    const button = await mount<Button>('<lzt-button style="width: 80px">several words that wrap</lzt-button>')
    expect(inner(button).scrollHeight).toBeLessThanOrEqual(inner(button).getBoundingClientRect().height)
    expect(inner(button).getBoundingClientRect().height).toBeGreaterThan(40)
  })

  it('puts prefix and suffix around the text', async () => {
    const button = await mount<Button>(
      '<lzt-button><i slot="suffix">after</i><span>text</span><i slot="prefix">before</i></lzt-button>'
    )
    const left = (selector: string) => button.querySelector(selector)!.getBoundingClientRect().left
    expect(left('[slot=prefix]')).toBeLessThan(left('span'))
    expect(left('span')).toBeLessThan(left('[slot=suffix]'))
  })

  it('is square and centered with only an icon', async () => {
    const button = await mount<Button>('<lzt-button aria-label="Close"><svg slot="prefix" aria-hidden="true"></svg></lzt-button>')
    const box = inner(button).getBoundingClientRect()
    const icon = button.querySelector('svg')!.getBoundingClientRect()
    expect([box.width, box.height]).toEqual([40, 40])
    expect(icon.left - box.left).toBeCloseTo(box.right - icon.right, 1)
  })

  it('dispatches a native click', async () => {
    const button = await mount<Button>('<lzt-button>x</lzt-button>')
    const onClick = vi.fn()
    button.addEventListener('click', onClick)
    await userEvent.click(button)
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('is clicked when it is held down at its edge', async () => {
    const button = await mount<Button>('<lzt-button size="lg">a rather long label for a button</lzt-button>')
    const onClick = vi.fn()
    button.addEventListener('click', onClick)
    await userEvent.click(button, { position: { x: 1, y: 24 }, delay: 300 })
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('dispatches button-click with the original event', async () => {
    const button = await mount<Button>('<lzt-button>x</lzt-button>')
    const onClick = vi.fn()
    button.addEventListener('button-click', event => onClick((event as CustomEvent).detail.originalEvent.type))
    inner(button).click()
    expect(onClick).toHaveBeenCalledExactlyOnceWith('click')
  })

  it('activates with Enter and Space', async () => {
    const button = await mount<Button>('<lzt-button>x</lzt-button>')
    const onClick = vi.fn()
    button.addEventListener('click', onClick)
    button.focus()
    await userEvent.keyboard('{Enter}')
    await userEvent.keyboard(' ')
    await settle()
    expect(onClick).toHaveBeenCalledTimes(2)
  })

  it('does nothing while disabled', async () => {
    const button = await mount<Button>('<lzt-button disabled>x</lzt-button>')
    const onClick = vi.fn()
    button.addEventListener('click', onClick)
    button.addEventListener('button-click', onClick)
    inner(button).click()
    button.click()
    expect(inner(button).disabled).toBe(true)
    expect(onClick).not.toHaveBeenCalled()
  })

  it('does not submit the surrounding form when type is button', async () => {
    const form = await mount<HTMLFormElement>('<form><lzt-button>x</lzt-button></form>')
    const onSubmit = vi.fn((event: Event) => event.preventDefault())
    form.addEventListener('submit', onSubmit)
    inner(form.querySelector('lzt-button')!).click()
    await settle()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it.each(combinations)('has no accessibility violations at rest, hovered and focused: $variant $tone', async ({ variant, tone }) => {
    const button = await mount<Button>(`<lzt-button variant="${variant}" tone="${tone}">Label</lzt-button>`)
    inner(button).style.transition = 'none'
    expect(await axeViolations(button)).toEqual([])
    await userEvent.hover(button)
    expect(await axeViolations(button)).toEqual([])
    await userEvent.unhover(button)
    button.focus()
    expect(await axeViolations(button)).toEqual([])
  })
})

describe('lzt-button focus and name', () => {
  it('receives focus through the host and an outer label', async () => {
    const root = await mount('<div><label for="b">label</label><lzt-button id="b">x</lzt-button></div>')
    const button = root.querySelector('lzt-button')!
    button.focus()
    expect(button.shadowRoot!.activeElement).toBe(inner(button))
    button.blur()
    await userEvent.click(root.querySelector('label')!)
    expect(button.shadowRoot!.activeElement).toBe(inner(button))
  })

  it('draws an outline for the keyboard, and none for the mouse', async () => {
    const root = await mount('<div><a href="#before">before</a><lzt-button>x</lzt-button></div>')
    const button = root.querySelector('lzt-button')!
    await userEvent.click(button)
    expect(button.shadowRoot!.activeElement).toBe(inner(button))
    expect(getComputedStyle(inner(button)).outlineStyle).toBe('none')
    expect(getComputedStyle(inner(button)).boxShadow).toBe('none')

    // Not from the button itself: in Firefox the focus would go on from there, out of the page
    root.querySelector('a')!.focus()
    await userEvent.keyboard('{Tab}')
    const { outlineStyle, outlineWidth, outlineOffset } = getComputedStyle(inner(button))
    expect([outlineStyle, outlineWidth, outlineOffset]).toEqual(['solid', '2px', '2px'])
  })

  it('passes the aria-label of the host on to the native button', async () => {
    const button = await mount<Button>('<lzt-button aria-label="Close"><svg slot="prefix" aria-hidden="true"></svg></lzt-button>')
    expect(inner(button).getAttribute('aria-label')).toBe('Close')
    expect(await axeViolations(button)).toEqual([])
    button.ariaLabel = 'Dismiss'
    await settle()
    expect(inner(button).getAttribute('aria-label')).toBe('Dismiss')
    button.removeAttribute('aria-label')
    await settle()
    expect(inner(button).hasAttribute('aria-label')).toBe(false)
  })

  it.each([
    ['aria-pressed', 'true', 'false'],
    ['aria-expanded', 'false', 'true'],
    ['aria-haspopup', 'listbox', 'dialog']
  ])('passes %s of the host on to the native button', async (name, before, after) => {
    const button = await mount<Button>(`<lzt-button ${name}="${before}">x</lzt-button>`)
    expect(inner(button).getAttribute(name)).toBe(before)
    expect(await axeViolations(button)).toEqual([])
    button.setAttribute(name, after)
    await settle()
    expect(inner(button).getAttribute(name)).toBe(after)
    button.removeAttribute(name)
    await settle()
    expect(inner(button).hasAttribute(name)).toBe(false)
  })
})

describe('lzt-button while loading', () => {
  it('does nothing when it is activated', async () => {
    const button = await mount<Button>('<lzt-button loading>x</lzt-button>')
    const onClick = vi.fn()
    button.addEventListener('click', onClick)
    button.addEventListener('button-click', onClick)
    await userEvent.click(button)
    button.click()
    button.focus()
    await userEvent.keyboard('{Enter}')
    await userEvent.keyboard(' ')
    expect(onClick).not.toHaveBeenCalled()
  })

  it('keeps the focus, says that it is busy and shows a spinner in place of the prefix', async () => {
    const button = await mount<Button>('<lzt-button><i slot="prefix">i</i>Save</lzt-button>')
    const icon = button.querySelector('i')!
    expect(inner(button).hasAttribute('aria-busy')).toBe(false)
    expect(inner(button).querySelector('.spinner')).toBeNull()
    button.focus()
    button.loading = true
    await settle()
    expect(button.shadowRoot!.activeElement).toBe(inner(button))
    expect(inner(button).getAttribute('aria-busy')).toBe('true')
    expect(inner(button).getAttribute('aria-disabled')).toBe('true')
    expect(inner(button).querySelector('.spinner')!.getBoundingClientRect().width).toBeGreaterThan(0)
    expect(icon.getBoundingClientRect().width).toBe(0)
    expect(await axeViolations(button)).toEqual([])
  })

  it('still submits when the click listener turns loading on', async () => {
    const form = await mount<HTMLFormElement>('<form><lzt-button type="submit">x</lzt-button></form>')
    const button = form.querySelector('lzt-button')!
    const onSubmit = vi.fn((event: Event) => event.preventDefault())
    form.addEventListener('submit', onSubmit)
    button.addEventListener('click', () => { button.loading = true })
    button.click()
    await settle()
    button.click()
    await settle()
    expect(onSubmit).toHaveBeenCalledOnce()
  })
})

describe('lzt-button with display settings of the system', () => {
  afterEach(() => emulate([]))

  it('stops the spinner with reduced motion', async () => {
    const button = await mount<Button>('<lzt-button loading>x</lzt-button>')
    const animation = () => getComputedStyle(inner(button).querySelector('.spinner')!).animationName
    expect(animation()).not.toBe('none')
    await emulate([{ name: 'prefers-reduced-motion', value: 'reduce' }])
    expect(animation()).toBe('none')
  })

  it.runIf(forcesColors).each(variants)('keeps a visible border and focus outline with forced colors: %s', async variant => {
    await emulate([{ name: 'forced-colors', value: 'active' }])
    const button = await mount<Button>(`<lzt-button variant="${variant}">x</lzt-button>`)
    await userEvent.keyboard('{Tab}')
    const { borderTopWidth, borderTopColor, backgroundColor, outlineStyle } = getComputedStyle(inner(button))
    expect(borderTopWidth).toBe('1px')
    expect(borderTopColor).not.toBe(backgroundColor)
    expect(borderTopColor).not.toBe('rgba(0, 0, 0, 0)')
    expect(outlineStyle).toBe('solid')
  })
})

describe('a pressed lzt-button', () => {
  const emulate = (features: { name: string, value: string }[]) =>
    (cdp() as unknown as { send(method: string, params: object): Promise<void> }).send('Emulation.setEmulatedMedia', { features })
  const pressable = combinations.filter(({ variant }) => variant !== 'solid')
  const border = (host: Button) => getComputedStyle(inner(host)).borderTopWidth

  it.each(pressable)('differs by its border and background, but not by its size: $variant $tone', async ({ variant, tone }) => {
    const buttons = await mount(`<div>${['', 'aria-pressed="false"', 'aria-pressed="true"'].map(pressed =>
      `<lzt-button variant="${variant}" tone="${tone}" ${pressed}>text</lzt-button>`).join('')}</div>`)
    const [none, off, on] = buttons.children as unknown as Button[]
    expect([look(off), border(off)]).toEqual([look(none), border(none)])
    expect([border(off), border(on)]).toEqual(['1px', '2px'])
    expect(look(on).backgroundColor).not.toBe(look(off).backgroundColor)
    const size = (host: Button) => [inner(host).getBoundingClientRect().width, inner(host).getBoundingClientRect().height]
    expect(size(on)).toEqual(size(off))
    // The look of the main action
    expect(look(on).backgroundColor).not.toBe((await lookOf('variant="solid" tone="accent"')).backgroundColor)
  })

  it('stays as the app chose it if it is solid', async () => {
    for (const tone of tones) {
      expect(await lookOf(`variant="solid" tone="${tone}" aria-pressed="true"`)).toEqual(await lookOf(`variant="solid" tone="${tone}"`))
    }
  })

  it('can be read in light and dark, also while hovered', async () => {
    for (const theme of ['light', 'dark']) {
      const page = await mount(`<main data-lzt-theme="${theme}" style="background: var(--lzt-color-bg)">${pressable.map(({ variant, tone }) =>
        `<lzt-button variant="${variant}" tone="${tone}" aria-pressed="true">x</lzt-button>`).join('')}</main>`)
      for (const button of page.querySelectorAll<Button>('lzt-button')) {
        inner(button).style.transition = 'none'
        await userEvent.hover(button)
        expect(await axeViolations(button)).toEqual([])
      }
    }
  })

  it.each(['outline', 'ghost'])('has a border in the color of a selection with forced colors: %s', async variant => {
    await emulate([{ name: 'forced-colors', value: 'active' }])
    try {
      const page = await mount(`<div><lzt-button variant="${variant}" aria-pressed="true">x</lzt-button><lzt-button variant="${variant}" aria-pressed="false">x</lzt-button><i style="color: Highlight"></i></div>`)
      const [on, off] = page.querySelectorAll<Button>('lzt-button')
      const highlight = getComputedStyle(page.querySelector('i')!).color
      expect([look(on).borderTopColor, border(on)]).toEqual([highlight, '2px'])
      expect([look(off).borderTopColor === highlight, border(off)]).toEqual([false, '1px'])
    } finally {
      await emulate([])
    }
  })
})

// A name is reported once per page, so each one is used in a single test of this file
describe('lzt-button deprecated names', () => {
  it.each([
    ['variant="default"', 'variant="solid" tone="neutral"'],
    ['variant="primary"', 'variant="solid" tone="accent"'],
    ['variant="secondary"', 'variant="outline" tone="neutral"'],
    ['variant="success"', 'variant="solid" tone="success"'],
    ['variant="danger"', 'variant="solid" tone="danger"'],
    ['size="small"', 'size="sm"'],
    ['size="medium"', 'size="md"'],
    ['size="large"', 'size="lg"']
  ])('%s looks like %s and is reported once', async (old, current) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const before = await lookOf(old)
    await lookOf(old)
    expect(warn).toHaveBeenCalledOnce()
    expect(warn.mock.calls[0][0]).toContain(old)
    expect(warn.mock.calls[0][0]).toContain(current)
    expect(await lookOf(current)).toEqual(before)
    expect(warn).toHaveBeenCalledOnce()
  })

  it('lets a given tone win over the one in an old variant', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    for (const tone of ['neutral', 'danger']) {
      expect(await lookOf(`variant="primary" tone="${tone}"`)).toEqual(await lookOf(`variant="solid" tone="${tone}"`))
    }
  })

  it('label is shown while the content is empty, and is reported once', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const slotOf = (button: Button) => inner(button).querySelector<HTMLSlotElement>('slot:not([name])')!
    const text = (button: Button) => slotOf(button).assignedNodes({ flatten: true }).map(node => node.textContent).join('').trim()
    expect(text(await mount<Button>('<lzt-button></lzt-button>'))).toBe('')
    expect(text(await mount<Button>('<lzt-button>Send</lzt-button>'))).toBe('Send')
    expect(warn).not.toHaveBeenCalled()
    expect(text(await mount<Button>('<lzt-button label="Save"></lzt-button>'))).toBe('Save')
    expect(text(await mount<Button>('<lzt-button label="Save">Send</lzt-button>'))).toBe('Send')
    expect(warn).toHaveBeenCalledOnce()
  })
})

describe('lzt-button in a form', () => {
  const formWith = async (content: string) => {
    const form = await mount<HTMLFormElement>(`<form id="f"><input name="title" required />${content}</form>`)
    const onSubmit = vi.fn((event: Event) => event.preventDefault())
    form.addEventListener('submit', onSubmit)
    const input = form.querySelector('input')!
    const button = form.querySelector('lzt-button')!
    return { form, input, button, onSubmit }
  }
  const click = async (button: Button) => {
    inner(button).click()
    await settle()
  }

  it('validates and submits with type submit', async () => {
    const { input, button, onSubmit } = await formWith('<lzt-button type="submit">x</lzt-button>')
    const onInvalid = vi.fn()
    input.addEventListener('invalid', onInvalid)
    await click(button)
    expect(onInvalid).toHaveBeenCalledOnce()
    expect(onSubmit).not.toHaveBeenCalled()

    input.value = 'a'
    await click(button)
    expect(onSubmit).toHaveBeenCalledOnce()
  })

  it('submits from the keyboard and from click() on the element', async () => {
    const { input, button, onSubmit } = await formWith('<lzt-button type="submit">x</lzt-button>')
    input.value = 'a'
    inner(button).focus()
    await userEvent.keyboard('{Enter}')
    await userEvent.keyboard(' ')
    await settle()
    button.click()
    await settle()
    expect(onSubmit).toHaveBeenCalledTimes(3)
  })

  it.each([
    ['the inner button', (button: Button) => inner(button).click()],
    ['click() on the element', (button: Button) => button.click()],
    ['its label', (button: Button) => userEvent.click(button.closest('label')!.querySelector('span')!)]
  ])('dispatches button-click together with the submission: %s', async (_name, activate) => {
    const { input, button, onSubmit } = await formWith(
      '<label><span>label</span><lzt-button type="submit">x</lzt-button></label>'
    )
    input.value = 'a'
    const onButtonClick = vi.fn()
    button.addEventListener('button-click', onButtonClick)
    await activate(button)
    await settle()
    expect(onButtonClick).toHaveBeenCalledOnce()
    expect(onSubmit).toHaveBeenCalledOnce()
  })

  it('ignores a click on the host outside the visible button', async () => {
    const { input, button, onSubmit } = await formWith(
      '<lzt-button type="submit" style="display: block; width: 300px; padding: 20px">x</lzt-button>'
    )
    input.value = 'a'
    const onButtonClick = vi.fn()
    button.addEventListener('button-click', onButtonClick)
    await userEvent.click(button, { position: { x: 290, y: 5 } })
    await settle()
    expect(onButtonClick).not.toHaveBeenCalled()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('can be cancelled from button-click through the original event', async () => {
    const { input, button, onSubmit } = await formWith('<lzt-button type="submit">x</lzt-button>')
    input.value = 'a'
    button.addEventListener('button-click', event => (event as CustomEvent).detail.originalEvent.preventDefault())
    await click(button)
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('resets the form with type reset', async () => {
    const { input, button } = await formWith('<lzt-button type="reset">x</lzt-button>')
    input.value = 'edited'
    await click(button)
    expect(input.value).toBe('')
  })

  it('follows the form attribute when it is outside the form', async () => {
    const root = await mount<HTMLDivElement>('<div><form id="g"></form><lzt-button type="submit" form="g">x</lzt-button></div>')
    const onSubmit = vi.fn((event: Event) => event.preventDefault())
    root.querySelector('form')!.addEventListener('submit', onSubmit)
    await click(root.querySelector('lzt-button')!)
    expect(onSubmit).toHaveBeenCalledOnce()
  })

  it.each(['button', 'host', 'form'])('lets a click listener on the %s cancel the submission', async where => {
    const { form, input, button, onSubmit } = await formWith('<lzt-button type="submit">x</lzt-button>')
    input.value = 'a'
    const target = { button: inner(button), host: button, form }[where]!
    target.addEventListener('click', event => event.preventDefault())
    await click(button)
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it.each([
    ['disabled attribute', '<lzt-button type="TYPE" disabled>x</lzt-button>'],
    ['disabled fieldset', '<fieldset disabled><lzt-button type="TYPE">x</lzt-button></fieldset>']
  ])('neither submits nor resets when disabled by a %s', async (_name, template) => {
    for (const type of ['submit', 'reset']) {
      const { input, button, onSubmit } = await formWith(template.replace('TYPE', type))
      input.value = 'kept'
      expect(inner(button).disabled).toBe(true)
      await click(button)
      button.click()
      await settle()
      expect(onSubmit).not.toHaveBeenCalled()
      expect(input.value).toBe('kept')
    }
  })

  // Wrappers pass optional props through, so undefined has to mean "not disabled"
  it('stays enabled when disabled is set to undefined', async () => {
    const { input, button, onSubmit } = await formWith('<lzt-button type="submit">x</lzt-button>')
    input.value = 'a'
    Object.assign(button, { disabled: undefined })
    await settle()
    expect(button.hasAttribute('disabled')).toBe(false)
    await click(button)
    expect(onSubmit).toHaveBeenCalledOnce()
  })

  it('works again after disabled is turned off from JavaScript', async () => {
    const { input, button, onSubmit } = await formWith('<lzt-button type="submit" disabled>x</lzt-button>')
    input.value = 'a'
    button.disabled = false
    await settle()
    await click(button)
    expect(onSubmit).toHaveBeenCalledOnce()
  })
})

import { describe, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import { axeViolations, mount, settle } from '../test/utils'
import './button'
import type { LztButton } from './button'

const inner = (host: LztButton) => host.shadowRoot!.querySelector('button')!
const variants = ['default', 'primary', 'secondary', 'success', 'danger'] as const

describe('lzt-button', () => {
  it('shows the slot content, and the label when the slot is empty', async () => {
    const button = await mount<LztButton>('<lzt-button label="Save"></lzt-button>')
    const slot = inner(button).querySelector('slot')!
    expect(slot.textContent).toBe('Save')

    const slotted = await mount<LztButton>('<lzt-button>Send</lzt-button>')
    const nodes = inner(slotted).querySelector('slot')!.assignedNodes()
    expect(nodes.map(node => node.textContent).join('')).toBe('Send')
  })

  it('reflects variant and size as classes on the native button', async () => {
    const button = await mount<LztButton>('<lzt-button variant="danger" size="large">x</lzt-button>')
    expect([...inner(button).classList].sort()).toEqual(['danger', 'large'])
  })

  it('dispatches button-click with the original event', async () => {
    const button = await mount<LztButton>('<lzt-button>x</lzt-button>')
    const onClick = vi.fn()
    button.addEventListener('button-click', event => onClick((event as CustomEvent).detail.originalEvent.type))
    inner(button).click()
    expect(onClick).toHaveBeenCalledExactlyOnceWith('click')
  })

  it('activates with Enter and Space', async () => {
    const button = await mount<LztButton>('<lzt-button>x</lzt-button>')
    const onClick = vi.fn()
    button.addEventListener('button-click', onClick)
    inner(button).focus()
    await userEvent.keyboard('{Enter}')
    await userEvent.keyboard(' ')
    await settle()
    expect(onClick).toHaveBeenCalledTimes(2)
  })

  it('does nothing while disabled', async () => {
    const button = await mount<LztButton>('<lzt-button disabled>x</lzt-button>')
    const onClick = vi.fn()
    button.addEventListener('button-click', onClick)
    inner(button).click()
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

  it.each(variants)('has no accessibility violations: %s', async variant => {
    const button = await mount<LztButton>(`<lzt-button variant="${variant}">Label</lzt-button>`)
    expect(await axeViolations(button)).toEqual([])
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
  const click = async (button: LztButton) => {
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
    ['the inner button', (button: LztButton) => inner(button).click()],
    ['click() on the element', (button: LztButton) => button.click()],
    ['its label', (button: LztButton) => userEvent.click(button.closest('label')!.querySelector('span')!)]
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

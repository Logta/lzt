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

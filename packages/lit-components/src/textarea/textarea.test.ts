import { describe, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import { mount, settle } from '../test/utils'
import './textarea'
import type { Textarea } from './textarea'

const inner = (host: Element) => host.shadowRoot!.querySelector<HTMLTextAreaElement>('#control')!

describe('lzt-textarea', () => {
  it('passes the native attributes on', async () => {
    const field = await mount<Textarea>(
      '<lzt-textarea rows="7" placeholder="p" minlength="3" maxlength="4" readonly></lzt-textarea>'
    )
    const { rows, placeholder, minLength, maxLength, readOnly } = inner(field)
    expect([rows, placeholder, minLength, maxLength, readOnly]).toEqual([7, 'p', 3, 4, true])
  })

  it('adds a line with Enter instead of submitting', async () => {
    const form = await mount<HTMLFormElement>('<form><lzt-textarea name="x" label="x"></lzt-textarea></form>')
    const onSubmit = vi.fn((event: Event) => event.preventDefault())
    form.addEventListener('submit', onSubmit)
    form.querySelector('lzt-textarea')!.focus()
    await userEvent.keyboard('a{Enter}b')
    await settle()
    expect(form.querySelector('lzt-textarea')!.value).toBe('a\nb')
    expect(onSubmit).not.toHaveBeenCalled()
  })
})

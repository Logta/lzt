import { describe, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import { mount, settle } from '../test/utils'
import '../button/button'
import './text-field'
import type { TextField } from './text-field'

const inner = (host: Element) => host.shadowRoot!.querySelector<HTMLInputElement>('#control')!

describe('lzt-text-field', () => {
  it('passes the native attributes on', async () => {
    const field =
      await mount<TextField>(`<lzt-text-field type="number" placeholder="p" min="1" max="9" step="2" minlength="3"
      maxlength="4" pattern="a+" autocomplete="email" inputmode="numeric" readonly></lzt-text-field>`)
    const { type, placeholder, min, max, step, minLength, maxLength, pattern, inputMode, readOnly } = inner(field)
    expect({ type, placeholder, min, max, step, minLength, maxLength, pattern, inputMode, readOnly }).toEqual({
      type: 'number',
      placeholder: 'p',
      min: '1',
      max: '9',
      step: '2',
      minLength: 3,
      maxLength: 4,
      pattern: 'a+',
      inputMode: 'numeric',
      readOnly: true
    })
    expect(inner(field).getAttribute('autocomplete')).toBe('email')

    const plain = inner(await mount('<lzt-text-field></lzt-text-field>'))
    expect(plain.getAttributeNames().toSorted()).toEqual(
      ['class', 'id', 'type'].filter(name => plain.hasAttribute(name))
    )
  })

  it('treats a number as its text, also before the first rendering', () => {
    const field = document.createElement('lzt-text-field')
    Object.assign(field, { value: 1 })
    expect(field.value).toBe('1')
  })

  it('is a text input for an unknown type, and for one that is not text', async () => {
    for (const type of ['nope', 'checkbox', 'file']) {
      expect(inner(await mount(`<lzt-text-field type="${type}"></lzt-text-field>`)).type).toBe('text')
    }
  })

  it.each([
    ['type="email"', 'nope', 'typeMismatch'],
    ['pattern="[0-9]+"', 'abc', 'patternMismatch'],
    ['type="number" max="5"', '9', 'rangeOverflow'],
    ['minlength="3"', 'a', 'tooShort']
  ] as const)('checks %s, and shows the error on change', async (attributes, text, flag) => {
    const field = await mount<TextField>(`<lzt-text-field label="x" ${attributes}></lzt-text-field>`)
    inner(field).focus()
    await userEvent.keyboard(text)
    await settle()
    expect(field.validity[flag]).toBe(true)
    expect(inner(field).hasAttribute('aria-invalid')).toBe(false)
    inner(field).blur()
    await settle()
    expect(inner(field).getAttribute('aria-invalid')).toBe('true')
  })

  it('has the value of the native input right after it is set', async () => {
    const form = await mount<HTMLFormElement>(
      '<form><lzt-text-field name="x" type="number" required></lzt-text-field></form>'
    )
    const field = form.querySelector('lzt-text-field')!
    field.value = '12'
    expect([field.value, new FormData(form).get('x'), form.checkValidity()]).toEqual(['12', '12', true])
    field.value = 'abc'
    expect([field.value, new FormData(form).get('x'), form.checkValidity()]).toEqual(['', '', false])
    Object.assign(field, { value: undefined })
    expect(field.value).toBe('')
  })

  it('keeps an unfinished number while the app sets the value it was given', async () => {
    const field = await mount<TextField>('<lzt-text-field type="number"></lzt-text-field>')
    field.addEventListener('input', () => {
      field.value = field.value.slice()
    })
    inner(field).focus()
    await userEvent.keyboard('-5')
    expect(field.value).toBe('-5')
  })

  it('puts prefix and suffix around the input, and focuses it from them', async () => {
    const field = await mount<TextField>(
      '<lzt-text-field label="x"><i slot="suffix">円</i><i slot="prefix">¥</i></lzt-text-field>'
    )
    const left = (element: Element) => element.getBoundingClientRect().left
    const [suffix, prefix] = field.children
    expect(left(prefix)).toBeLessThan(left(inner(field)))
    expect(left(inner(field))).toBeLessThan(left(suffix))
    await userEvent.click(suffix)
    expect(field.shadowRoot!.activeElement).toBe(inner(field))
  })
})

describe('lzt-text-field: Enter', () => {
  const setup = async (button = '', attributes = '') => {
    const form = await mount<HTMLFormElement>(
      `<form><lzt-text-field name="x" label="x" ${attributes}></lzt-text-field>${button}</form>`
    )
    const events: string[] = []
    form.addEventListener('submit', event => {
      event.preventDefault()
      events.push('submit')
    })
    form.addEventListener('change', () => events.push('change'))
    const field = form.querySelector('lzt-text-field')!
    field.focus()
    return { form, field, events }
  }

  it('sends change and submits the form', async () => {
    const { events, field } = await setup()
    await userEvent.keyboard('a{Enter}')
    await settle()
    expect(events).toEqual(['change', 'submit'])
    inner(field).blur()
    await settle()
    expect(events).toEqual(['change', 'submit'])
  })

  it('checks the form first', async () => {
    const { events, field } = await setup('', 'required')
    await userEvent.keyboard('{Enter}')
    await settle()
    expect(events).toEqual([])
    expect(inner(field).getAttribute('aria-invalid')).toBe('true')
  })

  it('goes through the submit button, and does nothing while it is disabled', async () => {
    const { form, events } = await setup(
      '<button type="button">other</button><button name="by" value="b">send</button>'
    )
    let submitter: unknown
    form.addEventListener('submit', event => {
      submitter = event.submitter
    })
    await userEvent.keyboard('{Enter}')
    await settle()
    expect(events).toEqual(['submit'])
    expect(submitter).toBe(form.querySelector('[name=by]'))
    form.querySelector<HTMLButtonElement>('[name=by]')!.disabled = true
    await userEvent.keyboard('{Enter}')
    await settle()
    expect(events).toEqual(['submit'])
  })

  it('goes through an lzt-button of type submit', async () => {
    const { form, events } = await setup('<lzt-button type="submit">send</lzt-button>')
    const button = form.querySelector('lzt-button')!
    button.addEventListener('click', () => events.push('click'))
    await userEvent.keyboard('{Enter}')
    await settle()
    await settle()
    expect(events).toEqual(['click', 'submit'])
    button.disabled = true
    await settle()
    await userEvent.keyboard('{Enter}')
    await settle()
    expect(events).toEqual(['click', 'submit'])
  })

  it('can be cancelled by the app', async () => {
    const { field, events } = await setup()
    field.addEventListener('keydown', event => event.preventDefault())
    await userEvent.keyboard('{Enter}')
    await settle()
    expect(events).toEqual([])
  })

  it.each([
    ['isComposing', { isComposing: true }, 0],
    ['keyCode 229, as in Safari', { keyCode: 229 }, 0],
    ['neither', {}, 1]
  ])('while converting Japanese text does not submit: %s', async (_name, init, times) => {
    const { field, events } = await setup()
    inner(field).dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, composed: true, cancelable: true, ...init })
    )
    await settle()
    expect(events).toHaveLength(times)
  })

  it('does nothing without a form', async () => {
    const field = await mount<TextField>('<lzt-text-field label="x"></lzt-text-field>')
    const onError = vi.fn()
    addEventListener('error', onError, { once: true })
    field.focus()
    await userEvent.keyboard('{Enter}')
    await settle()
    expect(onError).not.toHaveBeenCalled()
  })
})

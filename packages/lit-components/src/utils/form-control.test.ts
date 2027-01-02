import { afterEach, describe, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import { axeViolations, emulate, mount, settle } from '../test/utils'
import '../text-field/text-field'
import '../textarea/textarea'
import '../switch/switch'
import '../checkbox/checkbox'
import '../slider/slider'
import '../select/select'
import '../combobox/combobox'
import type { Checkbox } from '../checkbox/checkbox'
import type { Combobox } from '../combobox/combobox'
import type { Select } from '../select/select'
import type { Slider } from '../slider/slider'
import type { Switch } from '../switch/switch'
import type { TextField } from '../text-field/text-field'
import type { Textarea } from '../textarea/textarea'

type Control = TextField | Textarea | Switch | Checkbox | Select | Combobox | Slider
const inner = (host: Element) => host.shadowRoot!.querySelector<HTMLInputElement | HTMLTextAreaElement>('#control')!
const part = (host: Element, id: string) => host.shadowRoot!.querySelector<HTMLElement>(id)!
const described = (host: Element) => (inner(host).getAttribute('aria-describedby') ?? '').split(' ').filter(Boolean)
const errorText = (host: Element) => {
  const slot = part(host, '#error slot') as HTMLSlotElement
  return !slot.hidden
    ? slot
        .assignedNodes({ flatten: true })
        .map(node => node.textContent)
        .join('')
        .trim()
    : ''
}

const type = (text: string) => (host: Element) => userEvent.fill(inner(host), text)
const pick = (index: number) => async (host: Element) => {
  await userEvent.click(inner(host))
  await userEvent.click(host.shadowRoot!.querySelectorAll('[role=option]')[index])
}
const textControl = {
  filled: 'a',
  initial: 'value="first"',
  first: 'first',
  none: '',
  content: '',
  fill: type('a'),
  clear: type('')
}
const checkedControl = {
  filled: 'on',
  initial: 'checked',
  first: 'on',
  none: null,
  content: '',
  fill: (host: Element) => userEvent.click(inner(host)),
  clear: async (host: Element) => {
    if ((host as Switch | Checkbox).checked) await userEvent.click(inner(host))
  }
}

/** What differs between the controls: how a user fills them in, and what the form then gets. */
const controls = [
  { tag: 'lzt-text-field', ...textControl },
  { tag: 'lzt-textarea', ...textControl },
  { tag: 'lzt-switch', ...checkedControl },
  { tag: 'lzt-checkbox', ...checkedControl },
  { tag: 'lzt-slider', ...textControl, filled: '70', initial: 'value="30"', first: '30', fill: type('70') },
  {
    tag: 'lzt-select',
    ...textControl,
    fill: pick(1),
    clear: pick(0),
    content:
      '<lzt-option value="">None</lzt-option><lzt-option value="a">A</lzt-option><lzt-option value="first">First</lzt-option>'
  },
  {
    tag: 'lzt-combobox',
    ...textControl,
    content: '<lzt-option value="a">Aa</lzt-option><lzt-option value="first">First</lzt-option>',
    fill: async (host: Element) => {
      await userEvent.fill(inner(host), 'aa')
      await settle()
      await userEvent.keyboard('{Enter}')
      await settle()
    }
  }
] as const

afterEach(() => vi.restoreAllMocks())

describe.each(controls)('$tag', ({ tag, filled, initial, first, none, content: options, fill, clear }) => {
  // A slider always has a value, so that nothing can be missing
  const itIfRequired = it.skipIf(tag === 'lzt-slider')
  const field = (attributes = '', content = '') => mount<Control>(`<${tag} ${attributes}>${options}${content}</${tag}>`)
  const inForm = async (attributes = '', wrap = (markup: string) => markup) => {
    const form = await mount<HTMLFormElement>(
      `<form>${wrap(`<${tag} name="x" ${attributes}>${options}</${tag}>`)}</form>`
    )
    const onSubmit = vi.fn((event: Event) => event.preventDefault())
    form.addEventListener('submit', onSubmit)
    return { form, host: form.querySelector<Control>(tag)!, onSubmit, data: () => new FormData(form).get('x') }
  }
  /** Fills the control in and takes it back, then leaves it. */
  const empty = async (host: Element) => {
    await fill(host)
    await clear(host)
    inner(host).blur()
    await settle()
  }

  describe('name and description', () => {
    it('is named by its own label, given as attribute or slot', async () => {
      const host = await field('label="Attribute"')
      expect(part(host, 'label').textContent).toContain('Attribute')
      expect(inner(host).labels![0]).toBe(part(host, 'label'))
      expect(await axeViolations(host)).toEqual([])

      const slotted = await field('label="Attribute"', '<b slot="label">Slot</b>')
      const slot = part(slotted, 'slot[name=label]') as HTMLSlotElement
      expect(slot.assignedNodes().map(node => node.textContent)).toEqual(['Slot'])
      expect(part(slotted, 'label').checkVisibility()).toBe(true)
      expect(await axeViolations(slotted)).toEqual([])
    })

    it('is named by an outer label or the aria-label of the host, unless it has its own', async () => {
      const root = await mount(`<div><label for="a">Outer</label><${tag} id="a"></${tag}></div>`)
      const host = root.querySelector<Control>(tag)!
      expect(inner(host).getAttribute('aria-label')).toBe('Outer')
      expect(await axeViolations(root)).toEqual([])
      host.ariaLabel = 'Host'
      await settle()
      expect(inner(host).getAttribute('aria-label')).toBe('Host')
      host.label = 'Own'
      await settle()
      expect(inner(host).hasAttribute('aria-label')).toBe(false)
    })

    it('reads only the text of a label around it', async () => {
      const root = await mount(`<label>Outer <${tag}><i slot="help">help</i></${tag}></label>`)
      expect(inner(root.querySelector(tag)!).getAttribute('aria-label')).toBe('Outer')
    })

    it('picks up an outer label that changed when it receives focus', async () => {
      const root = await mount(`<div><label for="a">Before</label><${tag} id="a"></${tag}></div>`)
      root.querySelector('label')!.textContent = 'After'
      root.querySelector<Control>(tag)!.focus()
      await settle()
      expect(inner(root.querySelector(tag)!).getAttribute('aria-label')).toBe('After')
    })

    it('refers to the help and the error only while they are shown', async () => {
      const host = await field('label="x"')
      expect(described(host)).toEqual([])
      host.help = 'help'
      await settle()
      expect(described(host)).toEqual(['help'])
      Object.assign(host, { error: 'wrong', invalid: true })
      await settle()
      expect(described(host)).toEqual(['help', 'error'])
      expect(errorText(host)).toBe('wrong')
      expect(await axeViolations(host)).toEqual([])
    })

    itIfRequired('says in text and to assistive technology that it is required', async () => {
      const host = await field('label="x" required')
      expect(part(host, 'label').innerText).toContain('必須')
      expect(inner(host).required || inner(host).getAttribute('aria-required') === 'true').toBe(true)
      expect(part(await field('label="x"'), 'label').innerText).not.toContain('必須')
    })
  })

  describe('focus', () => {
    it('comes through the host and an outer label', async () => {
      const root = await mount(`<div><label for="a">Outer</label><${tag} id="a"></${tag}></div>`)
      const host = root.querySelector<Control>(tag)!
      host.focus()
      expect(host.shadowRoot!.activeElement).toBe(inner(host))
      host.blur()
      await userEvent.click(root.querySelector('label')!)
      expect(host.shadowRoot!.activeElement).toBe(inner(host))
    })
  })

  describe('events', () => {
    it('sends one input and one change from the host, without detail', async () => {
      const root = await mount(`<div><${tag} label="x">${options}</${tag}></div>`)
      const events: string[] = []
      for (const eventType of ['input', 'change']) {
        root.addEventListener(eventType, event => {
          expect(event.target).toBe(root.firstElementChild)
          expect(event).not.toBeInstanceOf(CustomEvent)
          events.push(eventType)
        })
      }
      await fill(root.firstElementChild!)
      inner(root.firstElementChild!).blur()
      await settle()
      expect(events).toEqual(['input', 'change'])
    })

    it('has updated its value before the events, and sends none for a change by the app', async () => {
      const { host, data } = await inForm()
      const seen: unknown[] = []
      host.addEventListener('input', () => seen.push(data()))
      host.addEventListener('change', () => seen.push(data()))
      await fill(host)
      inner(host).blur()
      expect(seen).toEqual([filled, filled])
      Object.assign(host, 'checked' in host ? { checked: false } : { value: 'app' })
      await settle()
      expect(seen).toHaveLength(2)
    })
  })

  describe('form', () => {
    it('is part of the form data under a name given as attribute or property', async () => {
      const { form, host, data } = await inForm(initial)
      expect(data()).toBe(first)
      expect((await field()).hasAttribute('name')).toBe(false)
      document.body.replaceChildren(form)
      host.name = 'y'
      await settle()
      expect([data(), new FormData(form).get('y')]).toEqual([null, first])
    })

    itIfRequired('goes back to its initial value on reset, without events or an error', async () => {
      const { form, host, data } = await inForm(`${initial} required label="x"`)
      const onChange = vi.fn()
      await empty(host)
      expect(inner(host).getAttribute('aria-invalid')).toBe('true')
      host.addEventListener('change', onChange)
      form.reset()
      await settle()
      expect(data()).toBe(first)
      expect(inner(host).hasAttribute('aria-invalid')).toBe(false)
      expect(onChange).not.toHaveBeenCalled()

      const without = await inForm('required')
      await fill(without.host)
      without.form.reset()
      await settle()
      expect(without.data()).toBe(none)
      expect(inner(without.host).hasAttribute('aria-invalid')).toBe(false)
    })

    // React assigns the props that the element has a property for
    it('can be put into a form outside of it by the property form, as by the attribute', async () => {
      const page = await mount(
        `<div><form id="one"></form><form id="two"></form><${tag} name="x" form="one">${options}</${tag}></div>`
      )
      const [one, two] = page.querySelectorAll('form')
      const host = page.querySelector<Control>(tag)!
      expect(host.form).toBe(one)
      host.form = 'two'
      expect([host.form, host.getAttribute('form')]).toEqual([two, 'two'])
      host.form = undefined
      expect([host.form, host.hasAttribute('form')]).toEqual([null, false])
    })

    it('is left out while disabled by itself or a fieldset, and comes back', async () => {
      const { form, host, data } = await inForm(initial, markup => `<fieldset disabled>${markup}</fieldset>`)
      expect([data(), inner(host).disabled]).toEqual([null, true])
      host.disabled = true
      await settle()
      form.querySelector('fieldset')!.disabled = false
      await settle()
      expect([data(), inner(host).disabled]).toEqual([null, true])
      host.disabled = false
      await settle()
      expect([data(), inner(host).disabled]).toEqual([first, false])
    })

    it('restores a state kept by the browser', async () => {
      const { host, data } = await inForm()
      host.formStateRestoreCallback(filled)
      await settle()
      expect(data()).toBe(filled)
    })

    itIfRequired('stops the submission while a required value is missing, and focuses the control', async () => {
      const { form, host, onSubmit } = await inForm('required label="x"')
      expect(inner(host).hasAttribute('aria-invalid')).toBe(false)
      form.requestSubmit()
      await settle()
      expect(onSubmit).not.toHaveBeenCalled()
      expect(host.shadowRoot!.activeElement).toBe(inner(host))
      expect(inner(host).getAttribute('aria-invalid')).toBe('true')
      expect(errorText(host)).not.toBe('')
      expect(await axeViolations(host)).toEqual([])

      await fill(host)
      await settle()
      expect(inner(host).hasAttribute('aria-invalid')).toBe(false)
      expect(errorText(host)).toBe('')
      form.requestSubmit()
      expect(onSubmit).toHaveBeenCalledOnce()
    })

    itIfRequired('shows the error text of the app in place of the one of the browser', async () => {
      const { form, host } = await inForm('required error="own text"')
      expect(errorText(host)).toBe('')
      form.requestSubmit()
      await settle()
      expect(errorText(host)).toBe('own text')
    })

    itIfRequired('marks an error with an icon next to the text, whoever found it', async () => {
      const icon = (host: Element) => host.shadowRoot!.querySelector('#error svg')
      const byApp = (await inForm('error="taken"')).host
      expect(icon(byApp)).toBeNull()
      Object.assign(byApp, { invalid: true })
      await settle()
      expect(icon(byApp)!.getBoundingClientRect().width).toBeGreaterThan(0)
      expect(icon(byApp)!.getAttribute('aria-hidden')).toBe('true')

      const { form, host } = await inForm('required')
      expect(icon(host)).toBeNull()
      form.requestSubmit()
      await settle()
      expect(icon(host)!.getBoundingClientRect().width).toBeGreaterThan(0)
    })

    it('shows an error found by the app without stopping the submission', async () => {
      const { form, host, onSubmit } = await inForm('invalid error="taken"')
      expect(inner(host).getAttribute('aria-invalid')).toBe('true')
      expect(errorText(host)).toBe('taken')
      form.requestSubmit()
      expect(onSubmit).toHaveBeenCalledOnce()
    })

    itIfRequired('does not check a disabled control', async () => {
      const { form, onSubmit } = await inForm('required disabled')
      form.requestSubmit()
      expect(onSubmit).toHaveBeenCalledOnce()
    })
  })

  describe('look', () => {
    afterEach(() => emulate([]))
    // The text field draws its border around the prefix and suffix too
    const box = (host: Element) => host.shadowRoot!.querySelector<HTMLElement>('.box') ?? inner(host)

    it.skipIf(tag === 'lzt-slider').each([[], [{ name: 'forced-colors', value: 'active' }]])(
      'has a border and a focus outline: %o',
      async (...features) => {
        await emulate(features.filter(Boolean))
        const host = await field('label="x"')
        await userEvent.keyboard('{Tab}')
        const { borderTopWidth, borderTopColor, outlineStyle, outlineWidth } = getComputedStyle(box(host))
        expect(host.shadowRoot!.activeElement).toBe(inner(host))
        expect([borderTopWidth, outlineStyle, outlineWidth]).toEqual(['1px', 'solid', '2px'])
        expect(borderTopColor).not.toBe(getComputedStyle(document.body).backgroundColor)
      }
    )

    // The box of a checkbox and the small switch are smaller than what can be pressed, which their own tests check
    const area = (host: Element) => (tag === 'lzt-checkbox' ? host.shadowRoot!.querySelector('.row')! : box(host))

    it('grows with the size, and is md without a known one', async () => {
      const heights = []
      for (const size of ['sm', 'md', 'lg', 'nope'])
        heights.push(area(await field(`size="${size}"`)).getBoundingClientRect().height)
      const [sm, md, lg, unknown] = heights
      expect(sm).toBeGreaterThanOrEqual(tag === 'lzt-switch' ? 20 : 24)
      expect(md).toBeGreaterThan(sm)
      expect(lg).toBeGreaterThan(md)
      expect(unknown).toBe(md)
    })

    it('has no transition with reduced motion', async () => {
      await emulate([{ name: 'prefers-reduced-motion', value: 'reduce' }])
      const host = await field()
      expect(getComputedStyle(box(host)).transitionDuration).toBe('0s')
      expect(getComputedStyle(inner(host), '::before').transitionDuration).toBe('0s')
    })
  })
})

describe.each([
  ['lzt-text-field', 'input', ''],
  ['lzt-text-field', 'input', 'type="email"'],
  ['lzt-text-field', 'input', 'type="number"'],
  ['lzt-text-field', 'input', 'type="search"'],
  ['lzt-textarea', 'textarea', '']
])('selection of %s, as of the native %s %s', (tag, native, attributes) => {
  type Text = TextField | HTMLInputElement
  const pair = async () => {
    const root = await mount(`<div><${tag} ${attributes}></${tag}><${native} ${attributes}></${native}></div>`)
    const both = [...root.children] as Text[]
    for (const element of both) element.value = '1234567'
    await settle()
    return both
  }
  /** The result or the name of the error. */
  const attempt = (action: () => unknown) => {
    try {
      return action()
    } catch (error) {
      return (error as Error).name
    }
  }
  const state = (element: Text) => [
    attempt(() => element.selectionStart),
    attempt(() => element.selectionEnd),
    attempt(() => element.selectionDirection)
  ]

  it.each<[string, (element: Text) => unknown]>([
    ['nothing', () => {}],
    ['setSelectionRange()', element => element.setSelectionRange(2, 4, 'backward')],
    ['setSelectionRange() beyond the end', element => element.setSelectionRange(5, 99)],
    ['select()', element => element.select()],
    [
      'selectionStart',
      element => {
        element.selectionStart = 3
      }
    ],
    [
      'selectionEnd',
      element => {
        element.selectionEnd = 3
      }
    ],
    [
      'selectionDirection',
      element => {
        element.setSelectionRange(1, 3)
        element.selectionDirection = 'backward'
      }
    ],
    [
      'focus() after it',
      element => {
        attempt(() => element.setSelectionRange(2, 4))
        element.focus()
      }
    ],
    [
      'the same value again',
      element => {
        attempt(() => element.setSelectionRange(2, 4))
        element.value = '1234567'
      }
    ],
    [
      'another value',
      element => {
        attempt(() => element.setSelectionRange(2, 4))
        element.value = '12345678'
      }
    ]
  ])('is the same after %s, also with the focus', async (_name, action) => {
    for (const focus of [false, true]) {
      const [host, input] = await pair()
      const results = []
      for (const element of [host, input]) {
        if (focus) element.focus()
        const result = attempt(() => action(element))
        await settle()
        results.push([result, ...state(element)])
      }
      expect(results[0]).toEqual(results[1])
    }
  })

  it('can be set before the first rendering, without an error', async () => {
    const root = await mount('<div></div>')
    const host = document.createElement(tag) as unknown as TextField
    if (attributes) host.type = attributes.split('"')[1] as TextField['type']
    host.value = '1234567'
    host.setSelectionRange(2, 4)
    expect(host.selectionStart).toBeNull()
    root.append(host)
    await settle()
    expect(state(host).slice(0, 2)).toEqual(/number|email/.test(attributes) ? [null, null] : [2, 4])
    host.select()
    await settle()
    host.remove()
    root.append(host)
    await settle()
    expect(host.value).toBe('1234567')
  })
})

describe('the cursor of lzt-text-field', () => {
  it('stays while the app puts the value it was given back, and can insert text there', async () => {
    const host = await mount<TextField>('<lzt-text-field value="ac"></lzt-text-field>')
    host.addEventListener('input', () => {
      host.value = host.value.slice()
    })
    host.focus()
    host.setSelectionRange(1, 1)
    await userEvent.keyboard('b')
    await settle()
    expect([host.value, host.selectionStart, host.selectionEnd]).toEqual(['abc', 2, 2])
    await userEvent.keyboard('B')
    expect(host.value).toBe('abBc')
  })
})

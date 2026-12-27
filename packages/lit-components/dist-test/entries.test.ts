// Loads the built package by its public names, as an app would. Run `pnpm build` first.
import { createElement } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { describe, expect, it } from 'vitest'
import manifest from '../package.json'

const reactOutputs = import.meta.glob<string>('../dist/react/*.js', { query: '?raw', import: 'default', eager: true })

describe('built package', () => {
  it('loads the react and wc entries together, with one definition per element', async () => {
    const reactButton = await import('@lzt/lit-components/react/button')
    const wc = await import('@lzt/lit-components/wc')
    const react = await import('@lzt/lit-components/react')
    const reactDropdown = await import('@lzt/lit-components/react/dropdown')
    const wcButton = await import('@lzt/lit-components/wc/button')

    expect(customElements.get('lzt-button')).toBe(wc.LztButton)
    expect(customElements.get('lzt-dropdown')).toBe(wc.LztDropdown)
    expect(react.LztButton).toBe(wc.LztButton)
    expect(react.LztDropdownItem).toBe(wc.LztDropdownItem)
    expect(wcButton.LztButton).toBe(wc.LztButton)
    expect((await import('@lzt/lit-components/wc/text-field')).LztTextField).toBe(wc.LztTextField)
    expect((await import('@lzt/lit-components/wc/textarea')).LztTextarea).toBe(wc.LztTextarea)
    expect((await import('@lzt/lit-components/wc/switch')).LztSwitch).toBe(wc.LztSwitch)
    expect((await import('@lzt/lit-components/wc/select')).LztSelect).toBe(wc.LztSelect)
    expect((await import('@lzt/lit-components/wc/option')).LztOption).toBe(wc.LztOption)
    expect(react.LztSelect).toBe(wc.LztSelect)
    expect((await import('@lzt/lit-components/wc/combobox')).LztCombobox).toBe(wc.LztCombobox)
    expect(react.LztCombobox).toBe(wc.LztCombobox)

    const root = createRoot(document.body.appendChild(document.createElement('div')))
    flushSync(() => root.render(createElement('div', null,
      createElement(reactButton.LztButtonReact, { variant: 'solid', tone: 'accent' }, 'x'),
      createElement(reactDropdown.LztDropdownReact, { label: 'pick' })
    )))
    expect(document.querySelector('lzt-button')).toBeInstanceOf(wc.LztButton)
    expect(document.querySelector('lzt-dropdown')).toBeInstanceOf(wc.LztDropdown)
    root.unmount()
  })

  it('gives React the value of a text field in onInput and onChange, and its name to the form', async () => {
    const { LztTextFieldReact } = await import('@lzt/lit-components/react/text-field')
    const { LztSwitchReact, LztTextareaReact } = await import('@lzt/lit-components/react')
    const seen: string[] = []
    const container = document.body.appendChild(document.createElement('form'))
    const root = createRoot(container)
    flushSync(() => root.render([
      createElement(LztTextFieldReact, {
        key: 't', name: 'title', label: 'Title', value: 'a', className: 'wide',
        onInput: event => seen.push(`input ${event.currentTarget.value}`),
        onChange: event => seen.push(`change ${event.currentTarget.value}`)
      }),
      createElement(LztTextareaReact, { key: 'a', name: 'body', value: 'b' }),
      createElement(LztSwitchReact, { key: 's', name: 'on', checked: true })
    ]))
    const field = container.querySelector('lzt-text-field')!
    await field.updateComplete
    await container.querySelector('lzt-switch')!.updateComplete
    expect(field.className).toBe('wide')
    expect(Object.fromEntries(new FormData(container))).toEqual({ title: 'a', body: 'b', on: 'on' })

    const input = field.shadowRoot!.querySelector('input')!
    input.value = 'ab'
    input.dispatchEvent(new Event('input', { bubbles: true, composed: true }))
    input.dispatchEvent(new Event('change', { bubbles: true }))
    expect(seen).toEqual(['input ab', 'change ab'])
    root.unmount()
    container.remove()
  })

  it('gives React the value and the open state of a select, with options as children or as a property', async () => {
    const { LztSelectReact } = await import('@lzt/lit-components/react/select')
    const { LztOptionReact } = await import('@lzt/lit-components/react/option')
    const seen: unknown[] = []
    const container = document.body.appendChild(document.createElement('form'))
    const root = createRoot(container)
    flushSync(() => root.render([
      createElement(LztSelectReact, {
        key: 'c', name: 'children', label: 'Children', value: 'b',
        onChange: event => seen.push(event.currentTarget.value),
        onOpenChange: event => seen.push(event.detail.open)
      }, createElement(LztOptionReact, { value: 'a' }, 'A'), createElement(LztOptionReact, { value: 'b' }, 'B')),
      createElement(LztSelectReact, { key: 'p', name: 'property', value: 'c', options: [{ value: 'c', label: 'C' }] })
    ]))
    await new Promise(resolve => setTimeout(resolve))
    const [children, property] = container.querySelectorAll('lzt-select')
    const control = children.shadowRoot!.querySelector<HTMLElement>('#control')!
    expect([control, property.shadowRoot!.querySelector<HTMLElement>('#control')!].map(element => element.innerText.trim())).toEqual(['B', 'C'])
    expect(Object.fromEntries(new FormData(container))).toEqual({ children: 'b', property: 'c' })
    control.click()
    children.shadowRoot!.querySelector<HTMLElement>('[role=option]')!.click()
    expect(seen).toEqual([true, false, 'a'])
    root.unmount()
    container.remove()
  })

  it('gives React the value of a combobox, with options as a property', async () => {
    const { LztComboboxReact } = await import('@lzt/lit-components/react/combobox')
    const seen: unknown[] = []
    const container = document.body.appendChild(document.createElement('form'))
    const root = createRoot(container)
    flushSync(() => root.render(createElement(LztComboboxReact, {
      name: 'x', label: 'X', value: 'a', options: [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }],
      onChange: event => seen.push(event.currentTarget.value)
    })))
    await new Promise(resolve => setTimeout(resolve, 50))
    const shadow = container.querySelector('lzt-combobox')!.shadowRoot!
    expect([shadow.querySelector('input')!.value, new FormData(container).get('x')]).toEqual(['A', 'a'])
    shadow.querySelector<HTMLElement>('.box button')!.click()
    await new Promise(resolve => setTimeout(resolve, 50))
    shadow.querySelectorAll<HTMLElement>('[role=option]')[1].click()
    await new Promise(resolve => setTimeout(resolve, 50))
    expect([shadow.querySelector('input')!.value, new FormData(container).get('x'), seen]).toEqual(['B', 'b', ['b']])
    root.unmount()
    container.remove()
  })

  // A plain page has no process.env, which some dependencies ask for
  it('runs as a single script in a page without a bundler', async () => {
    const { default: bundle } = await import('../dist/bundle/lzt-components.iife.js?raw')
    const frame = document.body.appendChild(document.createElement('iframe'))
    const page = frame.contentDocument!
    const errors: string[] = []
    frame.contentWindow!.addEventListener('error', event => errors.push(event.message))
    frame.contentWindow!.addEventListener('unhandledrejection', event => errors.push(String(event.reason)))
    page.body.innerHTML = ['select', 'combobox'].map(name =>
      `<lzt-${name} value="a"><lzt-option value="a">Apple</lzt-option></lzt-${name}>`).join('')
    page.body.appendChild(Object.assign(page.createElement('script'), { textContent: bundle }))
    await new Promise(resolve => setTimeout(resolve, 100))
    expect(errors).toEqual([])
    expect(page.querySelector('lzt-select')!.shadowRoot!.querySelector<HTMLElement>('#control')!.innerText.trim()).toBe('Apple')
    expect(page.querySelector('lzt-combobox')!.shadowRoot!.querySelector('input')!.value).toBe('Apple')
    frame.remove()
  })

  it('provides the tokens as CSS and as TypeScript', async () => {
    const { tokens } = await import('@lzt/lit-components/tokens')
    const { default: css } = await import('@lzt/lit-components/tokens.css?inline')
    expect(css).toContain(`${tokens.color.accent.name}: ${tokens.color.accent.light};`)
  })

  it('switches the theme for a part of the page', async () => {
    await import('@lzt/lit-components/wc')
    document.body.innerHTML = ['light', 'dark'].map(theme =>
      `<div data-lzt-theme="${theme}"><lzt-button variant="solid" tone="accent">x</lzt-button></div>`).join('')
    const buttons = [...document.querySelectorAll('lzt-button')]
    await Promise.all(buttons.map(button => button.updateComplete))
    const colors = buttons.map(button => getComputedStyle(button.shadowRoot!.querySelector('button')!).backgroundColor)
    expect(colors).toEqual(['rgb(37, 99, 235)', 'rgb(96, 165, 250)'])
  })

  it('declares every package that the react entries import', () => {
    const declared = [manifest.name, ...Object.keys(manifest.dependencies), ...Object.keys(manifest.peerDependencies ?? {})]
    const specifiers = Object.values(reactOutputs)
      .flatMap(code => [...code.matchAll(/(?:from|import)\s*["']([^"'.][^"']*)["']/g)].map(match => match[1]))
    const packages = specifiers.map(name => name.split('/').slice(0, name.startsWith('@') ? 2 : 1).join('/'))

    expect(packages).toContain('@lit/react')
    expect([...new Set(packages)].filter(name => !declared.includes(name))).toEqual([])
  })
})

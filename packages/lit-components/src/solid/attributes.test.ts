import type { PropertyDeclaration } from 'lit'
import { describe, expect, it } from 'vitest'
import * as components from '../index'

const elements = Object.values(components) as unknown as { name: string, elementProperties: Map<string, PropertyDeclaration> }[]

// The types for Solid work out the attributes from the names of the properties, so they rely on this
describe('attributes', () => {
  it('are the names of the properties in lower case, except for lists and functions', () => {
    const odd = elements.flatMap(({ name, elementProperties }) => [...elementProperties]
      .filter(([, { state, attribute }]) => !state && `${attribute}` !== 'inputmode' && !`${attribute}`.startsWith('aria-'))
      .filter(([property, { attribute = true }]) => attribute !== true && attribute !== property.toLowerCase())
      .map(([property, { attribute }]) => `${name}.${property}: ${attribute}`))
    expect(elements.length).toBeGreaterThan(10)
    expect(odd.sort()).toEqual(['Combobox.options: false', 'Select.options: false', 'Slider.format: false'])
  })
})

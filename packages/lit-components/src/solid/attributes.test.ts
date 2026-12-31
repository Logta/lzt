import type { PropertyDeclaration } from 'lit'
import { describe, expect, it } from 'vitest'
import * as components from '../index'

const classes = Object.values(components)
const elements = classes.filter(component => 'elementProperties' in component) as unknown as {
  name: string
  elementProperties: Map<string, PropertyDeclaration>
}[]

// The types for Solid work out the attributes from the names of the properties, so they rely on this
describe('attributes', () => {
  it('are the names of the properties in lower case, except for lists and functions', () => {
    const odd = elements.flatMap(({ name, elementProperties }) =>
      [...elementProperties]
        .filter(
          ([, { state, attribute }]) => !state && `${attribute}` !== 'inputmode' && !`${attribute}`.startsWith('aria-')
        )
        .filter(([property, { attribute = true }]) => attribute !== true && attribute !== property.toLowerCase())
        .map(([property, { attribute }]) => `${name}.${property}: ${attribute}`)
    )
    expect(elements.length).toBeGreaterThan(10)
    expect(odd.toSorted()).toEqual(['Combobox.options: false', 'Select.options: false', 'Slider.format: false'])
  })

  it('are the names of the properties in lower case for the cells of a table, which are not Lit elements', () => {
    const cells = classes.filter(component => !('elementProperties' in component))
    expect(cells.map(({ name }) => name).toSorted()).toEqual(['TableCell', 'TableHeader'])
    for (const Cell of cells) {
      const cell = new Cell()
      const names = []
      for (let type = Cell.prototype; type !== HTMLElement.prototype; type = Object.getPrototypeOf(type)) {
        names.push(
          ...Object.entries(Object.getOwnPropertyDescriptors(type))
            .filter(([, descriptor]) => Boolean(descriptor.set))
            .map(([name]) => name)
        )
      }
      expect(names).toContain('align')
      for (const name of names) {
        Object.assign(cell, { [name]: 2 })
        expect(cell.getAttribute(name.toLowerCase())).toBe('2')
      }
    }
  })
})

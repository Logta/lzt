import { expect, it } from 'vitest'
import { mount, settle } from './utils'

// In a file of its own, because an element can only be defined once in a page.
// The components must not be imported above, not even by another module
it.each([
  {
    name: 'tabs',
    load: () => import('../tabs/tabs'),
    markup: '<lzt-tabs label="x"><lzt-tab value="a" hidden>a</lzt-tab><lzt-tab value="b">b</lzt-tab></lzt-tabs>',
    reachable: () => document.querySelector('lzt-tab[tabindex="0"]')
  },
  {
    name: 'tree',
    load: () => import('../tree/tree'),
    markup:
      '<lzt-tree label="x"><lzt-tree-item value="a" label="a" hidden></lzt-tree-item><lzt-tree-item value="b" label="b"></lzt-tree-item></lzt-tree>',
    reachable: () =>
      [...document.querySelectorAll('lzt-tree-item')].find(item => item.shadowRoot!.querySelector('.row[tabindex="0"]'))
  }
])('takes over $name with a hidden item that the page had before', async ({ name, load, markup, reachable }) => {
  expect(customElements.get(`lzt-${name}`)).toBeUndefined()
  await mount(markup)
  const errors: string[] = []
  const collect = (event: ErrorEvent) => {
    event.preventDefault()
    errors.push(event.message)
  }
  addEventListener('error', collect)
  await load()
  await settle()
  removeEventListener('error', collect)
  expect(errors).toEqual([])
  expect(reachable()?.getAttribute('value')).toBe('b')
})

import { expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import '../button/button'
import { mount } from './utils'

// A test that ends like this must not change where the Tab key starts in the tests after it
it('mount gives the Tab key a new start, after the browser took the focus from a hidden element', async () => {
  const button = await mount('<lzt-button id="hidden">x</lzt-button>')
  await userEvent.keyboard('{Tab}')
  expect(document.activeElement?.id).toBe('hidden')
  button.style.display = 'none'
  await expect.poll(() => document.activeElement).toBe(document.body)
  await mount('<button id="first">x</button>')
  await userEvent.keyboard('{Tab}')
  expect(document.activeElement?.id).toBe('first')
})

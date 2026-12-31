import axe from 'axe-core'
import { vi } from 'vitest'
import { commands, server, userEvent } from 'vitest/browser'

declare module 'vitest/browser' {
  interface BrowserCommands {
    emulateMedia(media: Record<string, string>): Promise<void>
    mouse(step: 'move' | 'down' | 'up', x?: number, y?: number): Promise<void>
    touch(type: 'touchStart' | 'touchMove' | 'touchEnd', x?: number, y?: number): Promise<void>
  }
}

/** Only Chromium lets a test read what a screen reader gets. */
export const hasAccessibilityTree = server.browser === 'chromium'

/** WebKit answers the media query, but does not replace the colors. */
export const forcesColors = server.browser !== 'webkit'

/** Lets pending Lit updates and MutationObserver callbacks run. */
export const settle = () => new Promise<void>(resolve => setTimeout(resolve, 0))

/** Replaces the page content with the given markup and returns its first element. */
export async function mount<T extends Element = HTMLElement>(markup: string): Promise<T> {
  // The focus leaves the old content by a script, for 2 browsers.
  // Firefox keeps the bubble of a validation error over the page until the field loses the focus, and it takes the clicks.
  // WebKit lets the Tab key start from an element that is gone, if it was in a shadow root and the browser itself took
  // the focus from it, as from a hidden one: the key would leave the page until a script moves the focus
  document.body.tabIndex = -1
  document.body.focus({ preventScroll: true })
  document.body.blur()
  document.body.removeAttribute('tabindex')
  document.body.innerHTML = markup
  await settle()
  return document.body.firstElementChild as T
}

/** Moves the pointer off the elements. It stays where the last test left it, which would hover what is mounted there. */
export async function pointerAway() {
  await userEvent.hover(
    await mount('<div style="position: fixed; right: 0; bottom: 0; width: 8px; height: 8px"></div>')
  )
}

const media = {
  'forced-colors': 'forcedColors',
  'prefers-reduced-motion': 'reducedMotion',
  'prefers-color-scheme': 'colorScheme'
}

/** Sets the display settings of the system. Those that are left out go back to the ones of the browser. */
export async function emulate(features: { name: string; value: string }[]) {
  await commands.emulateMedia(
    Object.fromEntries(features.map(({ name, value }) => [media[name as keyof typeof media], value]))
  )
  for (const { name, value } of features) {
    // Otherwise a test of something that must not appear would pass without the setting. Firefox takes a moment
    await vi.waitFor(() => {
      if (!matchMedia(`(${name}: ${value})`).matches)
        throw new Error(`${server.browser} does not emulate ${name}: ${value}`)
    })
  }
}

/** axe violations as readable strings, so that a failing assertion names the rule and node. */
export async function axeViolations(context: Element): Promise<string[]> {
  const { violations } = await axe.run(context)
  return violations.flatMap(violation =>
    violation.nodes.map(node => `${violation.id}: ${node.target.join(' ')} — ${node.failureSummary}`)
  )
}

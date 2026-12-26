import axe from 'axe-core'
import { userEvent } from 'vitest/browser'

/** Lets pending Lit updates and MutationObserver callbacks run. */
export const settle = () => new Promise<void>(resolve => setTimeout(resolve, 0))

/** Replaces the page content with the given markup and returns its first element. */
export async function mount<T extends Element = HTMLElement>(markup: string): Promise<T> {
  document.body.innerHTML = markup
  await settle()
  return document.body.firstElementChild as T
}

/** Moves the pointer off the elements. It stays where the last test left it, which would hover what is mounted there. */
export async function pointerAway() {
  await userEvent.hover(await mount('<div style="position: fixed; right: 0; bottom: 0; width: 8px; height: 8px"></div>'))
}

/** axe violations as readable strings, so that a failing assertion names the rule and node. */
export async function axeViolations(context: Element): Promise<string[]> {
  const { violations } = await axe.run(context)
  return violations.flatMap(violation =>
    violation.nodes.map(node => `${violation.id}: ${node.target.join(' ')} — ${node.failureSummary}`)
  )
}

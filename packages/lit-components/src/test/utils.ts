import axe from 'axe-core'

/** Lets pending Lit updates and MutationObserver callbacks run. */
export const settle = () => new Promise<void>(resolve => setTimeout(resolve, 0))

/** Replaces the page content with the given markup and returns its first element. */
export async function mount<T extends Element = HTMLElement>(markup: string): Promise<T> {
  document.body.innerHTML = markup
  await settle()
  return document.body.firstElementChild as T
}

/** axe violations as readable strings, so that a failing assertion names the rule and node. */
export async function axeViolations(context: Element): Promise<string[]> {
  const { violations } = await axe.run(context)
  return violations.flatMap(violation =>
    violation.nodes.map(node => `${violation.id}: ${node.target.join(' ')} — ${node.failureSummary}`)
  )
}

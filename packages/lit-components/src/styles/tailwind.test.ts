import { compile } from 'tailwindcss'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { tokens } from '../tokens'
import source from './tailwind.css?raw'
import publicTokens from './tokens.css?raw'

/** The utility and CSS property that shows a token. */
const utilities: Record<keyof typeof tokens, [utility: (name: string) => string, property: string]> = {
  color: [name => `bg-lzt-${name}`, 'background-color'],
  font: [name => `font-lzt-${name}`, 'font-family'],
  space: [name => `p-lzt-${name}`, 'padding'],
  radius: [name => `rounded-lzt-${name}`, 'border-radius'],
  control: [name => `min-h-lzt-control-${name}`, 'min-height'],
  text: [name => `text-lzt-${name}`, 'font-size'],
  shadow: [name => `shadow-lzt-${name}`, 'box-shadow'],
  duration: [name => `duration-lzt-${name}`, 'transition-duration']
}
const all = Object.entries(tokens).flatMap(([group, members]) =>
  Object.entries(members).map(([name, token]) => {
    const [utility, property] = utilities[group as keyof typeof tokens]
    return { utility: utility(name), property, variable: token.name as string }
  })
)

let build: (candidates: string[]) => string
beforeAll(async () => {
  const compiled = await compile(`@layer theme, utilities;\n${source}\n@layer utilities { @tailwind utilities; }`, {
    loadStylesheet: async (id, base) => {
      expect(id).toBe('./tokens.css')
      return { path: id, base, content: publicTokens }
    }
  })
  build = candidates => compiled.build(candidates)
})

const styles: HTMLStyleElement[] = []
const load = (css: string) =>
  styles.push(document.head.appendChild(Object.assign(document.createElement('style'), { textContent: css })))
afterEach(() => {
  styles.splice(0).forEach(style => style.remove())
  document.body.replaceChildren()
})
const box = (html: string) => {
  document.body.innerHTML = html
  return getComputedStyle(document.querySelector('.bg-lzt-accent')!)
}

describe('tailwind.css', () => {
  it('has a utility for every public token, which refers to its variable', () => {
    const css = build(all.map(({ utility }) => utility))
    for (const { utility, property, variable } of all) {
      const rule = css.match(new RegExp(`\\.${CSS.escape(utility).replace(/\\/g, '\\\\')} \\{([^}]*)\\}`))?.[1]
      expect(rule, utility).toContain(`var(${variable}`)
      expect(rule, utility).toContain(property === 'box-shadow' ? '--tw-shadow' : property)
    }
  })

  it('follows the theme of the page and of a part of it', () => {
    load(build(['bg-lzt-accent']))
    expect(box('<div data-lzt-theme="light"><i class="bg-lzt-accent"></i></div>').backgroundColor).toBe(
      'rgb(37, 99, 235)'
    )
    expect(
      box('<div data-lzt-theme="light"><p data-lzt-theme="dark"><i class="bg-lzt-accent"></i></p></div>')
        .backgroundColor
    ).toBe('rgb(96, 165, 250)')
  })

  it('follows the colors of the app, wherever and in whichever layer it sets them', () => {
    load(
      `@layer theme, base, utilities; @layer base { :root { --lzt-color-accent: rgb(1, 2, 3) } } .brand { --lzt-color-accent: rgb(4, 5, 6) }`
    )
    load(build(['bg-lzt-accent']))
    expect(box('<i class="bg-lzt-accent"></i>').backgroundColor).toBe('rgb(1, 2, 3)')
    expect(box('<p class="brand"><i class="bg-lzt-accent"></i></p>').backgroundColor).toBe('rgb(4, 5, 6)')
  })

  it('leaves the utilities of the app alone', () => {
    const own = [...source.matchAll(/^\s*(--[\w-]+):/gm)].map(match => match[1])
    expect(own.length).toBe(all.length)
    expect(own.filter(name => !/^--[a-z-]+?-lzt-/.test(name))).toEqual([])
  })
})

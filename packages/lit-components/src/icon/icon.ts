import { css, html, nothing, unsafeCSS } from 'lit'
import { customElement, property } from 'lit/decorators.js'
import { BaseElement } from '../utils/base-element.js'
import iconStyles from './icon.css?inline'
import { iconNames, shapes, type IconName } from './icons.js'

export type { IconName }

const isKnown = (name: unknown): name is IconName => (iconNames as readonly unknown[]).includes(name)

const reported = new Set<unknown>()

/** Without this, a misspelled name in plain HTML would leave no trace. Once per name, as lists repeat it. */
function warnUnknown(name: unknown) {
  if (reported.has(name)) return
  reported.add(name)
  console.warn(`<lzt-icon>: "${String(name)}" というアイコンはありません。`)
}

/** 図形。大きさと色は、周りの文字に合わせる。図形だけで意味を伝えるときは `label` を付ける。 */
@customElement('lzt-icon')
export class Icon extends BaseElement {
  static override styles = [
    ...BaseElement.styles,
    css`
      ${unsafeCSS(iconStyles)}
    `
  ]

  /** 図形の名前 */
  @property()
  name: IconName | '' = ''

  /** 読み上げる名前。無ければ飾りとして扱い、読み上げない */
  @property()
  label = ''

  // Lit cannot put a tag name into a template, so the shapes are made by hand
  private draw(name: IconName) {
    return shapes[name].map(([tag, attributes]) => {
      const shape = document.createElementNS('http://www.w3.org/2000/svg', tag)
      for (const [attribute, value] of Object.entries(attributes)) shape.setAttribute(attribute, `${value}`)
      return shape
    })
  }

  override render() {
    if (!isKnown(this.name)) {
      if (this.name) warnUnknown(this.name)
      return nothing
    }
    return html`
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        role="${this.label ? 'img' : nothing}"
        aria-label="${this.label || nothing}"
        aria-hidden="${this.label ? nothing : 'true'}"
      >
        ${this.draw(this.name)}
      </svg>
    `
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'lzt-icon': Icon
  }
}

import { LitElement, css, supportsAdoptingStyleSheets, unsafeCSS } from 'lit'
import baseStyles from '../styles/base.css?inline'
import internalTokens from '../styles/internal-tokens.css?inline'
import themes from '../styles/themes.css?inline'

// A shadow root cannot see data-lzt-theme on an ancestor, so the page itself needs these rules
if (supportsAdoptingStyleSheets) {
  const sheet = new CSSStyleSheet()
  sheet.replaceSync(themes)
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet]
}

/**
 * Base element for all LZT components
 * Provides common functionality and can be extended to add shared styles
 */
export class BaseElement extends LitElement {
  static override styles = [
    css`
      ${unsafeCSS(internalTokens)}
    `,
    css`
      ${unsafeCSS(baseStyles)}
    `
  ]
}

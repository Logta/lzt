import { unsafeCSS } from 'lit'
import tailwind from '../styles/tailwind.css?inline'

// Shadow DOM 内の @property は無視されるため、そのままでは border や shadow が効かない。
// Tailwind が古いブラウザ向けに出力する初期値を、常に有効にして補う。
const withDefaults = tailwind.replace(
  /(@layer properties\s*\{\s*)@supports[^{]+\{/,
  '$1@supports (color: red) {'
)

export const tailwindStyles = unsafeCSS(withDefaults)

import { html, render, type TemplateResult } from 'lit'
import tokens from '../styles/tokens.css?inline'
import styles from './patterns.css?inline'

/** 状態を持つ画面の例。アプリでは React や Solid が受け持つ部分の代わりで、公開はしない。 */
export function example<State>(
  initial: State,
  view: (state: State, set: (change: Partial<State>) => void) => TemplateResult
) {
  const root = document.createElement('div')
  root.className = 'pattern'
  let state = initial
  const update = () => render(html`<style>${tokens}${styles}</style>${view(state, set)}`, root)
  const set = (change: Partial<State>) => {
    state = { ...state, ...change }
    update()
  }
  update()
  return root
}

/** 通信の代わり。 */
export const wait = (ms = 800) => new Promise<void>(resolve => setTimeout(resolve, ms))

export interface Invoice {
  id: string
  to: string
  amount: string
}

export const invoices: Invoice[] = [
  { id: 'INV-001', to: '青空商店', amount: '12,000円' },
  { id: 'INV-002', to: 'みどり印刷', amount: '48,500円' },
  { id: 'INV-003', to: '港町デザイン', amount: '9,800円' }
]

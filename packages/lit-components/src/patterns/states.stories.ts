import type { Meta, StoryObj } from '@storybook/web-components'
import { html, type TemplateResult } from 'lit'
import '../button/button'
import { example, invoices, wait } from './example'

const meta: Meta = { title: 'Patterns/状態の表示' }

export default meta
type Story = StoryObj

type Phase = 'empty' | 'loading' | 'failed' | 'ready'

/** 失敗した後の「もう一度読み込む」は成功する */
const list = (initial: Phase) => () => {
  const root = example<{ phase: Phase }>({ phase: initial }, ({ phase }, set) => {
    const retry = async () => {
      // 押したボタンが消えるので、フォーカスを見出しに移しておく
      root.querySelector<HTMLElement>('h2')!.focus()
      set({ phase: 'loading' })
      await wait()
      set({ phase: 'ready' })
    }
    const views: Record<Phase, () => TemplateResult> = {
      empty: () =>
        html` <div class="state">
          <p>請求書はまだありません。作成すると、ここに並びます。</p>
          <lzt-button variant="solid" tone="accent">請求書を作成</lzt-button>
        </div>`,
      loading: () => html`<p class="muted">請求書を読み込んでいます…</p>`,
      failed: () =>
        html` <div class="state">
          <p class="danger">請求書を読み込めませんでした。通信を確かめて、もう一度読み込んでください。</p>
          <lzt-button @click=${retry}>もう一度読み込む</lzt-button>
        </div>`,
      ready: () =>
        html`<ul>
          ${invoices.map(({ to, amount }) => html`<li><span>${to}</span><span>${amount}</span></li>`)}
        </ul>`
    }
    const announced: Record<Phase, string> = {
      empty: '',
      loading: '',
      failed: '',
      ready: `${invoices.length}件の請求書を表示しました`
    }
    return html` <section class="stack narrow" aria-busy=${phase === 'loading' ? 'true' : 'false'}>
      <h2 tabindex="-1">請求書</h2>
      <div role="status">
        ${phase === 'ready' ? html`<span class="muted">${announced.ready}</span>` : views[phase]()}
      </div>
      ${phase === 'ready' ? views.ready() : ''}
    </section>`
  })
  return root
}

export const Empty: Story = { render: list('empty') }
export const Loading: Story = { render: list('loading') }
export const Failed: Story = { render: list('failed') }

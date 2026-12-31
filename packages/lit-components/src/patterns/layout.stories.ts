import type { Meta, StoryObj } from '@storybook/web-components'
import { html, nothing } from 'lit'
import '../button/button'
import '../select/select'
import { example, invoices, type Invoice } from './example'

const meta: Meta = { title: 'Patterns/レスポンシブとダークモード' }

export default meta
type Story = StoryObj

/** 48rem 以上では一覧と詳細を並べ、それより狭ければ1つずつ出す。画面の幅を変えて確かめる */
export const ListAndDetail: Story = {
  render: () => {
    const root = example({ selected: null as Invoice | null }, ({ selected }, set) => {
      const isWide = () => matchMedia('(min-width: 48rem)').matches
      const show = (item: Invoice) => {
        set({ selected: item })
        // 狭い画面では一覧が消えるので、詳細へ移す。広い画面では、続けて見比べられるよう動かさない
        if (!isWide()) root.querySelector<HTMLElement>('.panel h3')!.focus()
      }
      const back = () => {
        const index = invoices.indexOf(selected!)
        set({ selected: null })
        root.querySelectorAll<HTMLElement>('li lzt-button')[index].focus()
      }
      return html` <div class="split ${selected ? 'has-detail' : ''}">
        <div class="list">
          <h2>請求書</h2>
          <ul>
            ${invoices.map(
              item => html`
                <li>
                  <span>${item.to}${item === selected ? html` <span class="muted">(表示中)</span>` : nothing}</span>
                  <lzt-button size="sm" aria-label="${item.id} の詳細を表示" @click=${() => show(item)}
                    >詳細</lzt-button
                  >
                </li>
              `
            )}
          </ul>
        </div>
        ${
          selected
            ? html` <section class="panel stack" aria-labelledby="detail-title">
                <div class="back"><lzt-button size="sm" @click=${back}>一覧に戻る</lzt-button></div>
                <h3 id="detail-title" tabindex="-1">${selected.id}</h3>
                <dl>
                  <dt>宛先</dt>
                  <dd>${selected.to}</dd>
                  <dt>金額</dt>
                  <dd>${selected.amount}</dd>
                </dl>
              </section>`
            : nothing
        }
      </div>`
    })
    return root
  }
}

/** アプリでは、選んだ値を保存して html 要素に付ける。この例では、例の中だけを切り替える */
export const ThemeSetting: Story = {
  render: () => {
    const root = example(
      {},
      () =>
        html` <div class="stack narrow">
          <h2>表示の設定</h2>
          <lzt-select
            label="テーマ"
            value="system"
            @change=${(event: Event) => {
              const { value } = event.currentTarget as HTMLElementTagNameMap['lzt-select']
              if (value === 'system') delete root.dataset.lztTheme
              else root.dataset.lztTheme = value
            }}
          >
            <lzt-option value="system">OS の設定に合わせる</lzt-option>
            <lzt-option value="light">ライト</lzt-option>
            <lzt-option value="dark">ダーク</lzt-option>
          </lzt-select>
          <div class="actions"><lzt-button variant="solid" tone="accent">請求書を作成</lzt-button></div>
        </div>`
    )
    return root
  }
}

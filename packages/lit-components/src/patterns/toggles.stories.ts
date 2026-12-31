import type { Meta, StoryObj } from '@storybook/web-components'
import { html } from 'lit'
import '../button/button'
import '../icon/icon'
import { example, invoices } from './example'

const meta: Meta = { title: 'Patterns/切り替えの並び' }

export default meta
type Story = StoryObj

const pressed = (on: boolean) => (on ? 'true' : 'false')

/** 画面の見せ方を切り替える。押すとすぐに変わる */
export const View: Story = {
  render: () =>
    example(
      { view: '一覧' },
      ({ view }, set) => html`
        <div class="stack">
          <div class="bar">
            <h2>請求書</h2>
            <div class="actions">
              <div class="toggles" role="group" aria-label="表示">
                ${['一覧', '合計'].map(
                  name => html`
                    <lzt-button aria-pressed=${pressed(view === name)} @click=${() => set({ view: name })}
                      >${name}</lzt-button
                    >
                  `
                )}
              </div>
              <lzt-button variant="solid" tone="accent"
                ><lzt-icon slot="prefix" name="plus"></lzt-icon>請求書を作成</lzt-button
              >
            </div>
          </div>
          ${
            view === '一覧'
              ? html`<ul>
                  ${invoices.map(({ to, amount }) => html`<li><span>${to}</span><span>${amount}</span></li>`)}
                </ul>`
              : html`<p>${invoices.length}件、合わせて 70,300円</p>`
          }
        </div>
      `
    )
}

/** フォームで送る値を選ぶ。値は、アプリが隠した入力欄で送る */
export const Choice: Story = {
  render: () =>
    example(
      { period: '1か月', sent: '' },
      ({ period, sent }, set) => html`
        <form
          class="stack narrow"
          @submit=${(event: SubmitEvent) => {
            event.preventDefault()
            const value = new FormData(event.target as HTMLFormElement).get('period')
            set({ sent: `${typeof value === 'string' ? value : ''}分を書き出しました` })
          }}
        >
          <fieldset class="toggles">
            <legend>書き出す期間</legend>
            ${['1か月', '3か月', '1年'].map(
              name => html`
                <lzt-button aria-pressed=${pressed(period === name)} @click=${() => set({ period: name })}
                  >${name}</lzt-button
                >
              `
            )}
            <input type="hidden" name="period" .value=${period} />
          </fieldset>
          <div class="actions"><lzt-button type="submit" variant="solid" tone="accent">書き出す</lzt-button></div>
          <p role="status">${sent}</p>
        </form>
      `
    )
}

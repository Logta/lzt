import type { Meta, StoryObj } from '@storybook/web-components'
import { html } from 'lit'
import '../button/button'
import '../icon/icon'
import '../text-field/text-field'
import { example, invoices } from './example'

const meta: Meta = { title: 'Patterns/主となる操作と画面の出し方' }

export default meta
type Story = StoryObj

/** 塗りのボタンは「請求書を作成」だけ。行ごとの操作は控えめにする */
export const PrimaryAction: Story = {
  render: () =>
    example(
      {},
      () => html`
        <div class="stack">
          <div class="bar">
            <h2>請求書</h2>
            <div class="actions">
              <lzt-button>書き出す</lzt-button>
              <lzt-button variant="solid" tone="accent"
                ><lzt-icon slot="prefix" name="plus"></lzt-icon>請求書を作成</lzt-button
              >
            </div>
          </div>
          <ul>
            ${invoices.map(
              ({ id, to, amount }) => html`
                <li>
                  <span>${to} <span class="muted">${id}</span></span>
                  <span class="bar"
                    >${amount}
                    <lzt-button variant="ghost" size="sm" aria-label="${id} を複製"
                      ><lzt-icon slot="prefix" name="copy"></lzt-icon>複製</lzt-button
                    ></span
                  >
                </li>
              `
            )}
          </ul>
        </div>
      `
    )
}

/** 1項目だけなら、その場で直す。確定か取り消しで元の表示に戻り、フォーカスも「変更」に戻る */
export const InlineEdit: Story = {
  render: () => {
    const root = example({ name: '青空商店', editing: false }, ({ name, editing }, set) => {
      const close = async (change = {}) => {
        set({ editing: false, ...change })
        // 作り直したボタンは、描画が終わるまでフォーカスを受け取れない
        const button = root.querySelector('lzt-button')!
        await button.updateComplete
        button.focus()
      }
      const open = async () => {
        set({ editing: true })
        const field = root.querySelector('lzt-text-field')!
        await field.updateComplete
        field.focus()
      }
      return editing
        ? html` <form
            class="stack narrow"
            @submit=${(event: SubmitEvent) => {
              event.preventDefault()
              void close({ name: root.querySelector('lzt-text-field')!.value })
            }}
          >
            <lzt-text-field name="name" label="取引先の名前" required value=${name}></lzt-text-field>
            <div class="actions">
              <lzt-button @click=${() => close()}>キャンセル</lzt-button>
              <lzt-button type="submit" variant="solid" tone="accent">名前を保存</lzt-button>
            </div>
          </form>`
        : html` <div class="bar narrow">
            <p><span class="muted">取引先の名前</span><br />${name}</p>
            <lzt-button size="sm" aria-label="取引先の名前を変更" @click=${open}>変更</lzt-button>
          </div>`
    })
    return root
  }
}

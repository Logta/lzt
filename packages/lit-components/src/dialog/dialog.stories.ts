import type { Meta, StoryObj } from '@storybook/web-components'
import { html, type TemplateResult } from 'lit'
import '../button/button'
import '../text-field/text-field'
import './dialog'

const find = (event: Event) => (event.currentTarget as Element).parentElement!.querySelector('lzt-dialog')!
const open = (event: Event) => {
  find(event).open = true
}
const close = (event: Event) => {
  ;(event.currentTarget as Element).closest('lzt-dialog')!.open = false
}

const withOpener = (dialog: TemplateResult) => html`<div><lzt-button @click=${open}>開く</lzt-button>${dialog}</div>`

const meta: Meta = {
  title: 'Components/Dialog',
  component: 'lzt-dialog',
  tags: ['autodocs'],
  argTypes: {
    label: { control: 'text', description: '見出し' },
    size: { control: 'select', options: ['sm', 'md', 'lg'], description: '幅' },
    closedby: {
      control: 'select',
      options: ['closerequest', 'any', 'none'],
      description: '利用者が閉じられる方法。any は背景でも閉じる。none は閉じられない'
    }
  },
  args: { label: '請求書を送りますか?', size: 'md', closedby: 'closerequest' },
  render: args =>
    withOpener(html`
      <lzt-dialog .label=${args.label} .size=${args.size} .closedBy=${args.closedby}>
        みどり印刷に、INV-002(48,500円)をメールで送ります。
        <lzt-button slot="footer" @click=${close}>キャンセル</lzt-button>
        <lzt-button slot="footer" variant="solid" tone="accent" @click=${close}>請求書を送る</lzt-button>
      </lzt-dialog>
    `)
}

export default meta
type Story = StoryObj

export const Default: Story = {}

/** 本文だけがスクロールする。見出しとボタンは、いつも見えている */
export const LongContent: Story = {
  render: () =>
    withOpener(html`
      <lzt-dialog label="利用規約" closedby="any">
        ${Array.from({ length: 30 }, (_, index) => html`<p>第${index + 1}条 本サービスの利用者は、この規約に同意したものとみなします。</p>`)}
        <lzt-button slot="footer" @click=${close}>閉じる</lzt-button>
      </lzt-dialog>
    `)
}

/** 本文のフォームを、下のボタンから送信する。ボタンの `form` に、フォームの id を書く */
export const WithForm: Story = {
  render: () =>
    withOpener(html`
      <lzt-dialog label="取引先を追加" size="sm">
        <form
          id="add-customer"
          @submit=${(event: SubmitEvent) => {
            event.preventDefault()
            close(event)
          }}
        >
          <lzt-text-field name="name" label="会社名" required></lzt-text-field>
        </form>
        <lzt-button slot="footer" @click=${close}>キャンセル</lzt-button>
        <lzt-button slot="footer" variant="solid" tone="accent" type="submit" form="add-customer"
          >取引先を追加</lzt-button
        >
      </lzt-dialog>
    `)
}

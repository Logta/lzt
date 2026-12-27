import type { Meta, StoryObj } from '@storybook/web-components'
import { html } from 'lit'
import '../button/button'
import './tooltip'

const meta: Meta = {
  title: 'Components/Tooltip',
  component: 'lzt-tooltip',
  tags: ['autodocs'],
  argTypes: { content: { control: 'text', description: '説明の文言(`content` の slot)' } },
  args: { content: '取引先には、まだ送りません' },
  render: args => html`
    <div style="padding: 3rem">
      <lzt-tooltip><lzt-button>下書きを保存</lzt-button><span slot="content">${args.content}</span></lzt-tooltip>
    </div>
  `
}

export default meta
type Story = StoryObj

/** ポインターを乗せるか、Tab でフォーカスすると出る。Escape で消える */
export const Default: Story = {}

/** アイコンだけのボタンの名前は、`aria-label` に書く。Tooltip は、それを目で見えるようにする */
export const IconButton: Story = {
  render: () => html`
    <div style="padding: 3rem">
      <lzt-tooltip>
        <lzt-button variant="ghost" aria-label="複製">
          <svg slot="prefix" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M6 6h7v7H6zM3 10V3h7"></path></svg>
        </lzt-button>
        <span slot="content">同じ内容の請求書を、下書きとして複製します</span>
      </lzt-tooltip>
    </div>
  `
}

/** 長い文言は折り返す。画面の端では、はみ出さない位置に出る */
export const LongText: Story = {
  args: { content: '保存した下書きは、自分だけが見られます。取引先に送るには、下書きを開いて「請求書を送る」を押してください' }
}

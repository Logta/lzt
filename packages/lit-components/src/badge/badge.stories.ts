import type { Meta, StoryObj } from '@storybook/web-components'
import { html } from 'lit'
import './badge'

const meta: Meta = {
  title: 'Components/Badge',
  component: 'lzt-badge',
  tags: ['autodocs'],
  argTypes: {
    tone: { control: 'select', options: ['neutral', 'accent', 'danger', 'success', 'warning'], description: '意味' },
    text: { control: 'text', description: '文字(既定の slot)' }
  },
  args: { tone: 'neutral', text: '下書き' },
  render: args => html`<lzt-badge .tone=${args.tone}>${args.text}</lzt-badge>`
}

export default meta
type Story = StoryObj

export const Default: Story = {}

/** 色だけに頼らず、文字で状態を伝える */
export const Tones: Story = {
  render: () => html`
    <div style="display: flex; flex-wrap: wrap; gap: 0.5rem">
      <lzt-badge>下書き</lzt-badge>
      <lzt-badge tone="accent">送信済み</lzt-badge>
      <lzt-badge tone="success">支払い済み</lzt-badge>
      <lzt-badge tone="warning">期限が近い</lzt-badge>
      <lzt-badge tone="danger">期限切れ</lzt-badge>
    </div>
  `
}

export const WithIcon: Story = {
  render: () => html`
    <lzt-badge tone="success">
      <svg slot="prefix" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 8.5 6.5 12 13 4.5"></path></svg>
      支払い済み
    </lzt-badge>
  `
}

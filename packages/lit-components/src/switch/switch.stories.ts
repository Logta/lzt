import type { Meta, StoryObj } from '@storybook/web-components'
import { html } from 'lit'
import './switch'

const meta: Meta = {
  title: 'Components/Switch',
  component: 'lzt-switch',
  tags: ['autodocs'],
  argTypes: {
    label: { control: 'text', description: '見出し' },
    help: { control: 'text', description: '補足' },
    error: { control: 'text', description: 'エラー文。invalid のときと、検証に失敗したときに出る' },
    checked: { control: 'boolean', description: '入か切か' },
    size: { control: 'select', options: ['sm', 'md', 'lg'], description: '大きさ' },
    required: { control: 'boolean', description: '必須' },
    invalid: { control: 'boolean', description: 'アプリが見つけた誤りがある' },
    disabled: { control: 'boolean', description: '無効' }
  },
  args: {
    label: '通知を受け取る',
    checked: false,
    help: '',
    error: '',
    size: 'md',
    required: false,
    invalid: false,
    disabled: false
  },
  render: args => html`
    <lzt-switch
      .label=${args.label}
      .help=${args.help}
      .error=${args.error}
      .size=${args.size}
      ?checked=${args.checked}
      ?required=${args.required}
      ?invalid=${args.invalid}
      ?disabled=${args.disabled}
    ></lzt-switch>
  `
}

export default meta
type Story = StoryObj

export const Default: Story = {}

export const Checked: Story = {
  args: { checked: true }
}

export const Invalid: Story = {
  args: { label: '利用規約に同意する', error: '同意が必要です', invalid: true, required: true }
}

export const Disabled: Story = {
  render: () => html`
    <div style="display: grid; gap: 1rem;">
      <lzt-switch label="切" disabled></lzt-switch>
      <lzt-switch label="入" checked disabled></lzt-switch>
    </div>
  `
}

export const Sizes: Story = {
  render: () => html`
    <div style="display: grid; gap: 1rem;">
      ${['sm', 'md', 'lg'].map(size => html`<lzt-switch label=${size} size=${size} checked></lzt-switch>`)}
    </div>
  `
}

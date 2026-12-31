import type { Meta, StoryObj } from '@storybook/web-components'
import { html } from 'lit'
import './textarea'

const meta: Meta = {
  title: 'Components/Textarea',
  component: 'lzt-textarea',
  tags: ['autodocs'],
  argTypes: {
    label: { control: 'text', description: '見出し' },
    help: { control: 'text', description: '補足' },
    error: { control: 'text', description: 'エラー文。invalid のときと、検証に失敗したときに出る' },
    rows: { control: 'number', description: '見える行数' },
    placeholder: { control: 'text', description: '未入力のときの表示' },
    value: { control: 'text', description: '値' },
    size: { control: 'select', options: ['sm', 'md', 'lg'], description: '大きさ' },
    required: { control: 'boolean', description: '必須' },
    invalid: { control: 'boolean', description: 'アプリが見つけた誤りがある' },
    disabled: { control: 'boolean', description: '無効' }
  },
  args: {
    label: '備考',
    placeholder: '',
    rows: 3,
    value: '',
    help: '',
    error: '',
    size: 'md',
    required: false,
    invalid: false,
    disabled: false
  },
  render: args => html`
    <lzt-textarea
      .label=${args.label}
      .help=${args.help}
      .error=${args.error}
      .size=${args.size}
      .rows=${args.rows}
      .placeholder=${args.placeholder}
      .value=${args.value}
      ?required=${args.required}
      ?invalid=${args.invalid}
      ?disabled=${args.disabled}
    ></lzt-textarea>
  `
}

export default meta
type Story = StoryObj

export const Default: Story = {}

export const WithHelp: Story = {
  args: { help: '200文字まで', required: true }
}

export const Invalid: Story = {
  args: { value: '長すぎる文章', error: '200文字以内にしてください', invalid: true }
}

export const Disabled: Story = {
  args: { value: '変更できません', disabled: true }
}

export const Sizes: Story = {
  render: () => html`
    <div style="display: grid; gap: 1rem;">
      ${['sm', 'md', 'lg'].map(size => html`<lzt-textarea label=${size} size=${size} value="入力した文字"></lzt-textarea>`)}
    </div>
  `
}

import type { Meta, StoryObj } from '@storybook/web-components'
import { html } from 'lit'
import './text-field'

const meta: Meta = {
  title: 'Components/TextField',
  component: 'lzt-text-field',
  tags: ['autodocs'],
  argTypes: {
    label: { control: 'text', description: '見出し' },
    help: { control: 'text', description: '補足' },
    error: { control: 'text', description: 'エラー文。invalid のときと、検証に失敗したときに出る' },
    type: {
      control: 'select',
      options: ['text', 'email', 'password', 'search', 'tel', 'url', 'number'],
      description: '入力の種類'
    },
    placeholder: { control: 'text', description: '未入力のときの表示' },
    value: { control: 'text', description: '値' },
    readonly: { control: 'boolean', description: '読み取り専用' },
    size: { control: 'select', options: ['sm', 'md', 'lg'], description: '大きさ' },
    required: { control: 'boolean', description: '必須' },
    invalid: { control: 'boolean', description: 'アプリが見つけた誤りがある' },
    disabled: { control: 'boolean', description: '無効' }
  },
  args: {
    label: '宛先',
    placeholder: '',
    type: 'text',
    value: '',
    readonly: false,
    help: '',
    error: '',
    size: 'md',
    required: false,
    invalid: false,
    disabled: false
  },
  render: args => html`
    <lzt-text-field
      .label=${args.label}
      .help=${args.help}
      .error=${args.error}
      .size=${args.size}
      .type=${args.type}
      .placeholder=${args.placeholder}
      .value=${args.value}
      ?readonly=${args.readonly}
      ?required=${args.required}
      ?invalid=${args.invalid}
      ?disabled=${args.disabled}
    ></lzt-text-field>
  `
}

export default meta
type Story = StoryObj

export const Default: Story = {}

export const WithHelp: Story = {
  args: { help: '会社名でも探せます', required: true }
}

export const Invalid: Story = {
  args: { value: '該当なし', error: '宛先が見つかりません。一覧から選んでください', invalid: true }
}

export const Disabled: Story = {
  args: { value: '変更できません', disabled: true }
}

export const PrefixAndSuffix: Story = {
  render: () => html`
    <lzt-text-field label="単価" type="number" min="0" value="1200">
      <span slot="prefix">¥</span>
      <span slot="suffix">/ 個</span>
    </lzt-text-field>
  `
}

export const Sizes: Story = {
  render: () => html`
    <div style="display: grid; gap: 1rem;">
      ${['sm', 'md', 'lg'].map(size => html`<lzt-text-field label=${size} size=${size} value="入力した文字"></lzt-text-field>`)}
    </div>
  `
}

/** Enter か「送信」で検証され、最初の誤りへフォーカスが移る */
export const InForm: Story = {
  render: () => html`
    <form
      style="display: grid; gap: 1rem; max-width: 24rem;"
      @submit=${(event: SubmitEvent) => {
        event.preventDefault()
        alert(JSON.stringify(Object.fromEntries(new FormData(event.target as HTMLFormElement))))
      }}
    >
      <lzt-text-field name="to" label="宛先" required error="宛先を入力してください"></lzt-text-field>
      <lzt-text-field name="email" type="email" label="メールアドレス" required></lzt-text-field>
      <div>
        <button>送信</button>
        <button type="reset">リセット</button>
      </div>
    </form>
  `
}

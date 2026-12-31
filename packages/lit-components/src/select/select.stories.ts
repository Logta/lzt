import type { Meta, StoryObj } from '@storybook/web-components'
import { html } from 'lit'
import './select'

const meta: Meta = {
  title: 'Components/Select',
  component: 'lzt-select',
  tags: ['autodocs'],
  argTypes: {
    label: { control: 'text', description: '見出し' },
    help: { control: 'text', description: '補足' },
    error: { control: 'text', description: 'エラー文。invalid のときと、検証に失敗したときに出る' },
    placeholder: { control: 'text', description: '未選択のときの表示' },
    value: { control: 'text', description: '選んだ選択肢の値' },
    size: { control: 'select', options: ['sm', 'md', 'lg'], description: '大きさ' },
    required: { control: 'boolean', description: '必須' },
    invalid: { control: 'boolean', description: 'アプリが見つけた誤りがある' },
    disabled: { control: 'boolean', description: '無効' }
  },
  args: {
    label: '支払い方法',
    placeholder: '選んでください',
    value: '',
    help: '',
    error: '',
    size: 'md',
    required: false,
    invalid: false,
    disabled: false
  },
  render: args => html`
    <lzt-select
      .label=${args.label}
      .help=${args.help}
      .error=${args.error}
      .size=${args.size}
      .placeholder=${args.placeholder}
      .value=${args.value}
      ?required=${args.required}
      ?invalid=${args.invalid}
      ?disabled=${args.disabled}
      style="max-width: 20rem"
    >
      <lzt-option value="transfer">銀行振込</lzt-option>
      <lzt-option value="card">クレジットカード</lzt-option>
      <lzt-option value="debit">口座振替</lzt-option>
      <lzt-option value="cash" disabled>現金(取り扱い終了)</lzt-option>
    </lzt-select>
  `
}

export default meta
type Story = StoryObj

export const Default: Story = {}

export const Selected: Story = {
  args: { value: 'card', help: '手数料はかかりません' }
}

export const Invalid: Story = {
  args: { value: 'debit', error: 'この取引先では口座振替を使えません。別の方法を選んでください', invalid: true }
}

export const Disabled: Story = {
  args: { value: 'transfer', disabled: true }
}

export const Sizes: Story = {
  render: () => html`
    <div style="display: grid; gap: 1rem; max-width: 20rem;">
      ${['sm', 'md', 'lg'].map(
        size => html`
          <lzt-select label=${size} size=${size} value="a"><lzt-option value="a">選んだ項目</lzt-option></lzt-select>
        `
      )}
    </div>
  `
}

/** 選択肢が多いと、一覧の中でスクロールする。親の overflow では切れず、下に余白が無ければ上に開く */
export const ManyOptions: Story = {
  render: () => html`
    <div style="overflow: hidden; max-width: 20rem; padding: 0.5rem; border: 1px dashed;">
      <lzt-select
        label="都道府県番号"
        value="13"
        .options=${Array.from({ length: 47 }, (_, index) => ({ value: `${index + 1}`, label: `${index + 1}番` }))}
      ></lzt-select>
    </div>
  `
}

/** 「送信」で検証され、最初の誤りへフォーカスが移る */
export const InForm: Story = {
  render: () => html`
    <form
      style="display: grid; gap: 1rem; max-width: 20rem;"
      @submit=${(event: SubmitEvent) => {
        event.preventDefault()
        alert(JSON.stringify(Object.fromEntries(new FormData(event.target as HTMLFormElement))))
      }}
    >
      <lzt-select
        name="payment"
        label="支払い方法"
        placeholder="選んでください"
        required
        error="支払い方法を選んでください"
      >
        <lzt-option value="transfer">銀行振込</lzt-option>
        <lzt-option value="card">クレジットカード</lzt-option>
      </lzt-select>
      <div>
        <button>送信</button>
        <button type="reset">リセット</button>
      </div>
    </form>
  `
}

import type { Meta, StoryObj } from '@storybook/web-components'
import { html } from 'lit'
import '../button/button'
import './checkbox'

const meta: Meta = {
  title: 'Components/Checkbox',
  component: 'lzt-checkbox',
  tags: ['autodocs'],
  argTypes: {
    label: { control: 'text', description: '見出し' },
    help: { control: 'text', description: '補足' },
    error: { control: 'text', description: 'エラー文。invalid のときと、検証に失敗したときに出る' },
    checked: { control: 'boolean', description: '選んでいるか' },
    indeterminate: { control: 'boolean', description: '一部だけ選んでいる。横線で見せる' },
    size: { control: 'select', options: ['sm', 'md', 'lg'], description: '大きさ' },
    required: { control: 'boolean', description: '必須' },
    invalid: { control: 'boolean', description: 'アプリが見つけた誤りがある' },
    disabled: { control: 'boolean', description: '無効' }
  },
  args: {
    label: '控えを自分にも送る',
    checked: false,
    indeterminate: false,
    help: '',
    error: '',
    size: 'md',
    required: false,
    invalid: false,
    disabled: false
  },
  render: args => html`
    <lzt-checkbox
      .label=${args.label}
      .help=${args.help}
      .error=${args.error}
      .size=${args.size}
      ?checked=${args.checked}
      ?indeterminate=${args.indeterminate}
      ?required=${args.required}
      ?invalid=${args.invalid}
      ?disabled=${args.disabled}
    ></lzt-checkbox>
  `
}

export default meta
type Story = StoryObj

const column = 'display: grid; gap: 0.5rem; justify-items: start;'

export const Default: Story = {}

export const States: Story = {
  render: () => html`
    ${[false, true].map(
      disabled => html`
        <div style="${column} margin-bottom: 1.5rem;">
          <lzt-checkbox label="選んでいない" ?disabled=${disabled}></lzt-checkbox>
          <lzt-checkbox label="選んでいる" checked ?disabled=${disabled}></lzt-checkbox>
          <lzt-checkbox label="一部だけ選んでいる" indeterminate ?disabled=${disabled}></lzt-checkbox>
        </div>
      `
    )}
  `
}

export const Invalid: Story = {
  args: { label: '利用規約に同意する', error: '登録するには、同意が必要です', invalid: true, required: true }
}

/** 並びの見出しは <fieldset> と <legend> で付ける。同じ name の値が、選んだ数だけ送られる */
export const Several: Story = {
  render: () => html`
    <form
      style="${column} gap: 1rem;"
      @submit=${(event: SubmitEvent) => {
        event.preventDefault()
        const form = event.target as HTMLFormElement
        form.querySelector('output')!.textContent = `送る値: ${
          new FormData(form)
            .getAll('notify')
            .filter((value): value is string => typeof value === 'string')
            .join('、') || 'なし'
        }`
      }}
    >
      <fieldset style="${column} margin: 0; padding: 0; border: 0;">
        <legend style="margin-bottom: 0.25rem; padding: 0;">知らせる相手</legend>
        <lzt-checkbox name="notify" value="経理" label="経理" checked></lzt-checkbox>
        <lzt-checkbox name="notify" value="営業" label="営業"></lzt-checkbox>
        <lzt-checkbox name="notify" value="取引先" label="取引先"></lzt-checkbox>
      </fieldset>
      <lzt-button type="submit">送る値を見る</lzt-button>
      <output></output>
    </form>
  `
}

/** 「すべて選ぶ」と各項目は、アプリがつなぐ */
export const SelectAll: Story = {
  render: () => html`
    <div
      style=${column}
      @change=${(event: Event) => {
        const [all, ...items] = (event.currentTarget as Element).querySelectorAll('lzt-checkbox')
        if (event.target === all)
          items.forEach(item => {
            item.checked = all.checked
          })
        const count = items.filter(item => item.checked).length
        all.checked = count === items.length
        all.indeterminate = count > 0 && count < items.length
      }}
    >
      <lzt-checkbox label="すべて選ぶ" indeterminate></lzt-checkbox>
      ${['INV-001', 'INV-002', 'INV-003'].map((id, i) => html`<lzt-checkbox label=${id} ?checked=${i === 0} style="margin-inline-start: 1.5rem;"></lzt-checkbox>`)}
    </div>
  `
}

export const Sizes: Story = {
  render: () => html`
    <div style=${column}>
      ${['sm', 'md', 'lg'].map(size => html`<lzt-checkbox label=${size} size=${size} checked></lzt-checkbox>`)}
    </div>
  `
}

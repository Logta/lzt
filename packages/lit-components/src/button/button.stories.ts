import type { Meta, StoryObj } from '@storybook/web-components'
import { html, svg } from 'lit'
import './button'

const icon = (slot: 'prefix' | 'suffix', path: string) => html`
  <svg slot=${slot} viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true">
    ${svg`<path d=${path}></path>`}
  </svg>
`
const plus = 'M8 3v10M3 8h10'
const cross = 'M4 4l8 8M12 4l-8 8'
const chevron = 'M4 6l4 4 4-4'

const meta: Meta = {
  title: 'Components/Button',
  component: 'lzt-button',
  tags: ['autodocs'],
  argTypes: {
    text: { control: 'text', description: '文言(中身に書く)' },
    variant: { control: 'select', options: ['solid', 'outline', 'ghost'], description: '形' },
    tone: { control: 'select', options: ['neutral', 'accent', 'danger', 'success'], description: '意味' },
    size: { control: 'select', options: ['sm', 'md', 'lg'], description: '大きさ' },
    disabled: { control: 'boolean', description: '操作できない' },
    loading: { control: 'boolean', description: '処理中。押しても何も起きないが、フォーカスは失わない' },
    type: { control: 'select', options: ['button', 'submit', 'reset'], description: 'フォームでの役割' }
  },
  args: {
    text: '編集',
    variant: 'outline',
    tone: 'neutral',
    size: 'md',
    disabled: false,
    loading: false,
    type: 'button'
  },
  render: args => html`
    <lzt-button
      variant=${args.variant}
      tone=${args.tone}
      size=${args.size}
      ?disabled=${args.disabled}
      ?loading=${args.loading}
      type=${args.type}
    >${args.text}</lzt-button>
  `
}

export default meta
type Story = StoryObj

const row = 'display: flex; flex-wrap: wrap; gap: 0.75rem; align-items: center;'

export const Default: Story = {}

/** 主となる操作。1つの場面に1つまで */
export const Primary: Story = { args: { text: '保存', variant: 'solid', tone: 'accent' } }

export const Loading: Story = { args: { text: '保存', variant: 'solid', tone: 'accent', loading: true } }

export const Disabled: Story = { args: { disabled: true } }

export const AllVariants: Story = {
  render: () => html`
    <div style="display: grid; gap: 1rem;">
      ${(['solid', 'outline', 'ghost'] as const).map(variant => html`
        <div style=${row}>
          ${(['neutral', 'accent', 'danger', 'success'] as const).map(tone => html`
            <lzt-button variant=${variant} tone=${tone}>${variant} ${tone}</lzt-button>
          `)}
          <lzt-button variant=${variant} disabled>disabled</lzt-button>
          <lzt-button variant=${variant} loading>loading</lzt-button>
        </div>
      `)}
    </div>
  `
}

export const Sizes: Story = {
  render: () => html`
    <div style=${row}>
      ${(['sm', 'md', 'lg'] as const).map(size => html`<lzt-button size=${size}>${size}</lzt-button>`)}
    </div>
  `
}

/** アイコンだけのボタンには、aria-label で名前を付ける */
export const WithIcons: Story = {
  render: () => html`
    <div style=${row}>
      <lzt-button>${icon('prefix', plus)}追加</lzt-button>
      <lzt-button>並べ替え${icon('suffix', chevron)}</lzt-button>
      <lzt-button variant="ghost">${icon('prefix', plus)}条件を追加</lzt-button>
      ${(['sm', 'md', 'lg'] as const).map(size => html`
        <lzt-button variant="ghost" size=${size} aria-label="閉じる">${icon('prefix', cross)}</lzt-button>
      `)}
    </div>
  `
}

/** 強く見せるのは、場面ごとに1つだけにする */
export const Usage: Story = {
  render: () => html`
    <div style="display: grid; gap: 1.5rem;">
      <div style=${row}>
        <lzt-button>キャンセル</lzt-button>
        <lzt-button variant="solid" tone="accent">保存</lzt-button>
      </div>
      <div style=${row}>
        <lzt-button variant="outline" tone="danger">請求書を削除</lzt-button>
        <span>確認の画面を開く</span>
      </div>
      <div style=${row}>
        <lzt-button>キャンセル</lzt-button>
        <lzt-button variant="solid" tone="danger">請求書を削除</lzt-button>
        <span>確認の画面で実行する</span>
      </div>
    </div>
  `
}

/** 送信中は loading にする。二重に送信されず、フォーカスも残る */
export const InForm: Story = {
  render: () => html`
    <form style=${row} @submit=${(event: SubmitEvent) => {
      event.preventDefault()
      const button = (event.target as HTMLFormElement).querySelector('lzt-button')!
      button.loading = true
      setTimeout(() => { button.loading = false }, 2000)
    }}>
      <label>件名 <input name="title" required></label>
      <lzt-button type="submit" variant="solid" tone="accent">送信</lzt-button>
      <lzt-button type="reset">元に戻す</lzt-button>
    </form>
  `
}

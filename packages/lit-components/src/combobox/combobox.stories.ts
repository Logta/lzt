import type { Meta, StoryObj } from '@storybook/web-components'
import { html } from 'lit'
import './combobox'

const meta: Meta = {
  title: 'Components/Combobox',
  component: 'lzt-combobox',
  tags: ['autodocs'],
  argTypes: {
    label: { control: 'text', description: '見出し' },
    help: { control: 'text', description: '補足' },
    error: { control: 'text', description: 'エラー文。invalid のときと、検証に失敗したときに出る' },
    placeholder: { control: 'text', description: '未入力のときの表示' },
    value: { control: 'text', description: '選んだ選択肢の値' },
    size: { control: 'select', options: ['sm', 'md', 'lg'], description: '大きさ' },
    required: { control: 'boolean', description: '必須' },
    invalid: { control: 'boolean', description: 'アプリが見つけた誤りがある' },
    disabled: { control: 'boolean', description: '無効' }
  },
  args: {
    label: '取引先',
    placeholder: '会社名で探す',
    value: '',
    help: '',
    error: '',
    size: 'md',
    required: false,
    invalid: false,
    disabled: false
  },
  render: args => html`
    <lzt-combobox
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
      <lzt-option value="aozora">青空商店</lzt-option>
      <lzt-option value="midori">みどり印刷</lzt-option>
      <lzt-option value="minato">ミナトカンパニー</lzt-option>
      <lzt-option value="abc" disabled>ABC 商事(取引停止)</lzt-option>
    </lzt-combobox>
  `
}

export default meta
type Story = StoryObj

export const Default: Story = {}

export const Selected: Story = {
  args: { value: 'midori', help: 'ひらがなでもカタカナでも探せます' }
}

export const Invalid: Story = {
  args: { value: 'minato', error: 'この取引先は今月の請求が済んでいます。別の取引先を選んでください', invalid: true }
}

export const Disabled: Story = {
  args: { value: 'aozora', disabled: true }
}

export const Sizes: Story = {
  render: () => html`
    <div style="display: grid; gap: 1rem; max-width: 20rem;">
      ${['sm', 'md', 'lg'].map(
        size => html`
          <lzt-combobox label=${size} size=${size} value="a"
            ><lzt-option value="a">選んだ項目</lzt-option></lzt-combobox
          >
        `
      )}
    </div>
  `
}

/** 入力した文字を含む選択肢だけに絞り込む。どれにも当たらないときは、その旨を出す */
export const ManyOptions: Story = {
  render: () => html`
    <lzt-combobox
      label="勘定科目"
      placeholder="名前で探す"
      style="max-width: 20rem"
      .options=${[
        '売上高',
        '仕入高',
        '給料手当',
        '旅費交通費',
        '通信費',
        '水道光熱費',
        '消耗品費',
        '広告宣伝費',
        '支払手数料',
        '地代家賃',
        '租税公課',
        '接待交際費',
        '会議費',
        '新聞図書費',
        '雑費'
      ].map(label => ({ value: label, label }))}
    ></lzt-combobox>
  `
}

/** Enter か「送信」で検証され、最初の誤りへフォーカスが移る。一覧が開いている間の Enter は、選ぶだけで送信しない */
export const InForm: Story = {
  render: () => html`
    <form
      style="display: grid; gap: 1rem; max-width: 20rem;"
      @submit=${(event: SubmitEvent) => {
        event.preventDefault()
        alert(JSON.stringify(Object.fromEntries(new FormData(event.target as HTMLFormElement))))
      }}
    >
      <lzt-combobox
        name="customer"
        label="取引先"
        placeholder="会社名で探す"
        required
        error="取引先を一覧から選んでください"
      >
        <lzt-option value="aozora">青空商店</lzt-option>
        <lzt-option value="midori">みどり印刷</lzt-option>
      </lzt-combobox>
      <div>
        <button>送信</button>
        <button type="reset">リセット</button>
      </div>
    </form>
  `
}

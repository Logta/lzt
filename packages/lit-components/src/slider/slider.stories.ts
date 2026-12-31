import type { Meta, StoryObj } from '@storybook/web-components'
import { html } from 'lit'
import './slider'

const meta: Meta = {
  title: 'Components/Slider',
  component: 'lzt-slider',
  tags: ['autodocs'],
  argTypes: {
    label: { control: 'text', description: '見出し' },
    help: { control: 'text', description: '補足' },
    error: { control: 'text', description: 'エラー文。invalid のときに出る' },
    value: { control: 'number', description: '今の値。無ければ範囲の中央' },
    min: { control: 'number', description: '最小' },
    max: { control: 'number', description: '最大' },
    step: { control: 'number', description: '1段階の大きさ' },
    size: { control: 'select', options: ['sm', 'md', 'lg'], description: '大きさ' },
    invalid: { control: 'boolean', description: 'アプリが見つけた誤りがある' },
    disabled: { control: 'boolean', description: '無効' }
  },
  args: {
    label: 'エージェント数',
    help: '',
    error: '',
    value: 200,
    min: 10,
    max: 1000,
    step: 10,
    size: 'md',
    invalid: false,
    disabled: false
  },
  render: args => html`
    <lzt-slider
      .label=${args.label}
      .help=${args.help}
      .error=${args.error}
      .min=${args.min}
      .max=${args.max}
      .step=${args.step}
      .value=${args.value}
      .size=${args.size}
      ?invalid=${args.invalid}
      ?disabled=${args.disabled}
    ></lzt-slider>
  `
}

export default meta
type Story = StoryObj

export const Default: Story = {}

/** 単位は `suffix` の slot に、計算の要る書式は `format` に渡す。どちらも読み上げに伝わる */
export const Units: Story = {
  render: () => html`
    <div style="display: grid; gap: 1rem;">
      <lzt-slider label="ペナルティ率" value="5" step="5"><span slot="suffix">%</span></lzt-slider>
      <lzt-slider
        label="蒸発率"
        min="0.9"
        max="0.999"
        step="0.001"
        value="0.95"
        .format=${(value: number) => `${(value * 100).toFixed(1)}%`}
      ></lzt-slider>
    </div>
  `
}

export const Invalid: Story = {
  args: {
    label: '同時に送る件数',
    value: 80,
    min: 0,
    max: 100,
    step: 1,
    error: '今の契約では50件までです',
    invalid: true
  }
}

export const Disabled: Story = {
  args: { disabled: true }
}

export const Sizes: Story = {
  render: () => html`
    <div style="display: grid; gap: 1rem;">
      ${['sm', 'md', 'lg'].map(size => html`<lzt-slider label=${size} size=${size}></lzt-slider>`)}
    </div>
  `
}

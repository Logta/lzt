import type { Meta, StoryObj } from '@storybook/web-components'
import { html } from 'lit'
import './split'

const meta: Meta = {
  title: 'Components/Split',
  component: 'lzt-split',
  tags: ['autodocs'],
  argTypes: {
    label: { control: 'text', description: '境目の名前。読み上げに使う' },
    orientation: { control: 'select', options: ['horizontal', 'vertical'], description: '領域を並べる向き' },
    value: { control: 'number', description: 'start の大きさ(%)' },
    min: { control: 'number', description: '下限(%)' },
    max: { control: 'number', description: '上限(%)' }
  },
  args: { label: '一覧の幅', orientation: 'horizontal', value: 30, min: 10, max: 90 }
}

export default meta
type Story = StoryObj

export const Default: Story = {
  render: args => html`
    <lzt-split
      label=${args.label}
      .orientation=${args.orientation}
      .value=${args.value}
      .min=${args.min}
      .max=${args.max}
      style="height: 16rem"
    >
      <div slot="start">一覧</div>
      <div slot="end">本文</div>
    </lzt-split>
  `
}

/** 3つ以上に分けるときは、入れ子にする */
export const Nested: Story = {
  render: () => html`
    <lzt-split label="一覧の幅" value="25" style="height: 20rem">
      <div slot="start">一覧</div>
      <lzt-split slot="end" label="本文の高さ" orientation="vertical" value="60">
        <div slot="start">本文</div>
        <div slot="end">プレビュー</div>
      </lzt-split>
    </lzt-split>
  `
}

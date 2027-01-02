import type { Meta, StoryObj } from '@storybook/web-components'
import { html } from 'lit'
import '../badge/badge'
import '../button/button'
import '../text-field/text-field'
import './icon'
import { iconNames } from './icons'

const meta: Meta = {
  title: 'Components/Icon',
  component: 'lzt-icon',
  tags: ['autodocs'],
  argTypes: {
    name: { control: 'select', options: iconNames, description: '図形の名前' },
    label: { control: 'text', description: '読み上げる名前。無ければ飾りとして扱う' }
  },
  args: { name: 'play', label: '' },
  render: args => html`<lzt-icon .name=${args.name} .label=${args.label}></lzt-icon>`
}

export default meta
type Story = StoryObj

export const Default: Story = {}

/** 使える図形のすべて */
export const All: Story = {
  render: () => html`
    <ul
      style="display: grid; grid-template-columns: repeat(auto-fill, minmax(9rem, 1fr)); gap: 1.5rem 1rem; margin: 0; padding: 0; list-style: none"
    >
      ${iconNames.map(
        name => html`
          <li style="display: grid; justify-items: center; gap: 0.5rem; font-size: 0.75rem">
            <lzt-icon name=${name} style="font-size: 1.25rem"></lzt-icon>${name}
          </li>
        `
      )}
    </ul>
  `
}

/** ボタン・入力欄・Badge の中では、部品の大きさに合う */
export const InComponents: Story = {
  render: () => html`
    <div style="display: flex; flex-wrap: wrap; align-items: end; gap: 0.75rem">
      ${(['xs', 'sm', 'md', 'lg'] as const).map(size => html`<lzt-button size=${size}><lzt-icon slot="prefix" name="plus"></lzt-icon>追加</lzt-button>`)}
      <lzt-button variant="ghost" aria-label="閉じる"><lzt-icon slot="prefix" name="x"></lzt-icon></lzt-button>
      <lzt-text-field label="検索"><lzt-icon slot="prefix" name="search"></lzt-icon></lzt-text-field>
      <lzt-badge tone="success"><lzt-icon slot="prefix" name="check"></lzt-icon>支払い済み</lzt-badge>
    </div>
  `
}

/** 大きさと色は、周りの文字に合わせる。大きく見せるときは `font-size` で変える */
export const WithText: Story = {
  render: () => html`
    <p style="font-size: 0.875rem">外部のサイトを開きます <lzt-icon name="external-link"></lzt-icon></p>
    <p style="font-size: 1.5rem; color: var(--lzt-color-accent, #2563eb)">
      <lzt-icon name="bookmark"></lzt-icon> 保存した項目
    </p>
    <p><lzt-icon name="search" style="font-size: 2.5rem"></lzt-icon></p>
  `
}

/** 図形だけで意味を伝えるときは、`label` を付ける */
export const Labelled: Story = {
  render: () => html`<p>青空商店 <lzt-icon name="check" label="支払い済み"></lzt-icon></p>`
}

import type { Meta, StoryObj } from '@storybook/web-components'
import { html } from 'lit'
import '../icon/icon'
import './tree'

const meta: Meta = {
  title: 'Components/Tree',
  component: 'lzt-tree',
  subcomponents: { 'lzt-tree-item': 'lzt-tree-item' },
  tags: ['autodocs'],
  argTypes: { label: { control: 'text', description: '一覧の名前。画面には出さず、読み上げに使う' } },
  args: { label: 'ファイル' }
}

export default meta
type Story = StoryObj

export const Default: Story = {
  render: args => html`
    <lzt-tree label=${args.label} style="max-width: 20rem">
      <lzt-tree-item value="assets" label="assets" expandable></lzt-tree-item>
      <lzt-tree-item value="styles" label="styles" expandable open>
        <lzt-tree-item value="styles/print.css" label="print.css"></lzt-tree-item>
        <lzt-tree-item value="styles/slides.css" label="slides.css" current></lzt-tree-item>
      </lzt-tree-item>
      <lzt-tree-item value="index.html" label="index.html"></lzt-tree-item>
    </lzt-tree>
  `
}

export const WithIcons: Story = {
  render: () => html`
    <lzt-tree label="ファイル" style="max-width: 20rem">
      <lzt-tree-item value="styles" label="styles" expandable open>
        <lzt-icon slot="prefix" name="folder-open"></lzt-icon>
        <lzt-tree-item value="styles/slides.css" label="slides.css">
          <lzt-icon slot="prefix" name="file"></lzt-icon>
        </lzt-tree-item>
      </lzt-tree-item>
    </lzt-tree>
  `
}

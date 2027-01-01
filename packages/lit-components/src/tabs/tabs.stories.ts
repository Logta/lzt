import type { Meta, StoryObj } from '@storybook/web-components'
import { html, render } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import './tabs'
import type { TabCloseEvent, Tabs } from './tabs'

const meta: Meta = {
  title: 'Components/Tabs',
  component: 'lzt-tabs',
  subcomponents: { 'lzt-tab': 'lzt-tab' },
  tags: ['autodocs'],
  argTypes: {
    label: { control: 'text', description: '並びの名前。画面には出さず、読み上げに使う' },
    value: { control: 'select', options: ['all', 'unpaid', 'paid'], description: '選んでいるタブの値' }
  },
  args: { label: '請求書の状態', value: 'all' }
}

export default meta
type Story = StoryObj

export const Default: Story = {
  render: args => html`
    <lzt-tabs label=${args.label} .value=${args.value}>
      <lzt-tab value="all">すべて</lzt-tab>
      <lzt-tab value="unpaid">未払い</lzt-tab>
      <lzt-tab value="paid">支払い済み</lzt-tab>
    </lzt-tabs>
  `
}

/** 部品はタブを取り除かない。アプリが、タブを外すのと、次に選ぶタブを決めるのを一緒にする */
export const Closable: Story = {
  render: () => {
    const root = document.createElement('div')
    let files = ['index.html', 'slides.css', 'slides.js']
    let value = files[0]
    const show = () =>
      render(
        html`
          <lzt-tabs
            label="開いているファイル"
            .value=${value ?? ''}
            @change=${(event: Event) => (value = (event.currentTarget as Tabs).value)}
            @tabclose=${({ detail }: TabCloseEvent) => {
              const index = files.indexOf(detail.value)
              files = files.filter(file => file !== detail.value)
              if (value === detail.value) value = files[Math.min(index, files.length - 1)]
              show()
            }}
          >
            ${repeat(
              files,
              file => file,
              file => html`<lzt-tab value=${file} closable>${file}</lzt-tab>`
            )}
          </lzt-tabs>
        `,
        root
      )
    show()
    return root
  }
}

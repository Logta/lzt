import type { Meta, StoryObj } from '@storybook/web-components'
import { html } from 'lit'
import '../badge/badge'
import '../button/button'
import './card'

const meta: Meta = {
  title: 'Components/Card',
  component: 'lzt-card',
  tags: ['autodocs'],
  argTypes: {
    padding: {
      control: 'select',
      options: ['none', 'sm', 'md', 'lg'],
      description: '本文の内側の余白。none は端まで見せる'
    }
  },
  args: { padding: 'md' },
  render: args => html`
    <lzt-card .padding=${args.padding} style="max-width: 24rem">
      <h3 slot="header">みどり印刷</h3>
      未払いの請求書が2件あります。
      <lzt-button slot="footer" size="sm">請求書を見る</lzt-button>
    </lzt-card>
  `
}

export default meta
type Story = StoryObj

export const Default: Story = {}

export const BodyOnly: Story = {
  render: () => html`<lzt-card style="max-width: 24rem">見出しもボタンも無い、本文だけのカード。</lzt-card>`
}

/** 画像や図を、端まで見せる */
export const WithoutPadding: Story = {
  render: () => html`
    <lzt-card padding="none" style="max-width: 24rem">
      <h3 slot="header">今月の売上</h3>
      <svg
        viewBox="0 0 240 80"
        role="img"
        aria-label="月の後半に増えている"
        style="display: block; background: var(--lzt-color-accent-soft, #eff6ff)"
      >
        <path d="M0 70 60 60 120 45 180 30 240 10" fill="none" stroke="#2563eb" stroke-width="2"></path>
      </svg>
    </lzt-card>
  `
}

/** 一覧にするときは、外側の要素で意味を付ける。リンクを広げると、カードのどこを押しても開ける */
export const LinkedList: Story = {
  render: () => html`
    <style>
      .card-list {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
        gap: 1rem;
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .card-list lzt-card {
        height: 100%;
      }
      .card-list a::after {
        content: '';
        position: absolute;
        inset: 0;
      }
      .card-list lzt-button {
        position: relative;
      }
    </style>
    <ul class="card-list">
      ${[
        ['INV-001', 'success', '支払い済み', 'みどり印刷'],
        ['INV-002', 'danger', '期限切れ', 'あおば商店。5月分と6月分をまとめた請求書です。']
      ].map(
        ([id, tone, status, text]) => html`
          <li>
            <lzt-card>
              <h3 slot="header"><a href="#${id}">${id}</a> <lzt-badge tone=${tone}>${status}</lzt-badge></h3>
              ${text}
              <lzt-button slot="footer" size="sm">${id} を複製</lzt-button>
            </lzt-card>
          </li>
        `
      )}
    </ul>
  `
}

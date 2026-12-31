import type { Meta, StoryObj } from '@storybook/web-components'
import { html, render, type TemplateResult } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import '../badge/badge'
import '../button/button'
import './table'
import type { RowMoveEvent, SortChangeEvent, TableSort } from './table'

const meta: Meta = {
  title: 'Components/Table',
  component: 'lzt-table',
  subcomponents: {
    'lzt-table-row': 'lzt-table-row',
    'lzt-table-header': 'lzt-table-header',
    'lzt-table-cell': 'lzt-table-cell'
  },
  tags: ['autodocs'],
  argTypes: {
    label: { control: 'text', description: '表の名前。画面には出さず、読み上げに使う' },
    columns: { control: 'text', description: '列の幅。長さか、残りを分ける比(fr)を左から並べる' }
  },
  args: { label: '論文の一覧', columns: '2fr 6rem 8rem' }
}

export default meta
type Story = StoryObj

const papers = [
  { id: 1, title: '群れの創発', year: 2024, state: '読了' },
  { id: 2, title: '進化する通信の、小さな集団での安定性について', year: 2019, state: '読みかけ' },
  { id: 3, title: '協力の起源', year: 2021, state: '未読' }
]
type Paper = (typeof papers)[number]

const cells = ({ title, year, state }: Paper) => html`
  <lzt-table-header>${title}</lzt-table-header>
  <lzt-table-cell align="end">${year}</lzt-table-cell>
  <lzt-table-cell><lzt-badge tone=${state === '読了' ? 'success' : 'neutral'}>${state}</lzt-badge></lzt-table-cell>
`

/** 状態を持つ例。アプリでは React や Solid が受け持つ */
function stateful<State>(
  initial: State,
  view: (state: State, set: (change: Partial<State>) => void) => TemplateResult
) {
  const root = document.createElement('div')
  let state = initial
  const set = (change: Partial<State>) => {
    state = { ...state, ...change }
    render(view(state, set), root)
  }
  set({})
  return root
}

export const Default: Story = {
  render: args => html`
    <lzt-table label=${args.label} columns=${args.columns}>
      <lzt-table-row slot="header">
        <lzt-table-header>題名</lzt-table-header>
        <lzt-table-header align="end">年</lzt-table-header>
        <lzt-table-header>状態</lzt-table-header>
      </lzt-table-row>
      ${papers.map(paper => html`<lzt-table-row>${cells(paper)}</lzt-table-row>`)}
    </lzt-table>
  `
}

/** 部品は並べ替えない。アプリが、行の順と sort を一緒に変える */
export const Sortable: Story = {
  render: () =>
    stateful<{ by: 'title' | 'year'; sort: TableSort }>({ by: 'year', sort: 'descending' }, ({ by, sort }, set) => {
      const direction = sort === 'ascending' ? 1 : -1
      const sorted = papers.toSorted(
        (a, b) => direction * (by === 'year' ? a.year - b.year : a.title.localeCompare(b.title, 'ja'))
      )
      const header = (key: typeof by, text: string, align: string) => html`
        <lzt-table-header
          align=${align}
          sort=${by === key ? sort : 'none'}
          @sortchange=${(event: SortChangeEvent) => set({ by: key, sort: event.detail.sort })}
          >${text}</lzt-table-header
        >
      `
      return html`
        <lzt-table label="論文の一覧" columns="2fr 6rem 8rem">
          <lzt-table-row slot="header">
            ${header('title', '題名', 'start')} ${header('year', '年', 'end')}
            <lzt-table-header>状態</lzt-table-header>
          </lzt-table-row>
          ${repeat(
            sorted,
            paper => paper.id,
            paper => html`<lzt-table-row>${cells(paper)}</lzt-table-row>`
          )}
        </lzt-table>
      `
    })
}

/**
 * 行の先頭のボタンをつかんで動かすか、押して「上へ」「下へ」などを選ぶ。部品は行を動かさず、アプリが並べ替える。
 * 行の key には、並びの番号ではなく行の id を使う
 */
export const Reorderable: Story = {
  render: () =>
    stateful(
      {
        rows: Array.from({ length: 12 }, (_, i) => ({
          ...papers[i % 3],
          id: i,
          title: `${papers[i % 3].title} ${i + 1}`
        }))
      },
      ({ rows }, set) => html`
        <lzt-table
          label="読む順番"
          columns="2fr 6rem 8rem"
          style="max-height: 24rem"
          reorderable
          @rowmove=${({ detail: { from, to } }: RowMoveEvent) => {
            const moved = rows.toSpliced(from, 1)
            set({ rows: moved.toSpliced(to, 0, rows[from]) })
          }}
        >
          <lzt-table-row slot="header">
            <lzt-table-header>題名</lzt-table-header>
            <lzt-table-header align="end">年</lzt-table-header>
            <lzt-table-header>状態</lzt-table-header>
          </lzt-table-row>
          ${repeat(
            rows,
            paper => paper.id,
            paper => html`<lzt-table-row>${cells(paper)}</lzt-table-row>`
          )}
        </lzt-table>
      `
    )
}

/** 行の余白を押しても、題名のボタンを押したことになる。キーボードでは、題名のボタンを使う */
export const InteractiveRows: Story = {
  render: () =>
    stateful(
      { open: 1 },
      ({ open }, set) => html`
        <style>
          .title {
            padding: 0;
            border: 0;
            background: none;
            color: inherit;
            font: inherit;
            text-align: start;
            text-decoration: underline;
            cursor: pointer;
          }
        </style>
        <lzt-table label="論文の一覧" columns="2fr 6rem 8rem">
          <lzt-table-row slot="header">
            <lzt-table-header>題名</lzt-table-header>
            <lzt-table-header align="end">年</lzt-table-header>
            <lzt-table-header>操作</lzt-table-header>
          </lzt-table-row>
          ${papers.map(
            ({ id, title, year }) => html`
              <lzt-table-row interactive ?current=${id === open}>
                <lzt-table-header
                  ><button class="title" type="button" @click=${() => set({ open: id })}>
                    ${title}
                  </button></lzt-table-header
                >
                <lzt-table-cell align="end">${year}</lzt-table-cell>
                <lzt-table-cell
                  ><lzt-button size="sm" variant="ghost" aria-label="${title} を複製">複製</lzt-button></lzt-table-cell
                >
              </lzt-table-row>
            `
          )}
        </lzt-table>
        <p>開いている論文: ${papers.find(({ id }) => id === open)!.title}</p>
      `
    )
}

export const TwoHeaderRows: Story = {
  render: () => html`
    <lzt-table label="条件ごとの結果" columns="2fr 1fr 1fr 1fr 1fr">
      <lzt-table-row slot="header">
        <lzt-table-header rowspan="2">条件</lzt-table-header>
        <lzt-table-header colspan="2">協力率</lzt-table-header>
        <lzt-table-header colspan="2">生存率</lzt-table-header>
      </lzt-table-row>
      <lzt-table-row slot="header">
        ${['開始', '終了', '開始', '終了'].map(text => html`<lzt-table-header align="end">${text}</lzt-table-header>`)}
      </lzt-table-row>
      ${[
        ['近くだけと対戦', '50.0%', '82.4%', '100%', '71.0%'],
        ['全員と対戦', '50.0%', '3.1%', '100%', '18.5%']
      ].map(
        ([name, ...values]) => html`
          <lzt-table-row>
            <lzt-table-header>${name}</lzt-table-header>
            ${values.map(value => html`<lzt-table-cell align="end">${value}</lzt-table-cell>`)}
          </lzt-table-row>
        `
      )}
    </lzt-table>
  `
}

/** 高さを決めると表の中でスクロールし、見出しが残る */
export const ManyRows: Story = {
  render: () => html`
    <lzt-table label="論文の一覧" columns="2fr 6rem 8rem" style="height: 20rem">
      <lzt-table-row slot="header">
        <lzt-table-header>題名</lzt-table-header>
        <lzt-table-header align="end">年</lzt-table-header>
        <lzt-table-header>状態</lzt-table-header>
      </lzt-table-row>
      ${Array.from({ length: 1000 }, (_, i) => html`<lzt-table-row>${cells({ ...papers[i % 3], title: `${i + 1}. ${papers[i % 3].title}` })}</lzt-table-row>`)}
    </lzt-table>
  `
}

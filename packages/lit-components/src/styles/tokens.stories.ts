import type { Meta, StoryObj } from '@storybook/web-components'
import { html, type TemplateResult } from 'lit'
import { colorRows, contrast, fixedRows, fromHex, pairRows } from '../test/tokens-doc'
import { tokens } from '../tokens'

const meta: Meta = {
  title: 'Design/Tokens',
  tags: ['autodocs'],
  parameters: {
    controls: { disable: true },
    docs: {
      description: { component: '値は src/tokens.ts、用途と組み合わせは docs/design/tokens.md から読んでいる。' }
    }
  }
}

export default meta
type Story = StoryObj

const themes = ['light', 'dark'] as const
const purposes = new Map(
  [...colorRows.map(({ name, purpose }) => ({ name: `--lzt-color-${name}`, purpose })), ...fixedRows].map(
    ({ name, purpose }) => [name, purpose.replace(/`/g, '')]
  )
)

const table = (headings: string[], rows: unknown[][]) => html`
  <table style="border-collapse: collapse; text-align: start; font: 0.875rem/1.5 sans-serif; color: inherit;">
    <thead>
      <tr>
        ${headings.map(heading => html`<th style="padding: 0.5rem 1rem 0.5rem 0; text-align: start;">${heading}</th>`)}
      </tr>
    </thead>
    <tbody>
      ${rows.map(
        cells =>
          html`<tr>
            ${cells.map(cell => html`<td style="padding: 0.5rem 1rem 0.5rem 0;">${cell}</td>`)}
          </tr>`
      )}
    </tbody>
  </table>
`
const code = (text: string) => html`<code style="white-space: nowrap;">${text}</code>`

type FixedGroup = Exclude<keyof typeof tokens, 'color' | 'font'>
const fixed = (group: FixedGroup, sample: (value: string) => TemplateResult): Story => ({
  render: () =>
    table(
      ['名前', '値', '用途', '例'],
      Object.values<{ name: string; value: string }>(tokens[group]).map(({ name, value }) => [
        code(name),
        code(value),
        purposes.get(name),
        sample(value)
      ])
    )
})
const box = (style: string) => html`<div style="border: 1px solid; ${style}"></div>`

/** どちらのテーマの値も、ツールバーの指定によらず並べて出す */
export const Colors: Story = {
  render: () =>
    table(
      ['名前', '用途', ...themes],
      Object.entries(tokens.color).map(([name, color]) => [
        code(color.name),
        purposes.get(`--lzt-color-${name}`),
        ...themes.map(
          theme => html`
            <div style="display: flex; align-items: center; gap: 0.5rem;">
              <span style="width: 2.5rem; height: 2rem; border: 1px solid #6b7280; background: ${color[theme]};"></span>
              ${code(color[theme])}
            </div>
          `
        )
      ])
    )
}

/** 比は WCAG 2.2 のコントラスト比。4.5 は文字、3 は枠線やフォーカスの表示の下限 */
export const ColorPairs: Story = {
  render: () =>
    table(
      ['前景', '背景', '下限', ...themes],
      pairRows.map(({ front, back, minimum }) => [
        code(front),
        code(back),
        minimum,
        ...themes.map(theme => {
          const [color, background] = [front, back].map(name => tokens.color[name as keyof typeof tokens.color][theme])
          const ratio = contrast(fromHex(color), fromHex(background))
          return html`
            <div style="display: flex; align-items: center; gap: 0.5rem;">
              <span
                style="min-width: 5rem; padding: 0.375rem 0.75rem; text-align: center; background: ${background}; color: ${color};"
              >
                ${minimum === 3 ? html`<span style="display: block; height: 1.3125rem; border: 2px solid;"></span>` : '文字 Aa'}
              </span>
              ${ratio.toFixed(2)} ${ratio >= minimum ? '✓' : '✗ 不足'}
            </div>
          `
        })
      ])
    )
}

export const Space = fixed(
  'space',
  value => html`<div style="width: ${value}; height: 1rem; background: currentColor;"></div>`
)

export const Text = fixed(
  'text',
  value => html`<span style="font-size: ${value}; line-height: 1.5; white-space: nowrap;">請求書 Aa</span>`
)

export const Leading = fixed(
  'leading',
  value =>
    html`<div style="max-width: 16rem; font-size: 0.875rem; line-height: ${value};">
      見出しや本文の行間を揃えるための値。2行以上になったときの見え方を確かめる。
    </div>`
)

export const Weight = fixed(
  'weight',
  value => html`<span style="font-size: 1rem; font-weight: ${value}; white-space: nowrap;">請求書 Aa</span>`
)

export const Radius = fixed('radius', value => box(`width: 6rem; height: 3rem; border-radius: ${value};`))

export const ControlHeight = fixed('control', value => box(`width: 6rem; height: ${value};`))

export const Container = fixed(
  'container',
  value => html`<div style="width: ${value}; max-width: 100%; height: 1rem; background: currentColor;"></div>`
)

export const Focus = fixed(
  'focus',
  value =>
    html`<div
      style="width: 3rem; height: 1.5rem; margin: 0.25rem; outline: ${value} solid currentColor; outline-offset: ${value};"
    ></div>`
)

/** 影は、dark の背景の上ではほとんど見えない */
export const Shadow = fixed(
  'shadow',
  value =>
    html`<div
      style="width: 8rem; height: 4rem; margin: 1rem; background: light-dark(${tokens.color.bg.light}, ${tokens.color.bg.dark}); box-shadow: ${value};"
    ></div>`
)

export const Typeface: Story = {
  render: () =>
    table(
      ['名前', '既定', '例'],
      Object.values(tokens.font).map(({ name, value }) => [
        code(name),
        code(value),
        html`<span style="font-family: ${value}; font-size: 1rem;">請求書 Aa 0123</span>`
      ])
    )
}

import type { Meta, StoryObj } from '@storybook/web-components'
import { html, nothing } from 'lit'
import '../button/button'
import '../dialog/dialog'
import { example, invoices, wait, type Invoice } from './example'

const meta: Meta = { title: 'Patterns/破壊的な操作' }

export default meta
type Story = StoryObj

const rows = (items: Invoice[], action: (item: Invoice) => unknown) => html`
  <ul>
    ${items.map(
      item =>
        html`<li>
          <span>${item.to} <span class="muted">${item.id}</span></span
          >${action(item)}
        </li>`
    )}
  </ul>
`

/** 取り消せる操作は、確認せずに行い、「元に戻す」を出す */
export const Undo: Story = {
  render: () => {
    const root = example({ items: invoices, archived: null as Invoice | null }, ({ items, archived }, set) => {
      const archive = async (item: Invoice) => {
        set({ items: items.filter(other => other !== item), archived: item })
        // 押したボタンが消えるので、次に使う操作へフォーカスを移す
        const undo = root.querySelector('lzt-button')!
        await undo.updateComplete
        undo.focus()
      }
      const undo = () => {
        set({ items: invoices.filter(item => item === archived || items.includes(item)), archived: null })
        root.querySelector<HTMLElement>('h2')!.focus()
      }
      return html` <div class="stack narrow">
        <h2 tabindex="-1">請求書</h2>
        <div class="bar">
          <p role="status">${archived ? `${archived.id} をアーカイブしました` : ''}</p>
          ${archived ? html`<lzt-button size="sm" @click=${undo}>元に戻す</lzt-button>` : nothing}
        </div>
        ${rows(
          items,
          item => html`
            <lzt-button size="sm" aria-label="${item.id} をアーカイブ" @click=${() => archive(item)}
              >アーカイブ</lzt-button
            >
          `
        )}
      </div>`
    })
    return root
  }
}

/** 取り消せない操作だけ確認する */
export const Confirm: Story = {
  render: () => {
    const root = example(
      { items: invoices, target: null as Invoice | null, deleting: false },
      ({ items, target, deleting }, set) => {
        const dialog = () => root.querySelector('lzt-dialog')!
        const open = (item: Invoice) => {
          set({ target: item })
          dialog().open = true
        }
        const remove = async () => {
          set({ deleting: true })
          await wait()
          const index = items.indexOf(target!)
          dialog().open = false
          set({ items: items.filter(item => item !== target), deleting: false })
          // 開いたボタンは行ごと消えたので、隣の行へ移す。無ければ見出しへ
          const buttons = [...root.querySelectorAll<HTMLElement>('li lzt-button')]
          const next = buttons[Math.min(index, buttons.length - 1)] ?? root.querySelector<HTMLElement>('h2')!
          next.focus()
        }
        return html` <div class="stack narrow">
            <h2 tabindex="-1">請求書</h2>
            ${rows(
              items,
              item => html`
                <lzt-button
                  size="sm"
                  variant="outline"
                  tone="danger"
                  aria-label="${item.id} を削除"
                  @click=${() => open(item)}
                  >削除</lzt-button
                >
              `
            )}
          </div>
          <lzt-dialog label="${target?.id} を削除しますか?" closedby="${deleting ? 'none' : 'closerequest'}">
            ${target?.to}への請求書(${target?.amount})を削除します。元に戻せません。
            <lzt-button
              slot="footer"
              ?disabled=${deleting}
              @click=${() => {
                dialog().open = false
              }}
              >キャンセル</lzt-button
            >
            <lzt-button slot="footer" variant="solid" tone="danger" ?loading=${deleting} @click=${remove}
              >請求書を削除</lzt-button
            >
          </lzt-dialog>`
      }
    )
    return root
  }
}

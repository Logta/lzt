import type { Meta, StoryObj } from '@storybook/web-components'
import { html, nothing } from 'lit'
import '../button/button'
import '../switch/switch'
import '../text-field/text-field'
import '../textarea/textarea'
import { example, wait } from './example'

const meta: Meta = {
  title: 'Patterns/フォーム',
  argTypes: {
    outcome: {
      control: 'select',
      options: ['success', 'taken', 'offline'],
      description: '送信の結果(成功 / 登録済みのメールアドレス / 通信の切断)'
    }
  }
}

export default meta
type Story = StoryObj<{ outcome: 'success' | 'taken' | 'offline' }>

const render: Story['render'] = ({ outcome }) => {
  let next = outcome
  const root = example({ done: false, sending: false, taken: false, offline: false }, (state, set) => {
    const submit = async (event: SubmitEvent) => {
      event.preventDefault()
      set({ sending: true, taken: false, offline: false })
      await wait()
      set({ sending: false, done: next === 'success', taken: next === 'taken', offline: next === 'offline' })
      if (next === 'success') root.querySelector<HTMLElement>('h2')!.focus()
      if (next === 'taken') root.querySelector<HTMLElement>('[name=email]')!.focus()
      // もう一度送ると成功する
      next = 'success'
    }
    if (state.done) {
      return html`
        <div class="state">
          <h2 tabindex="-1">取引先を登録しました</h2>
          <p>この取引先への請求書を作成できます。</p>
          <lzt-button variant="solid" tone="accent">請求書を作成</lzt-button>
        </div>`
    }
    return html`
      <form class="stack narrow" @submit=${submit}>
        <h2>取引先を登録</h2>
        <lzt-text-field name="name" label="会社名" required autocomplete="organization"></lzt-text-field>
        <lzt-text-field
          name="email"
          type="email"
          label="メールアドレス"
          help="請求書の送り先になります"
          required
          autocomplete="email"
          error=${state.taken ? 'このアドレスは登録済みです。別のアドレスを入力してください' : ''}
          ?invalid=${state.taken}
          @input=${() => state.taken && set({ taken: false })}
        ></lzt-text-field>
        <lzt-textarea name="note" label="備考"></lzt-textarea>
        <lzt-switch name="notify" label="支払期限の前に知らせる"></lzt-switch>
        <div role="alert">
          ${state.offline
            ? html`<p class="danger">登録できませんでした。通信を確かめて、もう一度「登録」を押してください。入力した内容は残っています。</p>`
            : nothing}
        </div>
        <div class="actions">
          <lzt-button>キャンセル</lzt-button>
          <lzt-button type="submit" variant="solid" tone="accent" ?loading=${state.sending}>登録</lzt-button>
        </div>
      </form>`
  })
  return root
}

export const Success: Story = { args: { outcome: 'success' }, render }

/** アプリが見つけた誤り。その欄に出し、フォーカスを移す */
export const FieldError: Story = { args: { outcome: 'taken' }, render }

/** 送信そのものの失敗。ボタンの近くに出し、入力は残す。もう一度押すと成功する */
export const SubmissionFailed: Story = { args: { outcome: 'offline' }, render }

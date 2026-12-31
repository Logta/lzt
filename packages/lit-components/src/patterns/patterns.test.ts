import { beforeEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { axeViolations, mount, pointerAway, settle } from '../test/utils'
import * as actions from './actions.stories'
import * as destructive from './destructive.stories'
import * as forms from './forms.stories'
import * as layout from './layout.stories'
import * as states from './states.stories'
import * as toggles from './toggles.stories'

type Example = { args?: object; render?: unknown }

async function show(story: Example) {
  const root = (story.render as (args: object) => HTMLElement)(story.args ?? {})
  ;(await mount('<main></main>')).append(root)
  await settle()
  return root
}

const button = (name: string) => page.getByRole('button', { name, exact: true })
const focused = () => {
  let element = document.activeElement
  while (element?.shadowRoot?.activeElement) element = element.shadowRoot.activeElement
  return (
    element?.getAttribute('aria-label') ??
    (element?.getRootNode() as ShadowRoot | undefined)?.host?.textContent?.trim() ??
    element?.textContent?.trim()
  )
}

beforeEach(async () => {
  await page.viewport(1000, 700)
  await pointerAway()
})

const stories = Object.entries({ actions, forms, states, destructive, layout, toggles }).flatMap(
  ([file, { default: _, ...rest }]) =>
    Object.entries(rest as Record<string, Example>).map(([name, story]) => ({ name: `${file} ${name}`, story }))
)

describe('patterns', () => {
  it.each(stories)('have no accessibility violations in light and dark: $name', async ({ story }) => {
    const root = await show(story)
    for (const theme of ['light', 'dark']) {
      root.dataset.lztTheme = theme
      // Lets the colors of the components finish their transition
      await new Promise(resolve => setTimeout(resolve, 200))
      expect(await axeViolations(root)).toEqual([])
    }
  })

  it('actions: show one strong button only', async () => {
    const root = await show(actions.PrimaryAction)
    expect(root.querySelectorAll('[variant=solid]')).toHaveLength(1)
  })

  it('toggles: have a name together, say which one is chosen, and leave the strong look to the main action', async () => {
    const root = await show(toggles.View)
    await expect.element(page.getByRole('group', { name: '表示' })).toBeVisible()
    const pressed = () =>
      [...root.querySelectorAll('.toggles lzt-button')].map(element => element.getAttribute('aria-pressed'))
    expect(pressed()).toEqual(['true', 'false'])
    await userEvent.click(button('合計'))
    expect(pressed()).toEqual(['false', 'true'])
    expect(focused()).toBe('合計')
    expect(root.querySelectorAll('.toggles [variant=solid]')).toHaveLength(0)
  })

  it('toggles: send the choice with the form', async () => {
    const root = await show(toggles.Choice)
    await expect.element(page.getByRole('group', { name: '書き出す期間' })).toBeVisible()
    await userEvent.click(button('3か月'))
    await userEvent.click(button('書き出す'))
    await expect.poll(() => root.querySelector('[role=status]')!.textContent).toBe('3か月分を書き出しました')
  })

  it('inline edit: saves or cancels in place and gives the focus back', async () => {
    const root = await show(actions.InlineEdit)
    const edit = async (text: string, name: string) => {
      await userEvent.click(button('取引先の名前を変更'))
      await expect.poll(() => document.activeElement?.localName).toBe('lzt-text-field')
      await userEvent.fill(page.getByRole('textbox'), text)
      await userEvent.click(button(name))
      await expect.poll(focused).toBe('取引先の名前を変更')
    }
    await edit('取り消す名前', 'キャンセル')
    expect(root.textContent).toContain('青空商店')
    await edit('夕焼け商店', '名前を保存')
    expect(root.textContent).toContain('夕焼け商店')
  })

  const fillForm = async () => {
    await userEvent.fill(page.getByRole('textbox', { name: '会社名' }), '青空商店')
    await userEvent.fill(page.getByRole('textbox', { name: 'メールアドレス' }), 'a@example.com')
    await userEvent.click(button('登録'))
  }

  it('form: ends in a result with the next action', async () => {
    await show(forms.Success)
    await fillForm()
    await expect.poll(focused).toBe('取引先を登録しました')
    await expect.element(button('請求書を作成')).toBeVisible()
  })

  it('form: puts an error of the app at its field, until the value changes', async () => {
    const root = await show(forms.FieldError)
    await fillForm()
    const email = root.querySelector('[name=email]') as HTMLElement & { invalid: boolean }
    await expect.poll(() => email.invalid).toBe(true)
    expect(document.activeElement).toBe(email)
    await userEvent.fill(page.getByRole('textbox', { name: 'メールアドレス' }), 'b@example.com')
    expect(email.invalid).toBe(false)
  })

  it('form: keeps the input when sending failed, and can be sent again', async () => {
    const root = await show(forms.SubmissionFailed)
    await fillForm()
    await expect.poll(() => root.querySelector('[role=alert]')!.textContent).toContain('登録できませんでした')
    expect(root.querySelector<HTMLElement & { value: string }>('[name=name]')!.value).toBe('青空商店')
    await userEvent.click(button('登録'))
    await expect.poll(focused).toBe('取引先を登録しました')
  })

  it('states: a failure can be retried without losing the focus', async () => {
    const root = await show(states.Failed)
    await userEvent.click(button('もう一度読み込む'))
    expect(focused()).toBe('請求書')
    await expect.poll(() => root.querySelectorAll('li').length).toBe(3)
    expect(root.querySelector('[role=status]')!.textContent).toContain('3件')
  })

  it('undo: acts at once and offers the way back', async () => {
    const root = await show(destructive.Undo)
    await userEvent.click(button('INV-002 をアーカイブ'))
    await expect.poll(focused).toBe('元に戻す')
    expect(root.querySelectorAll('li')).toHaveLength(2)
    await userEvent.keyboard('{Enter}')
    await settle()
    expect([...root.querySelectorAll('li .muted')].map(id => id.textContent)).toEqual(['INV-001', 'INV-002', 'INV-003'])
  })

  it('confirm: starts at cancel, goes back to the opener, and to the next row after deleting', async () => {
    const root = await show(destructive.Confirm)
    await userEvent.click(button('INV-002 を削除'))
    await expect.poll(focused).toBe('キャンセル')
    expect(await axeViolations(root.querySelector('lzt-dialog')!)).toEqual([])
    await userEvent.keyboard('{Escape}')
    await expect.poll(focused).toBe('INV-002 を削除')
    expect(root.querySelectorAll('li')).toHaveLength(3)

    await userEvent.click(button('INV-002 を削除'))
    await userEvent.click(button('請求書を削除'))
    await expect.poll(focused).toBe('INV-003 を削除')
    expect(root.querySelectorAll('li')).toHaveLength(2)
  })

  it('list and detail: side by side when wide, one at a time when narrow', async () => {
    const root = await show(layout.ListAndDetail)
    const visible = () => ['.list', '.panel'].map(selector => !!root.querySelector(selector)?.getClientRects().length)
    await userEvent.click(button('INV-002 の詳細を表示'))
    expect(visible()).toEqual([true, true])
    expect(focused()).toBe('INV-002 の詳細を表示')

    await page.viewport(360, 700)
    expect(visible()).toEqual([false, true])
    await userEvent.click(button('一覧に戻る'))
    expect(visible()).toEqual([true, false])
    expect(focused()).toBe('INV-002 の詳細を表示')
    await userEvent.keyboard('{Enter}')
    expect(focused()).toBe('INV-002')
  })

  it.each(stories)('fit into 320px without scrolling sideways: $name', async ({ story }) => {
    await page.viewport(320, 700)
    await show(story)
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320)
  })

  it('theme setting: switches to a fixed theme and back', async () => {
    const root = await show(layout.ThemeSetting)
    const choose = async (name: string) => {
      await userEvent.click(page.getByRole('combobox', { name: 'テーマ' }))
      await userEvent.click(page.getByRole('option', { name }))
    }
    await choose('ダーク')
    expect(getComputedStyle(root).backgroundColor).toBe('rgb(17, 24, 39)')
    await choose('OS の設定に合わせる')
    expect(root.dataset.lztTheme).toBeUndefined()
  })
})

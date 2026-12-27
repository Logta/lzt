import type { Decorator, Preview } from '@storybook/web-components'
import { tokens } from '../src/tokens'
// data-lzt-theme の規則は部品が加えるので、部品の無いページのために読み込む
import '../src/styles/themes.css'

// tokens.css を読み込むとホバーの色がわずかに変わるので、背景と文字の色だけをここで付ける。
// ドキュメントのページは Storybook の配色のままにし、例の枠の中だけを切り替える。
const { bg, fg } = tokens.color
const style = document.head.appendChild(document.createElement('style'))
style.textContent = `
  body.sb-show-main:not(.sb-show-nopreview, .sb-show-errordisplay), .docs-story {
    color-scheme: var(--lzt-color-scheme, light dark);
    background: light-dark(${bg.light}, ${bg.dark});
    color: light-dark(${fg.light}, ${fg.dark});
  }
  .sbdocs-wrapper { color-scheme: light; }
`

const withTheme: Decorator = (story, { globals }) => {
  const { dataset } = document.documentElement
  if (globals.theme === 'system') delete dataset.lztTheme
  else dataset.lztTheme = globals.theme
  return story()
}

const preview: Preview = {
  decorators: [withTheme],
  initialGlobals: { theme: 'system' },
  globalTypes: {
    theme: {
      description: '部品のテーマ',
      toolbar: {
        title: 'テーマ',
        icon: 'mirror',
        dynamicTitle: true,
        items: [
          { value: 'system', title: 'OS の設定' },
          { value: 'light', title: 'light' },
          { value: 'dark', title: 'dark' }
        ]
      }
    }
  },
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i
      }
    }
  }
}

export default preview

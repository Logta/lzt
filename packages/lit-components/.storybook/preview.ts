import type { Preview } from '@storybook/web-components'

// 背景が白いので light に固定する。切り替えは #62 で足す
document.documentElement.dataset.lztTheme = 'light'

const preview: Preview = {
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

import type { StorybookConfig } from '@storybook/web-components-vite'

const config: StorybookConfig = {
  stories: ['../src/**/*.stories.@(js|jsx|mjs|ts|tsx)'],
  addons: [
    '@storybook/addon-links',
    '@storybook/addon-docs',
    '@chromatic-com/storybook'
  ],
  framework: {
    name: '@storybook/web-components-vite',
    options: {}
  },
  // Docker では --host 0.0.0.0 で起動する。許可するホストが無いと、検証を無効にするかを尋ねて止まる
  core: {
    allowedHosts: ['localhost', '127.0.0.1']
  },
  docs: {}
}

export default config

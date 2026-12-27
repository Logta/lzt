import type { StorybookConfig } from '@storybook/web-components-vite'
import { cssTarget } from '../css-target.ts'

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
  docs: {},
  // Storybook は vite.config.ts の cssTarget を引き継がない
  viteFinal: config => ({ ...config, build: { ...config.build, cssTarget } })
}

export default config

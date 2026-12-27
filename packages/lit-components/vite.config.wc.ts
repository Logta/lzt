import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import dts from 'vite-plugin-dts'
import { resolve } from 'path'
import { cssTarget } from './css-target'

/**
 * Vanilla JS / Web Components向けビルド設定
 * Shadow DOMで動作する標準的なWeb Components
 */
export default defineConfig({
  plugins: [
    tailwindcss(),
    dts({
      insertTypesEntry: true,
      rollupTypes: true,
      exclude: ['src/**/*.stories.ts', 'src/**/for-react.ts']
    })
  ],
  build: {
    cssTarget,
    outDir: 'dist/wc',
    lib: {
      entry: {
        index: resolve(__dirname, 'src/index.ts'),
        button: resolve(__dirname, 'src/button/button.ts'),
        dropdown: resolve(__dirname, 'src/dropdown/dropdown.ts')
      },
      formats: ['es']
    },
    rollupOptions: {
      external: ['lit'],
      output: {
        preserveModules: false,
        entryFileNames: '[name].js'
      }
    }
  }
})

import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import dts from 'vite-plugin-dts'
import { resolve } from 'path'

/**
 * React向けビルド設定
 * @lit/reactでラップされたReactコンポーネントとしてエクスポート
 */
export default defineConfig({
  plugins: [
    tailwindcss(),
    dts({
      insertTypesEntry: true,
      rollupTypes: true,
      exclude: ['src/**/*.stories.ts']
    })
  ],
  build: {
    // light-dark() が変換されると、アプリの color-scheme に従えなくなる
    cssTarget: ['chrome123', 'edge123', 'firefox120', 'safari17.5'],
    outDir: 'dist/react',
    lib: {
      entry: {
        index: resolve(__dirname, 'src/indexToReact.ts'),
        button: resolve(__dirname, 'src/button/for-react.ts'),
        dropdown: resolve(__dirname, 'src/dropdown/for-react.ts')
      },
      formats: ['es']
    },
    rollupOptions: {
      external: ['lit', 'react', '@lit/react'],
      output: {
        preserveModules: false,
        entryFileNames: '[name].js'
      }
    }
  }
})

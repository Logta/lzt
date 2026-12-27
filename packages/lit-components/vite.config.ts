import { defineConfig } from 'vite'
import dts from 'vite-plugin-dts'
import { resolve } from 'path'

export default defineConfig({
  plugins: [
    dts({
      insertTypesEntry: true,
      rollupTypes: true,
      exclude: ['src/**/*.stories.ts', 'src/**/*.test.ts', 'src/test/**', 'src/patterns/**']
    })
  ],
  build: {
    // 一緒に入れた Lit などの著作権表示。圧縮で消えるので、別のファイルに残す
    license: { fileName: 'third-party-licenses.md' },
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
        preserveModules: false
      }
    }
  }
})

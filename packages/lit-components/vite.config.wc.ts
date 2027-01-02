import { defineConfig } from 'vite'
import dts from 'vite-plugin-dts'
import { readFileSync } from 'fs'
import { resolve } from 'path'

/**
 * Vanilla JS / Web Components向けビルド設定
 * Shadow DOMで動作する標準的なWeb Components
 */
export default defineConfig({
  plugins: [
    {
      name: 'lzt-tokens-css',
      generateBundle() {
        for (const fileName of ['tokens.css', 'tailwind.css']) {
          const source = readFileSync(resolve(__dirname, 'src/styles', fileName), 'utf8')
          this.emitFile({ type: 'asset', fileName, source })
        }
      }
    },
    {
      // 手で書いた型。dts はまとめるときに declare module を落とすので、そのまま写す
      name: 'lzt-solid-types',
      generateBundle() {
        for (const name of ['props.d.ts', 'v1.d.ts', 'v2.d.ts']) {
          const source = readFileSync(resolve(__dirname, 'src/solid', name), 'utf8')
          this.emitFile({ type: 'asset', fileName: `solid/${name}`, source })
        }
      }
    },
    // TypeScript 7 には JavaScript の API が無いので、dts は @typescript/typescript6 を読み込んで型を作る
    dts({
      insertTypesEntry: true,
      rollupTypes: true,
      exclude: ['src/**/*.stories.ts', 'src/**/*.test.ts', 'src/test/**', 'src/patterns/**', 'src/**/for-react.ts']
    })
  ],
  build: {
    // 一緒に入れた Lit などの著作権表示。圧縮で消えるので、別のファイルに残す
    license: { fileName: 'third-party-licenses.md' },
    outDir: 'dist/wc',
    lib: {
      entry: {
        button: resolve(__dirname, 'src/button/button.ts'),
        'text-field': resolve(__dirname, 'src/text-field/text-field.ts'),
        textarea: resolve(__dirname, 'src/textarea/textarea.ts'),
        select: resolve(__dirname, 'src/select/select.ts'),
        combobox: resolve(__dirname, 'src/combobox/combobox.ts'),
        option: resolve(__dirname, 'src/option/option.ts'),
        switch: resolve(__dirname, 'src/switch/switch.ts'),
        checkbox: resolve(__dirname, 'src/checkbox/checkbox.ts'),
        slider: resolve(__dirname, 'src/slider/slider.ts'),
        dialog: resolve(__dirname, 'src/dialog/dialog.ts'),
        table: resolve(__dirname, 'src/table/table.ts'),
        tabs: resolve(__dirname, 'src/tabs/tabs.ts'),
        tree: resolve(__dirname, 'src/tree/tree.ts'),
        split: resolve(__dirname, 'src/split/split.ts'),
        tooltip: resolve(__dirname, 'src/tooltip/tooltip.ts'),
        badge: resolve(__dirname, 'src/badge/badge.ts'),
        card: resolve(__dirname, 'src/card/card.ts'),
        icon: resolve(__dirname, 'src/icon/icon.ts'),
        tokens: resolve(__dirname, 'src/tokens.ts'),
        'panda-preset': resolve(__dirname, 'src/panda-preset.ts')
      },
      formats: ['es']
    },
    rollupOptions: {
      external: ['lit', /^@zag-js\//],
      output: {
        preserveModules: false,
        entryFileNames: '[name].js'
      }
    }
  }
})

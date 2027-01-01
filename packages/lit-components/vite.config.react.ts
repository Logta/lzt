import { defineConfig, type Plugin } from 'vite'
import dts from 'vite-plugin-dts'
import { resolve } from 'path'

const elements = [
  'button',
  'text-field',
  'textarea',
  'select',
  'combobox',
  'option',
  'switch',
  'checkbox',
  'slider',
  'dialog',
  'table',
  'tabs',
  'tree',
  'split',
  'tooltip',
  'badge',
  'card',
  'icon'
]

/**
 * 要素の定義は wc のビルドだけが持つ。ここにも含めると、同じタグ名を2回登録して例外になるので、
 * ラッパーは wc の入口から要素を読み込む。
 */
const useWcElements = (): Plugin => ({
  name: 'lzt-use-wc-elements',
  enforce: 'pre',
  async resolveId(source, importer) {
    const resolved = await this.resolve(source, importer, { skipSelf: true })
    const name = elements.find(element => resolved?.id === resolve(__dirname, `src/${element}/${element}.ts`))
    if (name) return { id: `@logta/lzt/wc/${name}`, external: true }
  }
})

/**
 * React向けビルド設定
 * @lit/reactでラップされたReactコンポーネントとしてエクスポート
 */
export default defineConfig({
  plugins: [
    useWcElements(),
    dts({
      insertTypesEntry: true,
      rollupTypes: true,
      exclude: ['src/**/*.stories.ts', 'src/**/*.test.ts', 'src/test/**', 'src/patterns/**'],
      // 型も wc と同じクラスを指す。別々の宣言があると、両方を読み込む利用側で型が食い違う
      beforeWriteFile(filePath, content) {
        const name = elements.find(element => filePath.endsWith(`/react/${element}/${element}.d.ts`))
        return { filePath, content: name ? `export * from '../../wc/${name}/${name}.js'\n` : content }
      }
    })
  ],
  build: {
    // 一緒に入れた Lit などの著作権表示。圧縮で消えるので、別のファイルに残す
    license: { fileName: 'third-party-licenses.md' },
    outDir: 'dist/react',
    lib: {
      entry: {
        button: resolve(__dirname, 'src/button/for-react.ts'),
        'text-field': resolve(__dirname, 'src/text-field/for-react.ts'),
        textarea: resolve(__dirname, 'src/textarea/for-react.ts'),
        select: resolve(__dirname, 'src/select/for-react.ts'),
        combobox: resolve(__dirname, 'src/combobox/for-react.ts'),
        option: resolve(__dirname, 'src/option/for-react.ts'),
        switch: resolve(__dirname, 'src/switch/for-react.ts'),
        checkbox: resolve(__dirname, 'src/checkbox/for-react.ts'),
        slider: resolve(__dirname, 'src/slider/for-react.ts'),
        dialog: resolve(__dirname, 'src/dialog/for-react.ts'),
        table: resolve(__dirname, 'src/table/for-react.ts'),
        tabs: resolve(__dirname, 'src/tabs/for-react.ts'),
        tree: resolve(__dirname, 'src/tree/for-react.ts'),
        split: resolve(__dirname, 'src/split/for-react.ts'),
        tooltip: resolve(__dirname, 'src/tooltip/for-react.ts'),
        badge: resolve(__dirname, 'src/badge/for-react.ts'),
        card: resolve(__dirname, 'src/card/for-react.ts'),
        icon: resolve(__dirname, 'src/icon/for-react.ts')
      },
      formats: ['es']
    },
    rollupOptions: {
      // @lit/react は一緒に入れる。Node.js では props を渡さない版が選ばれ、jsdom でのアプリのテストで部品が既定値のままになる
      external: ['lit', 'react'],
      output: {
        preserveModules: false,
        entryFileNames: '[name].js'
      }
    }
  }
})

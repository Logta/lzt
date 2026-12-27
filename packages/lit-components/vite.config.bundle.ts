import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import { resolve } from 'path'

/**
 * Golang (SSR)向けバンドルビルド設定
 * 全依存関係を含む単一のバンドルファイルを生成
 * html/templateなどのSSRから利用可能
 */
export default defineConfig({
  plugins: [tailwindcss()],
  build: {
    // light-dark() が変換されると、アプリの color-scheme に従えなくなる
    cssTarget: ['chrome123', 'edge123', 'firefox120', 'safari17.5'],
    outDir: 'dist/bundle',
    lib: {
      entry: resolve(__dirname, 'src/index.ts'),
      name: 'LZTComponents',
      fileName: 'lzt-components',
      formats: ['iife', 'es']
    },
    rollupOptions: {
      output: {
        // IIFEフォーマット用のグローバル変数名
        name: 'LZTComponents',
        // すべての依存関係をバンドル
        inlineDynamicImports: true,
        // 単一ファイルとして出力
        manualChunks: undefined
      }
    },
    // SSR環境で使用するため、minifyは有効化
    minify: 'esbuild'
  }
})

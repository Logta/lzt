import solid from 'vite-plugin-solid'
import { defineConfig } from 'vitest/config'

// ビルドした部品を、Solid 1.9 のアプリと同じように使う。
// 見るのは、値が属性とプロパティのどちらで届くかとイベントだけなので、ブラウザは使わない
export default defineConfig({
  plugins: [solid()],
  test: {
    environment: 'happy-dom',
    server: { deps: { external: [/lit-components\/dist/] } }
  }
})

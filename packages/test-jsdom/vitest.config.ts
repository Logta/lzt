import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// ビルドした部品を、jsdom でテストするアプリと同じように使う。
// アプリでは node_modules にあるので Node.js がそのまま読み込む。ここでもそうする
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    server: { deps: { external: [/lit-components\/dist/] } }
  }
})

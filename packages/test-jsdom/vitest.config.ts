import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// ビルドした部品を、jsdom や happy-dom でテストするアプリと同じように使う。
// アプリでは node_modules にあるので Node.js がそのまま読み込む。ここでもそうする
export default defineConfig({
  plugins: [react()],
  test: {
    server: { deps: { external: [/lit-components\/dist/] } },
    projects: ['jsdom', 'happy-dom'].map(environment => ({ extends: true, test: { name: environment, environment } }))
  }
})

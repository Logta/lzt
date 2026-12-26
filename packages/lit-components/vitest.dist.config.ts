import { playwright } from '@vitest/browser-playwright'
import { defineConfig } from 'vitest/config'

// Tests of the built package in dist/, so they run after `pnpm build`.
export default defineConfig({
  // pnpm test と同時に実行しても、依存の事前バンドルを上書きし合わないように分ける
  cacheDir: 'node_modules/.vite-dist',
  optimizeDeps: { include: ['react', 'react-dom', 'react-dom/client', '@lit/react', 'lit', 'lit/decorators.js'] },
  test: {
    include: ['dist-test/**/*.test.ts'],
    browser: {
      enabled: true,
      provider: playwright(),
      headless: true,
      screenshotFailures: false,
      instances: [{ browser: 'chromium' }]
    }
  }
})

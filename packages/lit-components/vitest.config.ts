import { playwright } from '@vitest/browser-playwright'
import { defineConfig } from 'vitest/config'

// Shadow DOM, focus and form association need a real browser, so tests do not run in jsdom.
export default defineConfig({
  // Found during the run, they would reload the page in the middle of the tests
  optimizeDeps: { include: ['@zag-js/combobox', '@zag-js/vanilla', 'lucide'] },
  test: {
    include: ['src/**/*.test.ts'],
    browser: {
      enabled: true,
      provider: playwright(),
      headless: true,
      screenshotFailures: false,
      instances: [{ browser: 'chromium' }]
    }
  }
})

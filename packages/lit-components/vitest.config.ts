import { playwright } from '@vitest/browser-playwright'
import { defineConfig } from 'vitest/config'

// Shadow DOM, focus and form association need a real browser, so tests do not run in jsdom.
export default defineConfig({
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

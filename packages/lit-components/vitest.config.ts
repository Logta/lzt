import { playwright } from '@vitest/browser-playwright'
import { defineConfig } from 'vitest/config'
import type { BrowserCommand } from 'vitest/node'

type Media = Partial<Record<'forcedColors' | 'reducedMotion' | 'colorScheme', string>>

/** The display settings of the system. Those that are left out go back to the ones of the browser. */
const emulateMedia: BrowserCommand<[Media]> = ({ page }, media) =>
  page.emulateMedia({ forcedColors: null, reducedMotion: null, colorScheme: null, ...media } as Parameters<typeof page.emulateMedia>[0])

// CI runs the tests of each browser in a job of its own
const browser = (process.env.TEST_BROWSER || 'chromium') as 'chromium' | 'firefox' | 'webkit'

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
      commands: { emulateMedia },
      instances: [{ browser }]
    }
  }
})

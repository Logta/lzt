import { playwright } from '@vitest/browser-playwright'
import type { CDPSession } from 'playwright'
import { defineConfig } from 'vitest/config'
import type { BrowserCommand, BrowserCommandContext } from 'vitest/node'

type Media = Partial<Record<'forcedColors' | 'reducedMotion' | 'colorScheme', string>>

/** The display settings of the system. Those that are left out go back to the ones of the browser. */
const emulateMedia: BrowserCommand<[Media]> = ({ page }, media) =>
  page.emulateMedia({ forcedColors: null, reducedMotion: null, colorScheme: null, ...media } as Parameters<
    typeof page.emulateMedia
  >[0])

/** From the frame of the tests, which can be scaled, to the page around it. */
async function pagePoint({ iframe }: BrowserCommandContext, x: number, y: number) {
  const body = iframe.locator('body')
  const width = await body.evaluate(() => innerWidth)
  const box = (await body.evaluateHandle(() => frameElement).then(frame => frame.asElement()!.boundingBox()))!
  const scale = box.width / width
  return { x: box.x + x * scale, y: box.y + y * scale }
}

/** One step of the mouse, for what happens between pressing and releasing it. */
const mouse: BrowserCommand<['move' | 'down' | 'up', number?, number?]> = async (context, step, x = 0, y = 0) => {
  if (step !== 'move') return context.page.mouse[step]()
  const point = await pagePoint(context, x, y)
  await context.page.mouse.move(point.x, point.y)
}

// One for all steps, because the browser keeps the fingers for each
let touchClient: CDPSession | undefined

/** One step of a finger. Only Chromium has a way to do it. */
const touch: BrowserCommand<['touchStart' | 'touchMove' | 'touchEnd', number?, number?]> = async (
  context,
  type,
  x = 0,
  y = 0
) => {
  touchClient ??= await context.page.context().newCDPSession(context.page)
  await touchClient.send('Input.dispatchTouchEvent', {
    type,
    touchPoints: type === 'touchEnd' ? [] : [await pagePoint(context, x, y)]
  })
}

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
      commands: { emulateMedia, mouse, touch },
      instances: [{ browser }]
    }
  }
})

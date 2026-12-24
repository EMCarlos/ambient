import { expect, test } from './fixtures'
import { ReceiverPage } from './pages/receiver.page'

/** Some projectors ship an Android WebView that only gives WebGL 1. */
async function withoutWebGL2(page: import('@playwright/test').Page) {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext as (...args: unknown[]) => RenderingContext | null
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...args: unknown[]) {
      return args[0] === 'webgl2' ? null : original.apply(this, args)
    } as HTMLCanvasElement['getContext']
  })
}

// With automatic quality a slow machine keeps changing the resolution, so no two pictures match.
test.use({ skipTutorial: false })
test.beforeEach(({ app }) => app.seedPrefs({ onboardingDone: true, lowPower: true, quality: 'low' }))

test('sin WebGL 2 el proyector dibuja y anima igual', async ({ app }) => {
  await withoutWebGL2(app.page)
  await app.open('#/receiver')
  const receiver = new ReceiverPage(app.page)
  await expect(receiver.graphics).toContainText('WebGL 1')
  await receiver.hideCode()
  await receiver.expectMoving()
  expect(Math.max(...await receiver.averageColor())).toBeGreaterThan(20)
})

test('sin WebGL 2 la rejilla de calibración sustituye al visual', async ({ app, projection }) => {
  await withoutWebGL2(app.page)
  await app.open('#/projection')
  const visual = await projection.root.screenshot()
  await expect.poll(async () => visual.equals(await projection.root.screenshot())).toBe(false)
  await projection.revealControls()
  await projection.pattern.click()
  // The visual moves and the grid does not, so two equal pictures mean the grid is on.
  await expect(async () => {
    const first = await projection.root.screenshot()
    await app.page.waitForTimeout(400)
    expect(first.equals(await projection.root.screenshot())).toBe(true)
  }).toPass({ timeout: 15_000 })
})

test.describe('compilación de los visuales', () => {
  // Shaders do not depend on the device, so one project with a small picture is enough.
  test.use({ viewport: { width: 400, height: 500 }, deviceScaleFactor: 1 })
  test.skip(({ isMobile }) => isMobile, 'Los shaders no cambian con el dispositivo')

  for (const version of [1, 2]) {
    test(`todos los visuales compilan con WebGL ${version}`, async ({ app, home }) => {
      test.setTimeout(120_000)
      if (version === 1) await withoutWebGL2(app.page)
      await app.open()
      const failures = await app.recordToasts(/no pudo compilar/)
      const visuals = await home.visuals()
      expect(visuals.length).toBeGreaterThan(20)
      for (const { id, name } of visuals) {
        await home.pickVisual(id, name)
        await home.expectDrawn(id)
      }
      expect(await failures()).toEqual([])
    })
  }
})

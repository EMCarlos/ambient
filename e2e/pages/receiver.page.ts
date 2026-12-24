import { expect, type Locator, type Page } from '@playwright/test'

export class ReceiverPage {
  readonly root: Locator
  readonly code: Locator
  readonly status: Locator
  readonly qr: Locator
  readonly graphics: Locator
  readonly drawnKitchen: Locator

  constructor(readonly page: Page) {
    this.root = page.getByTestId('receiver-root')
    this.code = page.getByTestId('receiver-code')
    this.status = page.getByTestId('receiver-status')
    this.graphics = page.getByTestId('graphics')
    this.drawnKitchen = page.getByTestId('backdrop')
    this.qr = page.getByRole('img', { name: 'Código QR de emparejamiento' })
  }

  async readyCode() {
    await expect(this.code).toHaveText(/^[A-Z0-9]{6}$/)
    await expect(this.root).toHaveAttribute('data-status', 'disconnected', { timeout: 30_000 })
    return (await this.code.textContent()) ?? ''
  }

  async expectConnected() {
    await expect(this.root).toHaveAttribute('data-status', 'connected', { timeout: 45_000 })
  }

  /** The projector noticed that its iPhone left (heartbeat timeout). */
  async expectAlone() {
    await expect(this.root).toHaveAttribute('data-status', 'disconnected', { timeout: 30_000 })
  }

  async expectVisual(id: string, timeout = 15_000) {
    await expect(this.root).toHaveAttribute('data-visual', id, { timeout })
  }

  visual() {
    return this.root.getAttribute('data-visual')
  }

  /** Asks for the code with the remote's OK key. The first press may only enter full screen. */
  async revealCode() {
    await expect(async () => {
      await this.page.keyboard.press('Enter')
      await expect(this.code).toBeVisible({ timeout: 1000 })
    }).toPass()
    return this.code.textContent()
  }

  async hideCode() {
    await expect(async () => {
      await this.page.keyboard.press('Enter')
      await expect(this.code).toBeHidden({ timeout: 1000 })
    }).toPass()
  }

  async expectMoving() {
    const first = await this.root.screenshot()
    await expect.poll(async () => first.equals(await this.root.screenshot())).toBe(false)
  }

  /** Average colour of what is projected, as [r, g, b]. */
  async averageColor() {
    const png = (await this.root.screenshot()).toString('base64')
    return this.page.evaluate(async (data) => {
      const img = new Image()
      img.src = `data:image/png;base64,${data}`
      await img.decode()
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 64
      const ctx = canvas.getContext('2d')!
      ctx.drawImage(img, 0, 0, 64, 64)
      const { data: px } = ctx.getImageData(0, 0, 64, 64)
      return [0, 1, 2].map((c) => px.reduce((sum, v, i) => (i % 4 === c ? sum + v : sum), 0) / 4096)
    }, png)
  }

  /** Records every visual the projector shows from now on. Returns a reader for the list. */
  async recordVisuals() {
    await this.root.evaluate((el) => {
      const seen = [el.getAttribute('data-visual')!]
      el.setAttribute('data-e2e-seen', seen.join())
      new MutationObserver(() => { seen.push(el.getAttribute('data-visual')!); el.setAttribute('data-e2e-seen', seen.join()) }).observe(el, { attributeFilter: ['data-visual'] })
    })
    return async () => (await this.root.getAttribute('data-e2e-seen'))!.split(',')
  }
}

import { expect, type Locator, type Page } from '@playwright/test'

export class PhotoSetupPage {
  readonly root: Locator
  readonly library: Locator
  readonly offline: Locator
  readonly use: Locator
  readonly loupe: Locator

  constructor(readonly page: Page) {
    this.root = page.getByTestId('photo-setup')
    this.library = page.getByTestId('photo-library')
    this.offline = this.root.getByText('El proyector no está conectado')
    this.loupe = page.getByTestId('loupe')
    this.use = page.getByRole('button', { name: 'Usar esta foto' })
  }

  /** Drags the four pins to these points of the photo. */
  async placePins(points: readonly { x: number; y: number }[]) {
    const photo = this.root.getByTestId('photo-taken')
    await expect(photo).toBeVisible()
    for (const [i, to] of points.entries()) {
      const box = (await photo.boundingBox())!, pin = (await this.root.getByTestId(`pin-${i + 1}`).boundingBox())!
      await this.page.mouse.move(pin.x + pin.width / 2, pin.y + pin.height / 2)
      await this.page.mouse.down()
      await expect(this.loupe).toBeInViewport({ ratio: 1 })
      await this.page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 3 })
      await this.page.mouse.move(box.x + to.x * box.width, box.y + to.y * box.height, { steps: 3 })
      await this.page.mouse.up()
    }
  }
}

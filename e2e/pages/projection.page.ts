import type { Locator, Page } from '@playwright/test'

export class ProjectionPage {
  readonly root: Locator
  readonly controls: Locator
  readonly exit: Locator
  readonly drawnKitchen: Locator
  readonly pattern: Locator

  constructor(readonly page: Page) {
    this.root = page.getByTestId('projection-root')
    this.controls = page.getByRole('button', { name: 'Salir de proyección' })
    this.exit = this.controls
    this.pattern = page.getByRole('button', { name: 'Patrón de calibración' })
    this.drawnKitchen = page.getByTestId('backdrop')
  }

  async revealControls() {
    const box = await this.root.boundingBox()
    if (!box) throw new Error('Proyección sin caja de layout')
    await this.page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await this.page.mouse.down()
    await this.controls.waitFor({ state: 'visible' })
    await this.page.mouse.up()
  }
}

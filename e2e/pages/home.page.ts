import { expect, type Locator, type Page } from '@playwright/test'

export class HomePage {
  readonly engine: Locator
  readonly activeVisual: Locator
  readonly profileSummary: Locator
  readonly blackout: Locator
  readonly scene: Locator
  readonly connectOpen: Locator
  readonly connectDialog: Locator
  readonly connStatus: Locator

  constructor(readonly page: Page) {
    this.engine = page.getByTestId('engine-view')
    this.activeVisual = page.getByTestId('active-visual')
    this.profileSummary = page.getByRole('button', { name: /^Perfil:/ })
    this.blackout = page.getByTestId('blackout')
    this.scene = page.getByTestId('home-scene')
    this.connectOpen = page.getByTestId('connect-open')
    this.connectDialog = page.getByRole('dialog', { name: 'Conectar proyector' })
    this.connStatus = this.connectDialog.getByTestId('conn-status')
  }

  visualCard(id: string) {
    return this.page.getByTestId(`visual-${id}`).first()
  }

  /** Every card in the fan, in order. */
  visuals() {
    return this.page.locator('[data-testid^="visual-"]').evaluateAll((cards) => {
      const all = cards.map((c) => ({ id: c.getAttribute('data-testid')!.slice(7), name: c.querySelector('[aria-label^="Usar "]')?.getAttribute('aria-label')?.slice(5) ?? '' }))
      return all.filter((v, i) => v.name && all.findIndex((o) => o.id === v.id) === i)
    })
  }

  /** Waits until a frame of the picked visual was drawn, so its shader has been compiled. */
  async expectDrawn(id: string) {
    await expect(this.engine.locator('canvas')).toHaveAttribute('data-visual', id, { timeout: 15_000 })
  }

  async pickVisual(id: string, name: string) {
    await this.visualCard(id).getByRole('button', { name: `Usar ${name}` }).click()
    await expect(this.activeVisual).toHaveText(name)
  }

  async openConnect() {
    await this.connectOpen.click()
    await expect(this.connectDialog).toBeVisible()
  }

  async pairWith(code: string) {
    await this.openConnect()
    await this.connectDialog.getByTestId('pair-code').fill(code)
    await this.connectDialog.getByRole('button', { name: 'Conectar', exact: true }).click()
    await expect(this.connStatus).toContainText('Conectado', { timeout: 45_000 })
    await this.connectDialog.getByRole('button', { name: 'Cerrar' }).click()
  }

  async expectPairedInDialog() {
    await expect(this.connStatus).toContainText('Conectado', { timeout: 45_000 })
  }

  /** Inicio says so only after the projector confirmed what it shows. */
  async expectConnected() {
    await expect(this.connectOpen).toContainText('Ya puedes bloquear el iPhone', { timeout: 45_000 })
  }

  /** Mirroring and HDMI: the wall copies this screen. */
  async projectFromHere() {
    await this.openConnect()
    await this.connectDialog.getByText('Otras formas').click()
    await this.connectDialog.getByTestId('start-projection').click()
  }

  /** Swipes the scene by a share of its width. Negative goes left, to the next visual. */
  async swipeScene(share: number) {
    const box = (await this.scene.boundingBox())!
    const y = box.y + box.height * 0.6, from = box.x + box.width / 2
    await this.page.mouse.move(from, y)
    await this.page.mouse.down()
    await this.page.mouse.move(from + box.width * share, y, { steps: 12 })
    await this.page.mouse.up()
  }
}

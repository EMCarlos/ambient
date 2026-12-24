import { expect, type Locator, type Page } from '@playwright/test'

export class HomePage {
  readonly engine: Locator
  readonly activeVisual: Locator
  readonly profileSummary: Locator
  readonly blackout: Locator
  readonly startProjection: Locator
  readonly connectOpen: Locator
  readonly connectDialog: Locator
  readonly connStatus: Locator

  constructor(readonly page: Page) {
    this.engine = page.getByTestId('engine-view')
    this.activeVisual = page.getByTestId('active-visual')
    this.profileSummary = page.getByRole('button', { name: /^Perfil:/ })
    this.blackout = page.getByTestId('blackout')
    this.startProjection = page.getByTestId('start-projection')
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

  /** Waits until the picked visual has loaded and a few frames of it were drawn. */
  async expectDrawn() {
    await this.page.waitForLoadState('networkidle')
    await this.page.evaluate(async () => { for (let i = 0; i < 12; i++) await new Promise(requestAnimationFrame) })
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
    await this.connectDialog.getByRole('radio', { name: 'Receptor' }).click()
    await this.connectDialog.getByTestId('pair-code').fill(code)
    await this.connectDialog.getByRole('button', { name: 'Conectar', exact: true }).click()
    await expect(this.connStatus).toContainText('Conectado', { timeout: 45_000 })
    await this.connectDialog.getByRole('button', { name: 'Cerrar' }).click()
  }

  async expectPairedInDialog() {
    await expect(this.connStatus).toContainText('Conectado', { timeout: 45_000 })
  }

  /** The button reports the live connection without opening the dialog. */
  async expectConnected() {
    await expect(this.connectOpen).toContainText('Conectado', { timeout: 45_000 })
  }
}

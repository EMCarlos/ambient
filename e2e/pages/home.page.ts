import { expect, type Locator, type Page } from '@playwright/test'

export class HomePage {
  readonly engine: Locator
  readonly activeVisual: Locator
  readonly profileSummary: Locator
  readonly blackout: Locator
  readonly startProjection: Locator
  readonly connectOpen: Locator
  readonly connectDialog: Locator

  constructor(readonly page: Page) {
    this.engine = page.getByTestId('engine-view')
    this.activeVisual = page.getByTestId('active-visual')
    this.profileSummary = page.getByRole('button', { name: /^Perfil:/ })
    this.blackout = page.getByTestId('blackout')
    this.startProjection = page.getByTestId('start-projection')
    this.connectOpen = page.getByTestId('connect-open')
    this.connectDialog = page.getByRole('dialog', { name: 'Conectar proyector' })
  }

  visualCard(id: string) {
    return this.page.getByTestId(`visual-${id}`).first()
  }

  async pickVisual(id: string, name: string) {
    await this.visualCard(id).getByRole('button', { name: `Usar ${name}` }).click()
    await expect(this.activeVisual).toHaveText(name)
  }

  async openConnect() {
    await this.connectOpen.click()
    await expect(this.connectDialog).toBeVisible()
  }
}

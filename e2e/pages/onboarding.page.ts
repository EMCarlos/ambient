import { expect, type Locator, type Page } from '@playwright/test'

export class OnboardingPage {
  readonly root: Locator
  readonly next: Locator
  readonly skipProjector: Locator
  readonly skip: Locator
  readonly pairCode: Locator
  readonly scan: Locator
  readonly toFurniture: Locator
  readonly finish: Locator

  constructor(readonly page: Page) {
    this.root = page.getByTestId('onboarding')
    this.next = page.getByRole('button', { name: 'Siguiente' })
    this.skipProjector = page.getByRole('button', { name: 'Seguir sin proyector' })
    this.skip = page.getByRole('button', { name: 'Saltar tutorial' })
    this.pairCode = this.root.getByTestId('pair-code')
    this.scan = this.root.getByRole('button', { name: 'Escanear el QR' })
    this.toFurniture = page.getByTestId('onboarding-furniture')
    this.finish = page.getByTestId('onboarding-finish')
  }

  choice(name: string | RegExp) {
    return this.root.getByRole('radio', { name })
  }

  async expectStep(n: number) {
    await expect(this.root.getByText(`Paso ${n} de 4`)).toBeVisible()
  }
}

import { expect, type Locator, type Page } from '@playwright/test'

export class OnboardingPage {
  readonly root: Locator
  readonly next: Locator
  readonly back: Locator
  readonly skip: Locator
  readonly progress: Locator
  readonly create: Locator
  readonly addSurface: Locator
  readonly save: Locator
  readonly start: Locator

  constructor(readonly page: Page) {
    this.root = page.getByTestId('onboarding')
    this.next = page.getByRole('button', { name: 'Siguiente' })
    this.back = page.getByRole('button', { name: 'Atrás' })
    this.skip = page.getByRole('button', { name: 'Saltar tutorial' })
    this.progress = page.getByRole('progressbar')
    this.create = page.getByTestId('onboarding-create')
    this.addSurface = page.getByTestId('onboarding-add-surface')
    this.save = page.getByTestId('onboarding-save')
    this.start = page.getByTestId('onboarding-start')
  }

  async expectStep(n: number) {
    await expect(this.root.getByText(`Paso ${n} de 9`)).toBeVisible()
  }
}

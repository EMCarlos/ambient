import type { Locator, Page } from '@playwright/test'

export class LibraryPage {
  readonly cards: Locator
  readonly heading: Locator

  constructor(readonly page: Page) {
    this.cards = page.getByTestId(/^visual-/)
    this.heading = page.getByRole('heading', { name: 'Visuales' })
  }

  card(id: string) {
    return this.page.getByTestId(`visual-${id}`)
  }
}

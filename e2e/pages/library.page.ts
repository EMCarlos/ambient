import type { Locator, Page } from '@playwright/test'

export class LibraryPage {
  readonly cards: Locator
  readonly heading: Locator
  readonly upload: Locator

  constructor(readonly page: Page) {
    this.cards = page.getByTestId(/^visual-/)
    this.heading = page.getByRole('heading', { name: 'Visuales' })
    this.upload = page.getByTestId('media-input')
  }

  card(id: string) {
    return this.page.getByTestId(`visual-${id}`)
  }

  /** Category filter chip in the library, e.g. `Ambiente` or `Favoritos`. */
  filter(label: string) {
    return this.page.getByRole('radiogroup', { name: 'Categoría' }).getByRole('radio', { name: label, exact: true })
  }
}

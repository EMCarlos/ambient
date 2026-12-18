import type { Locator, Page } from '@playwright/test'

export class ReceiverPage {
  readonly root: Locator
  readonly code: Locator
  readonly status: Locator
  readonly qr: Locator

  constructor(readonly page: Page) {
    this.root = page.getByTestId('receiver-root')
    this.code = page.getByTestId('receiver-code')
    this.status = page.getByTestId('receiver-status')
    this.qr = page.getByRole('img', { name: 'Código QR de emparejamiento' })
  }
}

import type { Locator, Page } from '@playwright/test'

export class TvPage {
  readonly download: Locator
  readonly useHere: Locator

  constructor(readonly page: Page) {
    this.download = page.getByRole('link', { name: 'Descargar la app' })
    this.useHere = page.getByRole('link', { name: 'Usar sin instalar' })
  }

  async goto() { await this.page.goto('/tv/') }

  /** Loads the app and waits until its service worker answers for the whole site. */
  async visitAppFirst() {
    await this.page.goto('/')
    await this.page.evaluate(async () => {
      await navigator.serviceWorker.ready
      if (!navigator.serviceWorker.controller) await new Promise((r) => navigator.serviceWorker.addEventListener('controllerchange', r, { once: true }))
    })
  }
}

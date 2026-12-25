import { expect, type Locator, type Page } from '@playwright/test'

const PREFS_KEY = 'ambient:prefs:v1'

/** Shared shell: bottom tab navigation and boot helpers. */
export class AppPage {
  readonly tabs: Locator
  readonly toast: Locator

  constructor(readonly page: Page) {
    this.tabs = page.getByRole('navigation', { name: 'Principal' })
    this.toast = page.getByRole('status')
  }

  /** Seeds preferences before any script runs so each test starts isolated and past the tutorial. */
  async seedPrefs(prefs: Record<string, unknown> = { onboardingDone: true }) {
    await this.page.addInitScript(
      ([key, value]) => {
        if (!sessionStorage.getItem('seeded')) {
          localStorage.setItem(key as string, JSON.stringify(value))
          sessionStorage.setItem('seeded', '1')
        }
      },
      [PREFS_KEY, prefs] as const,
    )
  }

  async open(hash = '#/home') {
    await this.page.goto(`/${hash}`)
    await expect(this.page.getByTestId('app-root')).toBeVisible()
  }

  /** Keeps every toast that matches from now on, even if it is gone later. Returns a reader. */
  async recordToasts(match: RegExp) {
    const seen = await this.page.evaluateHandle((source) => {
      const list: string[] = []
      new MutationObserver(() => {
        const text = document.body.innerText.split('\n').find((l) => new RegExp(source).test(l))
        if (text && !list.includes(text)) list.push(text)
      }).observe(document.body, { subtree: true, childList: true, characterData: true })
      return list
    }, match.source)
    return () => seen.jsonValue()
  }

  async goTo(label: 'Inicio' | 'Visuales' | 'Mapping' | 'Ajustes') {
    await this.tabs.getByRole('button', { name: label }).click()
  }

  /** Resolves once a profile with the given surface count has been written to IndexedDB. */
  async waitForPersistedSurfaces(count: number) {
    await expect.poll(async () => (await this.persistedProfiles()).map((p) => p.surfaces.length)).toContain(count)
  }

  async waitForPersistedVisual(id: string) {
    await expect.poll(async () => (await this.persistedProfiles()).map((p) => p.visualId)).toContain(id)
  }

  /** The last surface of the saved profile that has this many. */
  async persistedSurface(count: number) {
    await this.waitForPersistedSurfaces(count)
    return (await this.persistedProfiles()).find((p) => p.surfaces.length === count)!.surfaces.at(-1)!
  }

  private persistedProfiles() {
    return this.page.evaluate(
      () =>
        new Promise<{ surfaces: { vertices: { x: number; y: number }[] }[]; visualId: string }[]>((resolve) => {
          const req = indexedDB.open('ambient-profiles')
          req.onerror = () => resolve([])
          req.onsuccess = () => {
            const db = req.result
            if (!db.objectStoreNames.contains('profiles')) return resolve([])
            const all = db.transaction('profiles').objectStore('profiles').getAll()
            all.onsuccess = () => resolve(all.result)
            all.onerror = () => resolve([])
          }
        }),
    )
  }
}

import { test as base } from '@playwright/test'
import { AppPage } from './pages/app.page'
import { HomePage } from './pages/home.page'
import { LibraryPage } from './pages/library.page'
import { OnboardingPage } from './pages/onboarding.page'
import { PhotoSetupPage } from './pages/photo.page'
import { ProjectionPage } from './pages/projection.page'
import { SettingsPage } from './pages/settings.page'
import { StudioPage } from './pages/studio.page'

interface Fixtures {
  skipTutorial: boolean
  app: AppPage
  home: HomePage
  library: LibraryPage
  studio: StudioPage
  photoSetup: PhotoSetupPage
  projection: ProjectionPage
  settings: SettingsPage
  onboarding: OnboardingPage
}

export const test = base.extend<Fixtures>({
  skipTutorial: [true, { option: true }],
  app: async ({ page, skipTutorial }, use) => {
    const app = new AppPage(page)
    if (skipTutorial) await app.seedPrefs()
    await use(app)
  },
  home: async ({ page }, use) => use(new HomePage(page)),
  library: async ({ page }, use) => use(new LibraryPage(page)),
  studio: async ({ page }, use) => use(new StudioPage(page)),
  photoSetup: async ({ page }, use) => use(new PhotoSetupPage(page)),
  projection: async ({ page }, use) => use(new ProjectionPage(page)),
  settings: async ({ page }, use) => use(new SettingsPage(page)),
  onboarding: async ({ page }, use) => use(new OnboardingPage(page)),
})

export { expect } from '@playwright/test'

import type { Locator, Page } from '@playwright/test'

export class SettingsPage {
  readonly exportButton: Locator
  readonly importInput: Locator
  readonly restartOnboarding: Locator
  readonly profileNameInput: Locator
  readonly createProfile: Locator
  readonly lumenNote: Locator
  readonly darkWood: Locator
  readonly proCredits: Locator

  constructor(readonly page: Page) {
    this.exportButton = page.getByRole('button', { name: 'Exportar' })
    this.importInput = page.getByTestId('import-input')
    this.restartOnboarding = page.getByTestId('restart-onboarding')
    this.profileNameInput = page.getByRole('textbox', { name: 'Nombre del nuevo perfil' })
    this.createProfile = page.getByRole('button', { name: 'Crear', exact: true })
    this.lumenNote = page.getByText('no aumentan los lúmenes físicos')
    this.darkWood = page.getByRole('radio', { name: 'Dark Wood' })
    this.proCredits = page.getByTestId('pro-credits').getByRole('listitem')
  }
}

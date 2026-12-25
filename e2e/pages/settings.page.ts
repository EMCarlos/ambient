import type { Locator, Page } from '@playwright/test'

export class SettingsPage {
  readonly exportButton: Locator
  readonly importInput: Locator
  readonly restartOnboarding: Locator
  readonly profileNameInput: Locator
  readonly createProfile: Locator
  readonly lumenNote: Locator
  readonly darkWood: Locator
  readonly credits: Locator
  readonly autoplay: Locator
  readonly interval: Locator

  constructor(readonly page: Page) {
    this.exportButton = page.getByRole('button', { name: 'Exportar' })
    this.importInput = page.getByTestId('import-input')
    this.restartOnboarding = page.getByTestId('restart-onboarding')
    this.profileNameInput = page.getByRole('textbox', { name: 'Nombre del nuevo perfil' })
    this.createProfile = page.getByRole('button', { name: 'Crear', exact: true })
    this.lumenNote = page.getByText('no aumentan los lúmenes físicos')
    this.darkWood = page.getByRole('radio', { name: 'Dark Wood' })
    this.credits = page.getByTestId('credits').getByRole('listitem')
    this.autoplay = page.getByRole('switch', { name: 'Reproducción automática' })
    this.interval = page.getByRole('slider', { name: 'Cambiar cada' })
  }

  async newProfile(name: string) {
    await this.profileNameInput.fill(name)
    await this.createProfile.click()
  }

  sleepIn(label: string) {
    return this.page.getByRole('radiogroup', { name: 'Temporizador de apagado' }).getByRole('radio', { name: label, exact: true }).click()
  }

  /** Rotates through the named visuals, in that order. */
  async rotate(names: string[], everySec: number) {
    await this.autoplay.click()
    await this.interval.fill(String(everySec))
    for (const name of names) await this.page.getByRole('button', { name, exact: true }).click()
  }
}

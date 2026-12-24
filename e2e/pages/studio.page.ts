import { expect, type Locator, type Page } from '@playwright/test'

export class StudioPage {
  readonly root: Locator
  readonly back: Locator
  readonly stage: Locator
  readonly subtitle: Locator
  readonly undo: Locator
  readonly redo: Locator
  readonly addQuad: Locator
  readonly addRect: Locator
  readonly addPoly: Locator
  readonly nudgeRight: Locator
  readonly nudgeDown: Locator
  readonly stepCoarse: Locator
  readonly previewMode: Locator
  readonly editMode: Locator
  readonly surfacesButton: Locator
  readonly calibrationButton: Locator
  readonly surfacesSheet: Locator
  readonly calibrationSheet: Locator
  readonly duplicate: Locator
  readonly remove: Locator
  readonly loupe: Locator

  constructor(readonly page: Page) {
    this.root = page.getByTestId('studio')
    this.back = page.getByRole('button', { name: 'Volver al inicio' })
    this.stage = page.getByTestId('stage-overlay')
    this.subtitle = this.root.getByText(/superficies$/).first()
    this.undo = page.getByRole('button', { name: 'Deshacer' })
    this.redo = page.getByRole('button', { name: 'Rehacer' })
    this.addRect = page.getByRole('button', { name: 'Agregar Rectángulo' })
    this.addQuad = page.getByRole('button', { name: 'Agregar Cuadrilátero' })
    this.addPoly = page.getByRole('button', { name: 'Agregar Polígono' })
    this.nudgeRight = page.getByRole('button', { name: 'Derecha' })
    this.nudgeDown = page.getByRole('button', { name: 'Abajo' })
    this.stepCoarse = page.getByRole('radio', { name: '1 %', exact: true })
    this.previewMode = page.getByRole('radio', { name: 'Vista previa' })
    this.editMode = page.getByRole('radio', { name: 'Editar' })
    this.surfacesButton = page.getByRole('button', { name: 'Superficies', exact: true })
    this.calibrationButton = page.getByRole('button', { name: 'Calibración', exact: true })
    this.surfacesSheet = page.getByRole('dialog', { name: 'Superficies' })
    this.calibrationSheet = page.getByRole('dialog', { name: 'Calibración' })
    this.duplicate = page.getByRole('button', { name: 'Duplicar superficie' })
    this.remove = page.getByRole('button', { name: 'Eliminar superficie' })
    this.loupe = page.getByTestId('loupe')
  }

  handle(index: number) {
    return this.page.getByTestId(`handle-${index}`)
  }

  async expectSurfaceCount(n: number) {
    await expect(this.root.getByText(`, ${n} superficies`)).toBeVisible()
  }

  async center(locator: Locator) {
    const box = await locator.boundingBox()
    if (!box) throw new Error('Elemento sin caja de layout')
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
  }

  async dragHandle(index: number, dx: number, dy: number) {
    const from = await this.center(this.handle(index))
    await this.page.mouse.move(from.x, from.y)
    await this.page.mouse.down()
    await this.page.mouse.move(from.x + dx / 2, from.y + dy / 2, { steps: 4 })
    await this.page.mouse.move(from.x + dx, from.y + dy, { steps: 4 })
    await expect(this.loupe).toBeVisible()
    await this.page.mouse.up()
  }

  async tapStage(xRatio: number, yRatio: number) {
    const box = await this.stage.boundingBox()
    if (!box) throw new Error('Escenario sin caja de layout')
    await this.page.mouse.click(box.x + box.width * xRatio, box.y + box.height * yRatio)
  }

  async openSurfaces() {
    await this.surfacesButton.click()
    await expect(this.surfacesSheet).toBeVisible()
  }

  async openCalibration() {
    await this.calibrationButton.click()
    await expect(this.calibrationSheet).toBeVisible()
  }
}

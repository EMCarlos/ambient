import { expect, type Locator, type Page } from '@playwright/test'
import { colorAround } from './pixels'

interface Point { x: number; y: number }

const FREE_SPOT: readonly Point[] = [{ x: 0.86, y: 0.55 }, { x: 0.97, y: 0.88 }, { x: 0.97, y: 0.55 }, { x: 0.86, y: 0.88 }]

export class StudioPage {
  readonly root: Locator
  readonly back: Locator
  readonly stage: Locator
  readonly subtitle: Locator
  readonly undo: Locator
  readonly redo: Locator
  readonly add: Locator
  readonly photo: Locator
  readonly more: Locator
  readonly draft: Locator
  readonly visualButton: Locator
  readonly fitView: Locator
  readonly nudgeRight: Locator
  readonly nudgeDown: Locator
  readonly stepCoarse: Locator
  readonly previewMode: Locator
  readonly editMode: Locator
  readonly moreSheet: Locator
  readonly visualSheet: Locator
  readonly duplicate: Locator
  readonly remove: Locator
  readonly loupe: Locator
  readonly wallPhoto: Locator
  readonly backdrop: Locator

  constructor(readonly page: Page) {
    this.root = page.getByTestId('studio')
    this.back = page.getByRole('button', { name: 'Volver al inicio' })
    this.stage = page.getByTestId('stage-overlay')
    this.subtitle = this.root.getByText(/superficies?$/).first()
    this.undo = page.getByRole('button', { name: 'Deshacer' })
    this.redo = page.getByRole('button', { name: 'Rehacer' })
    this.add = page.getByRole('button', { name: 'Agregar', exact: true })
    this.photo = page.getByRole('button', { name: 'Foto', exact: true })
    this.more = page.getByRole('button', { name: 'Más', exact: true })
    this.draft = page.getByRole('region', { name: 'Superficie nueva' })
    this.visualButton = page.getByRole('button', { name: /^Elegir visual/ })
    this.fitView = page.getByRole('button', { name: 'Ver todo' })
    this.nudgeRight = page.getByRole('button', { name: 'Derecha' })
    this.nudgeDown = page.getByRole('button', { name: 'Abajo' })
    this.stepCoarse = page.getByRole('radio', { name: '1 %', exact: true })
    this.previewMode = page.getByRole('radio', { name: 'Vista previa' })
    this.editMode = page.getByRole('radio', { name: 'Editar' })
    this.moreSheet = page.getByRole('dialog', { name: 'Más' })
    this.visualSheet = page.getByRole('dialog', { name: /^Visual de / })
    this.duplicate = page.getByRole('button', { name: 'Duplicar superficie' })
    this.remove = page.getByRole('button', { name: 'Eliminar superficie' })
    this.loupe = page.getByTestId('loupe')
    this.wallPhoto = this.stage.getByTestId('wall-photo')
    this.backdrop = page.getByRole('button', { name: 'Imagen de fondo' })
  }

  handle(index: number) {
    return this.page.getByTestId(`handle-${index}`)
  }

  async expectSurfaceCount(n: number) {
    await expect(this.root.getByText(`, ${n} ${n === 1 ? 'superficie' : 'superficies'}`)).toBeVisible()
  }

  async center(locator: Locator) {
    const box = await locator.boundingBox()
    if (!box) throw new Error('Elemento sin caja de layout')
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
  }

  /** Drags a corner and leaves the finger down. */
  async holdHandle(index: number, dx: number, dy: number) {
    const from = await this.center(this.handle(index))
    await this.page.mouse.move(from.x, from.y)
    await this.page.mouse.down()
    await this.page.mouse.move(from.x + dx / 2, from.y + dy / 2, { steps: 4 })
    await this.page.mouse.move(from.x + dx, from.y + dy, { steps: 4 })
    await expect(this.loupe).toBeVisible()
  }

  async dragHandle(index: number, dx: number, dy: number) {
    await this.holdHandle(index, dx, dy)
    await this.page.mouse.up()
  }

  /** A point of the stage, from 0 to 1, in page pixels. */
  private async onStage({ x, y }: Point): Promise<[number, number]> {
    const box = await this.stage.boundingBox()
    if (!box) throw new Error('Escenario sin caja de layout')
    return [box.x + box.width * x, box.y + box.height * y]
  }

  async tapStage(x: number, y: number) {
    await this.page.mouse.click(...(await this.onStage({ x, y })))
  }

  async dragStage(from: Point, to: Point) {
    await this.page.mouse.move(...(await this.onStage(from)))
    await this.page.mouse.down()
    await this.page.mouse.move(...(await this.onStage(to)), { steps: 5 })
    await this.page.mouse.up()
  }

  async colorAt(x: number, y: number) {
    return colorAround(this.page, ...(await this.onStage({ x, y })))
  }

  private async startDrawing(kind: '4 esquinas' | 'Forma libre') {
    await this.add.click()
    await this.page.getByRole('button', { name: new RegExp(`^${kind}`) }).click()
    await expect(this.draft).toBeVisible()
  }

  /** Taps the four corners of a surface. The default spot is free in the Kitchen Demo. */
  async drawQuad(corners: readonly Point[] = FREE_SPOT) {
    await this.startDrawing('4 esquinas')
    for (const { x, y } of corners) await this.tapStage(x, y)
    await expect(this.draft).toBeHidden()
  }

  async drawShape(points: readonly Point[]) {
    await this.startDrawing('Forma libre')
    for (const { x, y } of points) await this.tapStage(x, y)
    await this.draft.getByRole('button', { name: 'Listo' }).click()
  }

  async coverScreen() {
    await this.add.click()
    await this.page.getByRole('button', { name: /^Toda la pantalla/ }).click()
  }

  async openSurfaces() {
    await this.more.click()
    await expect(this.moreSheet).toBeVisible()
  }

  async openCalibration() {
    await this.openSurfaces()
    await this.moreSheet.getByRole('radio', { name: 'Calibración' }).click()
  }

  /** Two fingers move apart, or together, around the middle of the stage. */
  async pinch(from: number, to: number) {
    const cdp = await this.page.context().newCDPSession(this.page)
    const { x, y } = await this.center(this.stage)
    const fingers = (gap: number) => [{ x: x - gap / 2, y, id: 0 }, { x: x + gap / 2, y, id: 1 }]
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [fingers(from)[0]!] })
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: fingers(from) })
    for (let i = 1; i <= 5; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: fingers(from + ((to - from) * i) / 5) })
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  }
}

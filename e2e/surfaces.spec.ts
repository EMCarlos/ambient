import { expect, test } from './fixtures'
import { DOOR, PINS, wallPhoto } from './photo'

test.beforeEach(async ({ app, studio }) => {
  await app.open('#/studio')
  await expect(studio.root).toBeVisible()
})

test('un perfil nuevo empieza en toda la pantalla y la primera superficie dibujada la reemplaza', async ({ app, studio, settings }) => {
  await studio.back.click()
  await app.goTo('Ajustes')
  await settings.newProfile('Living')
  await app.goTo('Mapping')
  await studio.expectSurfaceCount(1)
  await studio.drawQuad()
  await studio.expectSurfaceCount(1)
  await studio.undo.click()
  await studio.expectSurfaceCount(1)
  await studio.tapStage(0.1, 0.1)
  await expect(studio.root.getByRole('heading', { name: 'Toda la pantalla' })).toBeVisible()
})

test('cuatro esquinas que no forman una cara se avisan y se corrigen arrastrando', async ({ studio }) => {
  await studio.add.click()
  await studio.page.getByRole('button', { name: /^4 esquinas/ }).click()
  for (const [x, y] of [[0.02, 0.6], [0.1, 0.6], [0.02, 0.95], [0.03, 0.7]] as const) await studio.tapStage(x, y)
  await expect(studio.draft.getByText(/no forman una cara/)).toBeVisible()
  await studio.dragStage({ x: 0.03, y: 0.7 }, { x: 0.1, y: 0.95 })
  await expect(studio.draft).toBeHidden()
  await studio.expectSurfaceCount(7)
})

test('elegir un visual en una superficie no cambia las demás', async ({ studio }) => {
  await studio.drawQuad()
  await expect(studio.visualButton).toContainText('el de la escena')
  await studio.visualButton.click()
  await studio.visualSheet.getByRole('button', { name: 'Usar Cortinas del Norte', exact: true }).click()
  await studio.page.keyboard.press('Escape')
  await expect(studio.visualSheet).toBeHidden()
  await expect(studio.visualButton).toContainText('Cortinas del Norte, solo aquí')
  await studio.tapStage(0.17, 0.3)
  await expect(studio.visualButton).toContainText('Hora Dorada, el de la escena')
})

test('dos dedos acercan la vista y el tirador sigue bajo el dedo', async ({ studio, isMobile }) => {
  test.skip(!isMobile, 'El gesto necesita pantalla táctil')
  await studio.tapStage(0.17, 0.3)
  const gap = async () => (await studio.center(studio.handle(1))).x - (await studio.center(studio.handle(0))).x
  const before = await gap()
  await studio.pinch(60, 120)
  await expect.poll(gap).toBeGreaterThan(before * 1.8)
  await studio.expectSurfaceCount(6)
  await expect(studio.undo).toBeDisabled()
  await studio.fitView.click()
  await expect.poll(gap).toBeLessThan(before * 1.05)
})

test('una foto tomada de lado se endereza a lo que ve el proyector y se dibuja encima', async ({ app, studio, photoSetup }) => {
  await studio.photo.click()
  await expect(photoSetup.offline).toBeVisible()
  await photoSetup.library.setInputFiles(wallPhoto())
  await expect(photoSetup.root.getByText('Faltan 1, 2, 3 y 4')).toBeVisible()
  await expect(photoSetup.use).toBeDisabled()
  await photoSetup.placePins(PINS)
  await photoSetup.use.click()

  await expect(studio.wallPhoto).toBeVisible()
  const magenta = async (x: number, y: number) => {
    const [r, g, b] = await studio.colorAt(x, y)
    return r! > 150 && b! > 150 && g! < 90
  }
  const [a, , c] = DOOR as [typeof DOOR[0], unknown, typeof DOOR[0]]
  const inside = 0.03
  await expect.poll(() => magenta(a.x + inside, a.y + inside)).toBe(true)
  expect(await Promise.all([magenta(c.x - inside, a.y + inside), magenta(a.x + inside, c.y - inside)])).toEqual([true, true])
  expect(await Promise.all([magenta(a.x - inside, a.y + inside), magenta(c.x + inside, c.y - inside)])).toEqual([false, false])

  for (const i of [2, 0, 3, 1]) await studio.tapStage(DOOR[i]!.x, DOOR[i]!.y)
  await studio.expectSurfaceCount(7)
  await studio.draft.getByRole('button', { name: 'Terminar' }).click()
  await expect(studio.visualButton).toBeVisible()
  const drawn = await app.persistedSurface(7)
  for (const [i, v] of drawn.vertices.entries()) expect(Math.hypot(v.x - DOOR[i]!.x, v.y - DOOR[i]!.y)).toBeLessThan(0.025)

  await app.page.reload()
  await expect(studio.wallPhoto).toBeVisible()
  await studio.photo.click()
  await expect(photoSetup.use).toBeEnabled()
  await app.page.getByRole('button', { name: 'Volver al estudio' }).click()
  await studio.openSurfaces()
  await studio.moreSheet.getByRole('button', { name: 'Quitar la foto' }).click()
  await studio.page.keyboard.press('Escape')
  await expect(studio.wallPhoto).toHaveCount(0)
  await app.page.getByRole('button', { name: 'Deshacer', exact: true }).last().click()
  await expect(studio.wallPhoto).toBeVisible()
})

test('el fondo cambia entre la foto y negro, y las superficies se quedan', async ({ app, studio, photoSetup }) => {
  const usePhoto = async () => {
    await photoSetup.use.click()
    await studio.draft.getByRole('button', { name: 'Cancelar' }).click()
    await expect(studio.wallPhoto).toBeVisible()
  }
  await studio.photo.click()
  await photoSetup.library.setInputFiles(wallPhoto())
  await photoSetup.placePins(PINS)
  await usePhoto()
  await studio.previewMode.click()
  const empty = async () => Math.max(...(await studio.colorAt(0.5, 0.03)))
  expect(await empty()).toBeGreaterThan(30)

  await studio.backdrop.click()
  await expect(studio.wallPhoto).toHaveCount(0)
  await expect.poll(empty).toBeLessThan(5)
  await expect.poll(async () => Math.max(...(await studio.colorAt(0.17, 0.3)))).toBeGreaterThan(60)
  await studio.expectSurfaceCount(6)

  await app.page.reload()
  await expect(studio.backdrop).toHaveAttribute('aria-pressed', 'false')
  await expect(studio.wallPhoto).toHaveCount(0)
  await studio.photo.click()
  await usePhoto()
})

test('sin tocar la vista también se agrega y se mueve una superficie', async ({ app, studio }) => {
  const press = async (button: import('@playwright/test').Locator) => { await button.focus(); await app.page.keyboard.press('Enter') }
  await press(studio.add)
  await press(studio.page.getByRole('button', { name: /^4 esquinas/ }))
  await press(studio.draft.getByRole('button', { name: 'Poner al centro' }))
  await studio.expectSurfaceCount(7)
  const before = await studio.center(studio.handle(0))
  await studio.stepCoarse.click()
  await press(studio.nudgeRight)
  await expect.poll(async () => (await studio.center(studio.handle(0))).x).toBeGreaterThan(before.x)
})

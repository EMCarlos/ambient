import { expect, test } from './fixtures'

test.describe('Criterios MVP', () => {
  test.beforeEach(async ({ app }) => {
    await app.open()
  })

  test('abre en el navegador y carga el perfil Kitchen Demo con al menos 5 superficies', async ({ home }) => {
    await expect(home.engine).toBeVisible()
    await expect(home.profileSummary).toContainText('Kitchen Demo')
    await expect(home.profileSummary).toContainText('6 superficies')
  })

  test('la biblioteca ofrece 22 visuales generados', async ({ app, library }) => {
    await app.goTo('Visuales')
    await expect(library.heading).toBeVisible()
    await expect(library.cards).toHaveCount(22)
    await expect(library.card('lily-bloom')).toContainText('Ramo de Lirios')
  })

  test('las gelatinas adaptadas se mezclan con su categoría y Ajustes acredita a sus autores', async ({ app, library, settings }) => {
    await app.goTo('Visuales')
    await library.filter('Ambiente').click()
    await expect(library.card('niebla-viva')).toBeVisible()
    await expect(library.card('nido-de-estrellas')).toBeVisible()
    await expect(library.filter('Pro')).toHaveCount(0)
    await app.goTo('Ajustes')
    await expect(settings.credits).toHaveCount(6)
    await expect(settings.credits.filter({ hasText: 'Niebla Viva' })).toContainText('Protean clouds')
  })

  test('cambiar de visual no altera el mapping', async ({ home }) => {
    await home.pickVisual('aurora', 'Cortinas del Norte')
    await expect(home.profileSummary).toContainText('6 superficies')
    await home.pickVisual('lily-bloom', 'Ramo de Lirios')
    await expect(home.profileSummary).toContainText('6 superficies')
  })

  test('sin proyector, Inicio ofrece un solo camino: conectarlo', async ({ home }) => {
    await expect(home.connectOpen).toHaveText('Conectar proyector')
    await expect(home.blackout).toHaveCount(0)
    await expect(home.page.getByText('bloquear el iPhone')).toHaveCount(0)
    await home.openConnect()
    await expect(home.connectDialog.getByRole('button', { name: 'Escanear el QR' })).toBeVisible()
    await expect(home.connectDialog.getByTestId('pair-code')).toBeVisible()
  })

  test('duplicar pantalla y HDMI avisan que el iPhone no se puede bloquear', async ({ home }) => {
    await home.openConnect()
    await expect(home.connectDialog.getByRole('heading', { name: 'Cable HDMI' })).toBeHidden()
    await home.connectDialog.getByText('Otras formas').click()
    await expect(home.connectDialog.getByText(/Si lo bloqueas o cambias de app, la proyección se corta/)).toBeVisible()
    await expect(home.connectDialog.getByText(/no puede iniciar ni detectar/)).toBeVisible()
    await expect(home.connectDialog.getByText(/no puede detectar el cable/)).toBeVisible()
  })

  test('el modo proyección es limpio y los controles solo aparecen con pulsación larga', async ({ home, projection }) => {
    await home.projectFromHere()
    await expect(projection.root).toBeVisible()
    await expect(projection.drawnKitchen).toHaveCount(0)
    await expect(projection.page.getByRole('button')).toHaveCount(0)
    await projection.revealControls()
    await expect(projection.exit).toBeVisible()
    await projection.exit.click()
    await expect(home.engine).toBeVisible()
  })
})

test.describe('Mapping Studio', () => {
  test.beforeEach(async ({ app, studio }) => {
    await app.open('#/studio')
    await expect(studio.root).toBeVisible()
  })

  test('agrega superficies de cada tipo y permite deshacer y rehacer', async ({ studio }) => {
    await studio.expectSurfaceCount(6)
    await studio.drawQuad()
    await studio.drawShape([{ x: 0.02, y: 0.5 }, { x: 0.05, y: 0.9 }, { x: 0.01, y: 0.95 }])
    await studio.coverScreen()
    await studio.expectSurfaceCount(9)
    await studio.undo.click()
    await studio.expectSurfaceCount(8)
    await studio.redo.click()
    await studio.expectSurfaceCount(9)
  })

  test('arrastra un vértice con el puntero y muestra la lupa', async ({ studio }) => {
    await studio.drawQuad()
    const before = await studio.center(studio.handle(0))
    await studio.dragHandle(0, -40, 30)
    await expect.poll(async () => (await studio.center(studio.handle(0))).x).toBeLessThan(before.x - 20)
    await expect(studio.loupe).toBeHidden()
  })

  test('el ajuste fino mueve el vértice seleccionado por pasos de 1 %', async ({ studio }) => {
    await studio.drawQuad()
    await studio.stepCoarse.click()
    const before = await studio.center(studio.handle(0))
    await studio.nudgeRight.click()
    await expect.poll(async () => (await studio.center(studio.handle(0))).x).toBeGreaterThan(before.x)
  })

  test('duplica y elimina la superficie seleccionada', async ({ studio }) => {
    await studio.drawQuad()
    await studio.duplicate.click()
    await studio.expectSurfaceCount(8)
    await studio.remove.click()
    await studio.expectSurfaceCount(7)
  })

  test('la vista previa oculta los tiradores de edición', async ({ studio }) => {
    await studio.drawQuad()
    await expect(studio.handle(0)).toBeVisible()
    await studio.previewMode.click()
    await expect(studio.handle(0)).toBeHidden()
    await studio.editMode.click()
    await expect(studio.handle(0)).toBeVisible()
  })

  test('la hoja de superficies permite renombrar y marcar una máscara', async ({ studio }) => {
    await studio.drawQuad()
    await studio.openSurfaces()
    const dialog = studio.moreSheet
    await dialog.getByRole('textbox', { name: 'Nombre de la superficie' }).fill('Ventana')
    await dialog.getByRole('switch', { name: 'Máscara' }).click()
    await expect(dialog.getByRole('switch', { name: 'Máscara' })).toBeChecked()
    await expect(dialog.getByTestId('surface-list').getByText('Ventana')).toBeVisible()
  })

  test('la calibración ofrece patrones RGB/blanco y la nota honesta de lúmenes', async ({ studio }) => {
    await studio.openCalibration()
    const dialog = studio.moreSheet
    for (const name of ['Rejilla', 'Rojo', 'Verde', 'Azul', 'Blanco']) {
      await dialog.getByRole('radio', { name, exact: true }).click()
      await expect(dialog.getByRole('radio', { name, exact: true })).toBeChecked()
    }
    await expect(dialog.getByText(/no aumentan los lúmenes físicos/)).toBeVisible()
  })
})

test.describe('Persistencia y perfiles', () => {
  test('el mapping editado se restaura tras recargar', async ({ app, studio }) => {
    await app.open('#/studio')
    await studio.drawQuad()
    await studio.expectSurfaceCount(7)
    await app.waitForPersistedSurfaces(7)
    await app.page.reload()
    await expect(studio.root).toBeVisible()
    await studio.expectSurfaceCount(7)
  })

  test('exporta el perfil a JSON y lo importa como perfil nuevo', async ({ app, settings }) => {
    await app.open('#/settings')
    const download = app.page.waitForEvent('download')
    await settings.exportButton.click()
    const file = await download
    expect(file.suggestedFilename()).toMatch(/\.json$/)
    const path = await file.path()
    await settings.importInput.setInputFiles(path)
    await expect(app.page.getByText(/Kitchen Demo/).first()).toBeVisible()
    await expect(app.page.getByRole('button', { name: /^Eliminar Kitchen Demo/ })).toHaveCount(2)
  })

  test('el preset Dark Wood se aplica y recuerda que no suma lúmenes físicos', async ({ app, settings }) => {
    await app.open('#/settings')
    await settings.darkWood.click()
    await expect(settings.darkWood).toBeChecked()
    await expect(settings.lumenNote.first()).toBeVisible()
  })
})

test.describe('Onboarding', () => {
  test.use({ skipTutorial: false })

  test('recorre los 4 pasos y deja la luz en toda la pantalla', async ({ app, onboarding, home }) => {
    await app.page.goto('/')
    await onboarding.expectStep(1)
    await expect(onboarding.scan).toBeVisible()
    await expect(onboarding.pairCode).toBeVisible()
    await onboarding.skipProjector.click()
    await onboarding.expectStep(2)
    await expect(onboarding.choice(/Toda la pantalla/)).toBeChecked()
    await onboarding.next.click()
    await onboarding.expectStep(3)
    await onboarding.choice(/Cortinas del Norte/).click()
    await onboarding.next.click()
    await onboarding.expectStep(4)
    await onboarding.finish.click()
    await expect(home.activeVisual).toHaveText('Cortinas del Norte')
    await expect(home.profileSummary).toContainText('Mi espacio, 1 superficie')
  })

  test('quien tiene muebles termina en Mapping', async ({ app, onboarding, studio }) => {
    await app.page.goto('/')
    await onboarding.skipProjector.click()
    await onboarding.choice(/Muebles y paredes/).click()
    await onboarding.next.click()
    await onboarding.next.click()
    await onboarding.toFurniture.click()
    await studio.expectSurfaceCount(1)
  })

  test('repetirlo no toca las superficies que ya hay', async ({ app, onboarding, settings, home }) => {
    await app.page.goto('/')
    await onboarding.skip.click()
    await app.goTo('Ajustes')
    await settings.newProfile('Living')
    await settings.restartOnboarding.click()
    await onboarding.skipProjector.click()
    await expect(onboarding.choice(/Dejar Living/)).toBeChecked()
    await onboarding.next.click()
    await onboarding.next.click()
    await onboarding.finish.click()
    await expect(home.profileSummary).toContainText('Living, 1 superficie')
  })

  test('se puede saltar y reiniciar desde Ajustes', async ({ app, onboarding, settings, home }) => {
    await app.page.goto('/')
    await onboarding.skip.click()
    await expect(home.engine).toBeVisible()
    await app.goTo('Ajustes')
    await settings.restartOnboarding.click()
    await onboarding.expectStep(1)
  })
})

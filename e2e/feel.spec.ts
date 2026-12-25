import type { Page } from '@playwright/test'
import { renderSVG } from 'uqr'
import { expect, test } from './fixtures'

/** Replaces the camera with a drawing of a QR in the middle of a dim wall. */
async function cameraSees(page: Page, text: string) {
  await page.addInitScript((svg) => {
    const canvas = document.createElement('canvas')
    canvas.width = 1280
    canvas.height = 720
    const ctx = canvas.getContext('2d')!
    const qr = new Image()
    qr.src = `data:image/svg+xml,${encodeURIComponent(svg)}`
    const draw = () => {
      ctx.fillStyle = '#241c17'
      ctx.fillRect(0, 0, 1280, 720)
      if (qr.complete) ctx.drawImage(qr, 460, 180, 360, 360)
      setTimeout(draw, 50)
    }
    draw()
    const camera = { getUserMedia: () => Promise.resolve(canvas.captureStream(20)) }
    Object.defineProperty(navigator, 'mediaDevices', { value: camera, configurable: true })
  }, renderSVG(text, { ecc: 'M', border: 1, whiteColor: '#f4ede4', blackColor: '#120d0a' }))
}

const accentOf = (page: Page) => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--color-accent').trim())

test.describe('Escanear el QR desde la app', () => {
  test('el QR del proyector conecta sin escribir nada', async ({ app, home }) => {
    await cameraSees(app.page, 'https://emcarlos.github.io/ambient/#/home?connect=ZZZZ99')
    await app.open()
    await home.openConnect()
    await home.connectDialog.getByRole('button', { name: 'Escanear el QR' }).click()
    await expect(home.connStatus).toBeVisible({ timeout: 20_000 })
    await expect(home.connectOpen).toContainText('Proyector ZZZZ99')
  })

  test('avisa si el QR es de otra cosa y deja escribir el código', async ({ app, home }) => {
    await cameraSees(app.page, 'https://example.com/menu')
    await app.open()
    await home.openConnect()
    await home.connectDialog.getByRole('button', { name: 'Escanear el QR' }).click()
    await expect(home.connectDialog.getByTestId('qr-status')).toContainText('Ese QR no es de AMBIENT', { timeout: 20_000 })
    await home.connectDialog.getByRole('button', { name: 'Cancelar' }).click()
    await expect(home.connectDialog.getByTestId('pair-code')).toBeVisible()
  })

  test('sin permiso de cámara dice qué hacer', async ({ app, home }) => {
    await app.page.addInitScript(() => {
      const camera = { getUserMedia: () => Promise.reject(new DOMException('no', 'NotAllowedError')) }
      Object.defineProperty(navigator, 'mediaDevices', { value: camera, configurable: true })
    })
    await app.open()
    await home.openConnect()
    await home.connectDialog.getByRole('button', { name: 'Escanear el QR' }).click()
    await expect(home.connectDialog.getByTestId('qr-status')).toContainText('no tiene permiso para usar la cámara')
    await home.connectDialog.getByRole('button', { name: 'Volver' }).click()
    await expect(home.connectDialog.getByTestId('pair-code')).toBeVisible()
  })
})

test('deslizar la escena cambia de ambiente, y un roce corto no', async ({ app, home }) => {
  await app.open()
  await home.pickVisual('aurora', 'Cortinas del Norte')
  await home.swipeScene(-0.4)
  await expect(home.activeVisual).toHaveText('Autopista Neón')
  await home.swipeScene(0.4)
  await expect(home.activeVisual).toHaveText('Cortinas del Norte')
  await home.scene.hover()
  await app.page.mouse.down()
  await app.page.mouse.move(210, 300, { steps: 2 })
  await app.page.mouse.up()
  await expect(home.activeVisual).toHaveText('Cortinas del Norte')
})

test('bajar la página desde la escena no cambia de ambiente', async ({ app, home }) => {
  await app.open()
  await home.pickVisual('aurora', 'Cortinas del Norte')
  const box = (await home.scene.boundingBox())!
  await app.page.mouse.move(box.x + 200, box.y + 180)
  await app.page.mouse.down()
  await app.page.mouse.move(box.x + 140, box.y + 10, { steps: 4 })
  await app.page.mouse.up()
  await expect(home.activeVisual).toHaveText('Cortinas del Norte')
})

test('a oscuras y sin proyector queda cómo volver a encender', async ({ app, home }) => {
  await app.open()
  await home.openConnect()
  await home.connectDialog.getByTestId('pair-code').fill('ZZZZ99')
  await home.connectDialog.getByRole('button', { name: 'Conectar', exact: true }).click()
  await app.page.keyboard.press('Escape')
  await home.blackout.click()
  await home.openConnect()
  await home.connectDialog.getByRole('button', { name: 'Cancelar' }).click()
  await app.page.keyboard.press('Escape')
  await expect(home.connectOpen).toHaveText('Conectar proyector')
  await home.blackout.click()
  await expect(home.blackout).toBeHidden()
})

test('al salir del modo receptor vuelve a buscar su proyector', async ({ app, home }) => {
  await app.page.addInitScript(() => localStorage.setItem('ambient:projector:v1', '"ZZZZ99"'))
  await app.open()
  await expect(home.connectOpen).toContainText('Buscando el proyector')
  await app.page.evaluate(() => { location.hash = '#/receiver' })
  await expect(app.page.getByTestId('receiver-root')).toBeVisible()
  await app.page.evaluate(() => { location.hash = '#/home' })
  await expect(home.connectOpen).toContainText('Buscando el proyector')
})

test('los acentos toman el tono del visual activo', async ({ app, home }) => {
  await app.open()
  await home.pickVisual('aurora', 'Cortinas del Norte')
  await expect.poll(() => accentOf(app.page)).toBe('rgb(43, 255, 154)')
  await expect(home.connectOpen).toHaveCSS('background-color', 'rgb(43, 255, 154)')
  await home.pickVisual('lily-bloom', 'Ramo de Lirios')
  await expect(home.connectOpen).toHaveCSS('background-color', 'rgb(255, 106, 168)')
  // Its own colour transition would restart on every frame of the fade and leave the button behind.
  await expect(home.connectOpen).toHaveCSS('transition-property', 'transform')
})

test('con movimiento reducido todo sigue funcionando', async ({ app, home, library }) => {
  await app.page.emulateMedia({ reducedMotion: 'reduce' })
  await app.open()
  await home.pickVisual('aurora', 'Cortinas del Norte')
  await home.swipeScene(-0.4)
  await expect(home.activeVisual).toHaveText('Autopista Neón')
  await app.goTo('Visuales')
  await expect(library.heading).toBeVisible()
  await app.goTo('Inicio')
  await expect(home.activeVisual).toHaveText('Autopista Neón')
})

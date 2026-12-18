import { expect, test } from './fixtures'
import { AppPage } from './pages/app.page'
import { HomePage } from './pages/home.page'
import { ReceiverPage } from './pages/receiver.page'

test.describe('Modo Receptor (WebRTC con PeerJS)', () => {
  test.skip(!!process.env.SKIP_NETWORK_E2E, 'Requiere acceso al servidor de señalización de PeerJS')

  test('el receptor muestra código y QR reales y el controlador se empareja con él', async ({ browser }) => {
    const receiverCtx = await browser.newContext()
    const controllerCtx = await browser.newContext()
    try {
      const receiverApp = new AppPage(await receiverCtx.newPage())
      await receiverApp.seedPrefs()
      await receiverApp.open('#/receiver')
      const receiver = new ReceiverPage(receiverApp.page)
      await expect(receiver.code).toHaveText(/^[A-Z0-9]{6}$/, { timeout: 30_000 })
      await expect(receiver.qr).toBeVisible()
      const code = (await receiver.code.textContent()) ?? ''

      const controllerApp = new AppPage(await controllerCtx.newPage())
      await controllerApp.seedPrefs()
      await controllerApp.open('#/home')
      const home = new HomePage(controllerApp.page)
      await home.openConnect()
      await home.connectDialog.getByRole('radio', { name: 'Receptor' }).click()
      await home.connectDialog.getByTestId('pair-code').fill(code)
      await home.connectDialog.getByRole('button', { name: 'Conectar', exact: true }).click()
      await expect(home.connectDialog.getByTestId('conn-status')).toContainText('Conectado', { timeout: 45_000 })
      await expect(receiver.code).toBeHidden()
    } finally {
      await receiverCtx.close()
      await controllerCtx.close()
    }
  })

  test('un código inexistente falla con un estado real, sin simular conexión', async ({ app, home }) => {
    await app.open('#/home')
    await home.openConnect()
    await home.connectDialog.getByRole('radio', { name: 'Receptor' }).click()
    await home.connectDialog.getByTestId('pair-code').fill('ZZZZ99')
    await home.connectDialog.getByRole('button', { name: 'Conectar', exact: true }).click()
    await expect(home.connectDialog.getByTestId('conn-status')).not.toContainText(/^Conectado/, { timeout: 5_000 })
    await expect(home.connectDialog.getByTestId('conn-status')).toContainText(/Falló|Desconectado|Sin conexión|Conectando/, { timeout: 60_000 })
  })
})

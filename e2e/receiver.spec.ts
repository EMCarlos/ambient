import type { BrowserContext } from '@playwright/test'
import { expect, test as base } from './fixtures'
import { AppPage } from './pages/app.page'
import { HomePage } from './pages/home.page'
import { LibraryPage } from './pages/library.page'
import { ReceiverPage } from './pages/receiver.page'
import { SettingsPage } from './pages/settings.page'
import { StudioPage } from './pages/studio.page'

const BLUE = { name: 'azul.svg', mimeType: 'image/svg+xml', buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"><rect width="640" height="360" fill="#00f"/></svg>') }

/** The iPhone: one browser context whose page can be closed and opened again, like the installed app. */
class Phone {
  app!: AppPage
  home!: HomePage
  library!: LibraryPage
  settings!: SettingsPage
  studio!: StudioPage

  constructor(private readonly context: BrowserContext) {}

  async open(seed = false) {
    this.app = new AppPage(await this.context.newPage())
    this.home = new HomePage(this.app.page)
    this.library = new LibraryPage(this.app.page)
    this.settings = new SettingsPage(this.app.page)
    this.studio = new StudioPage(this.app.page)
    if (seed) await this.app.seedPrefs()
    await this.app.open('#/home')
  }

  /** The camera opens the address inside the QR in a new page. */
  async scanQr(code: string) {
    await this.close()
    this.app = new AppPage(await this.context.newPage())
    this.home = new HomePage(this.app.page)
    await this.app.open(`#/home?connect=${code}`)
  }

  close() {
    return this.app.page.close()
  }
}

const test = base.extend<{ receiver: ReceiverPage; phone: Phone }>({
  receiver: async ({ browser }, use) => {
    const context = await browser.newContext()
    const app = new AppPage(await context.newPage())
    await app.seedPrefs()
    await app.open('#/receiver')
    await use(new ReceiverPage(app.page))
    await context.close()
  },
  phone: async ({ browser }, use) => {
    const context = await browser.newContext()
    const phone = new Phone(context)
    await phone.open(true)
    await use(phone)
    await context.close()
  },
})

test.describe('Modo Receptor (WebRTC con PeerJS)', () => {
  test.skip(!!process.env.SKIP_NETWORK_E2E, 'Requiere acceso al servidor de señalización de PeerJS')
  test.setTimeout(150_000)
  // Each test renders two WebGL pages in software. In parallel they starve the other specs.
  test.describe.configure({ mode: 'default' })

  test('el receptor muestra código y QR reales y el controlador se empareja con él', async ({ receiver, phone }) => {
    const code = await receiver.readyCode()
    await expect(receiver.qr).toBeVisible()
    await phone.home.pairWith(code)
    await expect(receiver.code).toBeHidden()
  })

  test('escanear el QR abre la app y conecta sin escribir nada', async ({ receiver, phone }) => {
    const code = await receiver.readyCode()
    await phone.scanQr(code)
    await phone.home.expectPairedInDialog()
    await receiver.expectConnected()
    await expect(phone.app.page).toHaveURL(/#\/home$/)
  })

  test('sin el iPhone la pared sigue rotando sin mostrar el código, y al volver el iPhone adopta lo que hay', async ({ receiver, phone }) => {
    const rotation = [
      { id: 'golden-hour', name: 'Hora Dorada' },
      { id: 'aurora', name: 'Cortinas del Norte' },
      { id: 'ocean-waves', name: 'Mar de Luz' },
    ]
    const following = (id: string) => rotation[(rotation.findIndex((v) => v.id === id) + 1) % rotation.length]!.id
    await phone.app.goTo('Ajustes')
    await phone.settings.rotate(rotation.map((v) => v.name), 15)
    await phone.app.goTo('Inicio')
    await phone.home.pairWith(await receiver.readyCode())
    await receiver.expectConnected()

    await phone.close()
    await receiver.expectAlone()
    const alone = (await receiver.visual())!
    await expect(receiver.code).toBeHidden()
    await receiver.expectMoving()
    await receiver.expectVisual(following(alone), 25_000)
    await expect(receiver.code).toBeHidden()

    const seen = await receiver.recordVisuals()
    await phone.open()
    await phone.home.expectConnected()
    await expect(async () => {
      const id = await receiver.visual()
      await expect(phone.home.activeVisual).toHaveText(rotation.find((v) => v.id === id)!.name, { timeout: 1000 })
    }).toPass()
    const visuals = await seen()
    for (const [i, id] of visuals.slice(1).entries()) expect(id).toBe(following(visuals[i]!))
  })

  test('al recargar, el receptor conserva código, superficies, temporizador y blackout, y el iPhone se reconecta solo', async ({ receiver, phone }) => {
    const code = await receiver.readyCode()
    await phone.home.pairWith(code)
    await phone.app.goTo('Mapping')
    await phone.studio.drawQuad()
    await expect(receiver.root).toHaveAttribute('data-surfaces', '7')
    await phone.studio.back.click()
    await phone.home.pickVisual('aurora', 'Cortinas del Norte')
    await receiver.expectVisual('aurora')
    await expect(receiver.drawnKitchen).toHaveCount(0)
    await phone.app.goTo('Ajustes')
    await phone.settings.sleepIn('15 min')
    await expect(receiver.root).toHaveAttribute('data-sleep-timer', 'true')
    await phone.app.goTo('Inicio')
    await phone.home.blackout.click()
    await expect(receiver.root).toHaveAttribute('data-blackout', 'true')

    await new AppPage(receiver.page).waitForPersistedVisual('aurora')
    await receiver.page.reload()
    await expect(receiver.root).toHaveAttribute('data-surfaces', '7')
    await receiver.expectVisual('aurora')
    await expect(receiver.root).toHaveAttribute('data-blackout', 'true')
    await expect(receiver.root).toHaveAttribute('data-sleep-timer', 'true')
    await expect(receiver.code).toBeHidden()
    expect(await receiver.revealCode()).toBe(code)
    await receiver.page.keyboard.press('Escape')
    await expect(receiver.code).toBeHidden()
    await receiver.expectConnected()
    await phone.home.expectConnected()
  })

  test('un cambio de visual en el iPhone llega al proyector', async ({ receiver, phone }) => {
    await phone.home.pairWith(await receiver.readyCode())
    await phone.home.pickVisual('aurora', 'Cortinas del Norte')
    await receiver.expectVisual('aurora')
  })

  test('la rejilla del estudio llega al proyector y se borra cuando el iPhone se va', async ({ receiver, phone }) => {
    await phone.home.pairWith(await receiver.readyCode())
    await phone.app.goTo('Mapping')
    await phone.studio.openCalibration()
    await phone.studio.moreSheet.getByRole('radio', { name: 'Rejilla', exact: true }).click()
    await expect(receiver.root).toHaveAttribute('data-pattern', 'grid')
    await expect(receiver.root).toHaveAttribute('data-borders', 'true')
    await phone.close()
    await expect(receiver.root).toHaveAttribute('data-pattern', 'none', { timeout: 30_000 })
    await expect(receiver.root).toHaveAttribute('data-borders', 'false')
  })

  test('la pared ayuda a ajustar: esquina iluminada al arrastrar y marcas para la foto', async ({ receiver, phone }) => {
    await phone.home.pairWith(await receiver.readyCode())
    await phone.app.goTo('Mapping')
    await phone.studio.drawQuad()
    await expect(receiver.guide).toHaveAttribute('data-corners', '0')
    await phone.studio.holdHandle(1, -30, 10)
    await expect(receiver.guide).toHaveAttribute('data-corners', '1')
    await phone.app.page.mouse.up()
    await phone.studio.photo.click()
    await expect(receiver.guide).toHaveAttribute('data-marks', 'true')
    await phone.app.page.getByRole('button', { name: 'Volver al estudio' }).click()
    await expect(receiver.guide).toHaveAttribute('data-marks', 'false')
    await phone.studio.back.click()
    await expect(receiver.guide).toHaveCount(0)
  })

  test('cada superficie proyecta su propio visual y las demás siguen con el de la escena', async ({ receiver, phone }) => {
    await phone.home.pairWith(await receiver.readyCode())
    await phone.app.goTo('Visuales')
    await phone.library.upload.setInputFiles(BLUE)
    await expect(receiver.root).toHaveAttribute('data-visual', /^media:/)
    await phone.app.goTo('Inicio')
    await phone.home.pickVisual('golden-hour', 'Hora Dorada')
    await phone.app.goTo('Mapping')
    await phone.studio.drawQuad()
    await phone.studio.visualButton.click()
    await phone.studio.visualSheet.getByRole('button', { name: 'azul.svg' }).click()
    const isBlue = async (x: number, y: number) => {
      const [r, g, b] = await receiver.colorAt(x, y)
      return b! > 60 && b! > 3 * Math.max(r!, g!)
    }
    await expect.poll(() => isBlue(0.92, 0.72), { timeout: 30_000 }).toBe(true)
    expect(await isBlue(0.4, 0.3)).toBe(false)
    await phone.studio.visualSheet.getByRole('button', { name: 'Usar azul.svg en todas' }).click()
    await expect.poll(() => isBlue(0.4, 0.3), { timeout: 30_000 }).toBe(true)
  })

  test('una imagen propia elegida en el iPhone se envía y se proyecta', async ({ receiver, phone }) => {
    await phone.home.pairWith(await receiver.readyCode())
    await phone.app.goTo('Visuales')
    await phone.library.upload.setInputFiles(BLUE)
    await expect(receiver.root).toHaveAttribute('data-visual', /^media:/)
    await expect.poll(async () => {
      const [r, g, b] = await receiver.averageColor()
      return b! > 20 && b! > 3 * Math.max(r!, g!)
    }, { timeout: 30_000 }).toBe(true)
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

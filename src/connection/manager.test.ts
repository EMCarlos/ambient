import 'fake-indexeddb/auto'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { FakePeer, net } from './fakePeer'

vi.mock('peerjs', () => ({ Peer: FakePeer }))

const PROJECTOR_KEY = 'ambient:projector:v1'
const HOUR = 3_600_000
const page = { hidden: false, screen: { width: 1920, height: 1080 } }
const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms)

function storage() {
  const m = new Map<string, string>()
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }
}

/** One device running the real store, playback controller and connection manager. */
async function device() {
  vi.resetModules()
  const listeners: Record<string, (() => void)[]> = {}
  const addEventListener = (event: string, f: () => void) => void (listeners[event] ??= []).push(f)
  vi.stubGlobal('window', { addEventListener, devicePixelRatio: 1, screen: page.screen, location: { hash: '' } })
  vi.stubGlobal('document', { addEventListener, removeEventListener: () => undefined, get hidden() { return page.hidden }, get visibilityState() { return page.hidden ? 'hidden' : 'visible' } })
  const { useStore } = await import('@/store')
  const { useConnection } = await import('./store')
  const { connection } = await import('./manager')
  const { startPlaybackController } = await import('@/lib/playback')
  const powerOff = startPlaybackController()
  return {
    store: useStore,
    connection,
    link: () => useConnection.getState(),
    visual: () => useStore.getState().profile.visualId,
    off: () => { connection.stop(); powerOff() },
    hide: () => { page.hidden = true; listeners.visibilitychange?.forEach((f) => f()) },
    show: () => { page.hidden = false; listeners.visibilitychange?.forEach((f) => f()) },
    online: () => listeners.online?.forEach((f) => f()),
  }
}

async function projector() {
  const wall = await device()
  wall.store.setState({ screen: 'receiver' })
  wall.connection.startReceiver()
  await pass(200)
  return wall
}

async function pair() {
  const wall = await projector()
  const phone = await device()
  const code = wall.link().code!
  phone.connection.connectController(code)
  await pass(500)
  expect([phone.link().status, wall.link().status]).toEqual(['connected', 'connected'])
  return { wall, phone, code }
}

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-24T22:00:00Z') })
  vi.stubGlobal('localStorage', storage())
  vi.stubGlobal('sessionStorage', storage())
  page.hidden = false
  page.screen = { width: 1920, height: 1080 }
  net.reset()
})
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals() })

it('un toque en el iPhone llega a la pared', async () => {
  const { wall, phone } = await pair()
  phone.store.getState().setVisual('aurora')
  await pass(100)
  expect(wall.visual()).toBe('aurora')
})

it('si la pared va atrasada salta a la última posición en vez de repasarlas todas', async () => {
  const { wall, phone } = await pair()
  const id = phone.store.getState().profile.surfaces[0]!.id
  const applied: number[] = []
  wall.store.subscribe((s, prev) => { if (s.profile.surfaces !== prev.profile.surfaces) applied.push(s.profile.surfaces[0]!.vertices[0]!.x) })
  net.wallIsBusy()
  for (let i = 1; i <= 20; i++) { phone.store.getState().dragVertex(id, 0, { x: i / 100, y: 0.1 }); await pass(40) }
  net.wallIsFree()
  await pass(100)
  expect(applied).toEqual([0.2])
})

const guideOf = (d: Awaited<ReturnType<typeof device>>) => d.store.getState().receivedGuide

it('la superficie y la esquina que se ajustan en el iPhone se iluminan en la pared', async () => {
  const { wall, phone } = await pair()
  const id = phone.store.getState().profile.surfaces[0]!.id
  phone.store.setState({ screen: 'studio' })
  phone.store.getState().select(id, 2)
  await pass(100)
  expect(guideOf(wall)).toMatchObject({ surfaceId: id, corner: 2, borders: true })
  phone.store.setState({ screen: 'home' })
  await pass(100)
  expect(guideOf(wall)).toMatchObject({ surfaceId: null, corner: null, borders: false })
})

it('las esquinas de una superficie nueva se ven en la pared a medida que se tocan', async () => {
  const { wall, phone } = await pair()
  phone.store.setState({ screen: 'studio' })
  phone.store.getState().startDraft('quad')
  phone.store.getState().setDraftPoints([{ x: 0.2, y: 0.3 }])
  await pass(100)
  expect(guideOf(wall).points).toEqual([{ x: 0.2, y: 0.3 }])
})

it('las marcas esperan en la pared mientras el iPhone tiene la cámara abierta, pero no para siempre', async () => {
  const { wall, phone } = await pair()
  phone.store.setState({ screen: 'studio' })
  phone.store.getState().setCalibration({ marks: true })
  await pass(100)
  phone.connection.stop()
  await pass(60_000)
  expect(guideOf(wall).marks).toBe(true)
  await pass(120_000)
  expect(guideOf(wall).marks).toBe(false)
})

it('al volver de la cámara manda lo que diga el iPhone', async () => {
  const { wall, phone } = await pair()
  phone.store.setState({ screen: 'studio' })
  phone.store.getState().setCalibration({ marks: true })
  await pass(100)
  phone.connection.stop()
  phone.store.getState().setCalibration({ marks: false })
  await pass(5000)
  phone.connection.resume()
  await pass(3000)
  expect(guideOf(wall).marks).toBe(false)
  phone.store.getState().setCalibration({ marks: true })
  await pass(130_000)
  expect(guideOf(wall).marks).toBe(true)
})

it('el iPhone sabe a cuántas imágenes por segundo va la pared', async () => {
  const { wall, phone } = await pair()
  wall.store.getState().setFps(28)
  await pass(2500)
  expect(phone.link().wallFps).toBe(28)
})

it('el iPhone sabe si la pared ya tiene su último toque', async () => {
  const { wall, phone } = await pair()
  expect(phone.link().settled).toBe(true)
  phone.store.getState().setVisual('aurora')
  expect(phone.link().settled).toBe(false)
  await pass(200)
  expect([wall.visual(), phone.link().settled]).toEqual(['aurora', true])
  wall.off()
  await pass(10_000)
  expect(phone.link().settled).toBe(false)
})

it('una pared que dejó de dibujar no cuenta como proyectando', async () => {
  const { wall, phone } = await pair()
  wall.store.getState().setFps(28)
  wall.store.getState().setEngineStatus('lost')
  await pass(2500)
  expect(phone.link().wallFps).toBeNull()
})

it('salir un momento de la app durante un reintento no deja al iPhone sin reconectar', async () => {
  const { wall, phone } = await pair()
  wall.connection.stop()
  await pass(1300)
  phone.hide()
  await pass(2300)
  phone.show()
  wall.connection.startReceiver()
  await pass(60_000)
  expect(phone.link().status).toBe('connected')
})

it('cancelar un código equivocado conserva el proyector emparejado y vuelve a él', async () => {
  const { phone, code } = await pair()
  phone.connection.connectController(code === 'ABCDEF' ? 'ABCDEG' : 'ABCDEF')
  await pass(300)
  phone.connection.disconnect()
  expect(localStorage.getItem(PROJECTOR_KEY)).toBe(JSON.stringify(code))
  await pass(5000)
  expect(phone.link()).toMatchObject({ status: 'connected', code })
})

it('olvidar el proyector emparejado sí lo borra', async () => {
  const { phone } = await pair()
  phone.connection.disconnect()
  expect(localStorage.getItem(PROJECTOR_KEY)).toBeNull()
  expect(phone.link().role).toBe('none')
})

it('un temporizador vencido sin conexión no apaga la pared al volver', async () => {
  const { wall, phone } = await pair()
  wall.connection.stop()
  await pass(2000)
  phone.store.getState().startSleep(15)
  phone.hide()
  await pass(HOUR)
  wall.connection.startReceiver()
  await pass(500)
  phone.show()
  await pass(3000)
  expect(phone.link().status).toBe('connected')
  expect(wall.store.getState().blackout).toBe(false)
})

it('un toque ya aplicado no se repite horas después aunque se perdiera su confirmación', async () => {
  const { wall, phone } = await pair()
  const { profile, patchProfile, setVisual } = phone.store.getState()
  patchProfile({ playback: { ...profile.playback, autoplay: true, intervalSec: 60, playlist: ['golden-hour', 'aurora', 'ocean-waves'] } })
  await pass(200)
  setVisual('ocean-waves')
  net.phoneIsDeaf = true
  await pass(20)
  expect(wall.visual()).toBe('ocean-waves')
  phone.hide()
  await pass(2 * HOUR + 90_000)
  const shown = wall.visual()
  expect(shown).not.toBe('ocean-waves')
  net.phoneIsDeaf = false
  phone.show()
  await pass(1000)
  expect(phone.link().status).toBe('connected')
  expect([wall.visual(), phone.visual()]).toEqual([shown, shown])
})

it('el proyector se registra aunque el servidor no conteste la primera vez', async () => {
  net.silentServer = true
  const wall = await projector()
  await pass(5000)
  net.silentServer = false
  for (let i = 0; i < 6; i++) { wall.online(); await pass(5000) }
  expect(wall.link().status).toBe('disconnected')
})

it('el iPhone insiste aunque el servidor no conteste la primera vez', async () => {
  const { wall, phone } = await pair()
  net.silentServer = true
  phone.connection.stop()
  phone.connection.resume()
  await pass(5000)
  net.silentServer = false
  await pass(30_000)
  expect(phone.link().status).toBe('connected')
  expect(wall.link().status).toBe('connected')
})

it('perder la señalización no corta el canal abierto', async () => {
  const { wall, phone, code } = await pair()
  net.silentServer = true
  net.peers.get(`ambient-${code}`)!.disconnect()
  await pass(30_000)
  phone.store.getState().setVisual('nebula')
  await pass(100)
  expect(wall.visual()).toBe('nebula')
  net.silentServer = false
  await pass(60_000)
  expect(net.peers.has(`ambient-${code}`)).toBe(true)
  expect(phone.link().status).toBe('connected')
})

it('un perfil nuevo también llena la pantalla de un proyector que no es 16:9', async () => {
  page.screen = { width: 1920, height: 1200 }
  const { wall, phone } = await pair()
  phone.store.getState().newProfile('Living')
  await pass(1000)
  const { name, output } = wall.store.getState().profile
  expect(name).toBe('Living')
  expect(output.width / output.height).toBeCloseTo(1.6, 2)
})

async function restartWall(wall: Awaited<ReturnType<typeof device>>, at: string) {
  wall.off()
  vi.stubGlobal('sessionStorage', storage())
  vi.setSystemTime(new Date(at))
  return projector()
}

it('al encender de nuevo conserva un temporizador vigente', async () => {
  const wall = await projector()
  wall.store.getState().startSleep(120)
  const again = await restartWall(wall, '2026-12-24T23:00:00Z')
  expect(again.store.getState()).toMatchObject({ blackout: false, sleepAt: expect.any(Number) })
})

it('un reloj atrasado al encender no deja la pared a oscuras cuando se corrige', async () => {
  const wall = await projector()
  wall.store.getState().startSleep(120)
  const again = await restartWall(wall, '2020-01-01T00:00:00Z')
  vi.setSystemTime(new Date('2026-12-25T21:00:00Z'))
  await pass(2000)
  expect(again.store.getState().blackout).toBe(false)
})

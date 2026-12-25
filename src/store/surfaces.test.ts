import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const page = new Map<string, string>()
vi.stubGlobal('localStorage', { getItem: (k: string) => page.get(k) ?? null, setItem: (k: string, v: string) => void page.set(k, v), removeItem: (k: string) => void page.delete(k) })

const { useStore } = await import('@/store')
const st = () => useStore.getState()
const surfaces = () => st().profile.surfaces
const names = () => surfaces().map((s) => s.name)
const p = (x: number, y: number) => ({ x, y })
const door = [p(0.6, 0.8), p(0.2, 0.1), p(0.2, 0.8), p(0.6, 0.1)]
const draw = (points: { x: number; y: number }[], kind: 'quad' | 'poly' = 'quad') => { st().startDraft(kind); st().setDraftPoints(points); return st().finishDraft() }

beforeEach(() => { st().newProfile('Living') })

describe('crear superficies', () => {
  it('un perfil nuevo ya proyecta en toda la pantalla', () => {
    expect(names()).toEqual(['Toda la pantalla'])
    expect(surfaces()[0]!.vertices).toEqual([p(0, 0), p(1, 0), p(1, 1), p(0, 1)])
  })

  it('las 4 esquinas de un mueble reemplazan la pantalla completa, y deshacer la devuelve', () => {
    expect(draw(door)).toBe(true)
    expect(surfaces().map((s) => s.vertices)).toEqual([[p(0.2, 0.1), p(0.6, 0.1), p(0.6, 0.8), p(0.2, 0.8)]])
    expect(st()).toMatchObject({ selectedSurfaceId: surfaces()[0]!.id, draft: null })
    st().undo()
    expect(names()).toEqual(['Toda la pantalla'])
  })

  it('una pantalla completa ya ajustada a mano no se reemplaza', () => {
    st().dragVertex(surfaces()[0]!.id, 0, p(0.1, 0.05))
    draw(door)
    expect(surfaces()).toHaveLength(2)
  })

  it('una pantalla completa con su propio visual queda de fondo', () => {
    draw(door)
    st().coverScreen()
    st().setSurfaceVisual(surfaces()[0]!.id, 'aurora')
    draw(door.map((v) => p(v.x + 0.2, v.y)))
    expect(names()).toEqual(['Toda la pantalla', 'Superficie 1', 'Superficie 2'])
  })

  it('una pantalla completa puesta detrás de otras superficies se queda al agregar más', () => {
    draw(door)
    st().coverScreen()
    draw(door)
    expect(names()).toEqual(['Toda la pantalla', 'Superficie 1', 'Superficie 2'])
  })

  it('una pantalla completa que ya atenuaste no se reemplaza', () => {
    st().updateSurface(surfaces()[0]!.id, { opacity: 0.4 }, true)
    draw(door)
    expect(names()).toEqual(['Toda la pantalla', 'Superficie 1'])
  })

  it('las que se agregan sin tocar la vista no quedan una encima de otra', () => {
    st().addSurface()
    st().addSurface()
    expect(names()).toEqual(['Toda la pantalla', 'Superficie 1', 'Superficie 2'])
    expect(surfaces()[2]!.vertices).not.toEqual(surfaces()[1]!.vertices)
  })

  it('un arrastre que se vuelve zoom no deja rastro ni borra lo que se podía rehacer', () => {
    draw(door)
    st().undo()
    const { id } = surfaces()[0]!
    st().beginEdit()
    st().dragSurface(id, -0.1, 0)
    st().cancelEdit()
    expect(st().canUndo).toBe(false)
    st().redo()
    expect(names()).toEqual(['Superficie 1'])
  })

  it('duplicar la pantalla completa no la reemplaza', () => {
    st().duplicateSurfaceById(surfaces()[0]!.id)
    expect(names()).toEqual(['Toda la pantalla', 'Toda la pantalla copia'])
  })

  it('pedir otra vez toda la pantalla selecciona la que ya existe', () => {
    st().coverScreen()
    expect(surfaces()).toHaveLength(1)
    expect(st().selectedSurfaceId).toBe(surfaces()[0]!.id)
  })

  it('cuatro puntos que no forman una cara no crean nada y se pueden corregir', () => {
    expect(draw([p(0.1, 0.1), p(0.9, 0.1), p(0.5, 0.9), p(0.5, 0.3)])).toBe(false)
    expect(names()).toEqual(['Toda la pantalla'])
    expect(st().draft?.points).toHaveLength(4)
  })

  it('la forma libre respeta el orden de los toques', () => {
    const shape = [p(0.1, 0.1), p(0.5, 0.1), p(0.5, 0.5), p(0.3, 0.3), p(0.1, 0.5)]
    draw(shape, 'poly')
    expect(surfaces()[0]).toMatchObject({ kind: 'poly', vertices: shape })
  })

  it('el perfil no pasa de las superficies que se pueden guardar', () => {
    for (let i = 0; i < 70; i++) draw(door)
    expect(surfaces()).toHaveLength(64)
  })
})

describe('un visual por superficie', () => {
  beforeEach(() => { draw(door); draw(door.map((v) => p(v.x + 0.2, v.y))) })
  const own = () => [st().profile.mode, ...surfaces().map((s) => s.visualId)]

  it('asignarlo basta: no hay que activar ningún modo', () => {
    st().setSurfaceVisual(surfaces()[1]!.id, 'aurora')
    expect(own()).toEqual(['independent', null, 'aurora'])
  })

  it('no aparecen visuales guardados de antes que nunca se vieron', () => {
    st().updateSurface(surfaces()[0]!.id, { visualId: 'nebula' })
    st().setSurfaceVisual(surfaces()[1]!.id, 'aurora')
    expect(own()).toEqual(['independent', null, 'aurora'])
    st().undo()
    expect(own()[0]).toBe('span')
  })

  it('usar el mismo en todas quita los propios, y deshacer los devuelve', () => {
    st().setSurfaceVisual(surfaces()[1]!.id, 'aurora')
    const scene = st().profile.visualId
    st().shareVisual('nebula')
    expect([st().profile.visualId, ...own()]).toEqual(['nebula', 'span', null, null])
    st().undo()
    expect([st().profile.visualId, ...own()]).toEqual([scene, 'independent', null, 'aurora'])
    st().redo()
    expect([st().profile.visualId, ...own()]).toEqual(['nebula', 'span', null, null])
  })

  it('deshacer un movimiento no cambia el visual que puso la rotación', () => {
    st().beginEdit()
    st().dragSurface(surfaces()[0]!.id, 0.01, 0)
    st().setVisual('nebula')
    st().undo()
    expect(st().profile.visualId).toBe('nebula')
  })

  it('volver a elegir el mismo visual no llena el historial', () => {
    st().shareVisual('nebula')
    st().shareVisual('nebula')
    st().undo()
    expect(st().profile.visualId).not.toBe('nebula')
  })

  it('la rotación no toca a las que tienen el suyo', () => {
    st().setSurfaceVisual(surfaces()[1]!.id, 'aurora')
    st().nextVisual()
    expect(own()).toEqual(['independent', null, 'aurora'])
  })

  it('borrar una foto la quita de las superficies que la usan, y deshacer la devuelve', async () => {
    const { id } = await st().addMedia(new File(['x'], 'foto.png', { type: 'image/png' }))
    st().setSurfaceVisual(surfaces()[1]!.id, `media:${id}`)
    await st().removeMedia(id)
    expect(own()).toEqual(['independent', null, null])
    st().toastAction!.run()
    expect(own()).toEqual(['independent', null, `media:${id}`])
  })

  it('elegir un visual que ninguna superficie va a mostrar lo avisa y ofrece usarlo en todas', () => {
    for (const s of surfaces()) st().setSurfaceVisual(s.id, 'aurora')
    st().chooseVisual('nebula')
    expect(st().toast).toMatch(/su propio visual/)
    st().toastAction!.run()
    expect(own()).toEqual(['span', null, null])
    st().setToast(null)
    st().chooseVisual('aurora')
    expect(st().toast).toBeNull()
  })
})

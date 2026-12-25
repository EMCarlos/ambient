import { describe, expect, it } from 'vitest'
import { rectVertices, createSurface } from '@/engine/mapping/geometry'
import type { Calibration, Screen } from '@/store/types'
import { activeGuide, NO_GUIDE } from './guide'
import { coverCrop, ownVisualSizes, showsScene } from './ownVisuals'
import { Governor, Governors, visualsKey } from './quality'

const BUDGET = 1000 / 30
const run = (g: Governor, intervalMs: number, forMs: number) => { for (let t = 0; t < forMs; t += intervalMs) g.tick(intervalMs, BUDGET) }
/** Seconds of steady frames until the scale rises again. */
const secondsToRecover = (g: Governor) => {
  const from = g.scale
  let ms = 0
  while (g.scale <= from && ms < 900_000) { g.tick(BUDGET, BUDGET); ms += BUDGET }
  return ms / 1000
}

describe('Governor', () => {
  it('mantiene la escala con cuadros a tiempo y ante un tirón aislado', () => {
    const g = new Governor()
    run(g, BUDGET, 20_000)
    g.tick(2000, BUDGET)
    run(g, BUDGET, 5000)
    expect(g.scale).toBe(1)
  })

  it('baja la escala mientras la GPU va tarde y se queda donde ya llega a tiempo', () => {
    const g = new Governor()
    /** A GPU whose cost follows the pixels it draws. */
    for (let ms = 0; ms < 8000;) { const dt = Math.max(BUDGET, 100 * g.scale ** 2); g.tick(dt, BUDGET); ms += dt }
    expect(g.scale).toBeGreaterThanOrEqual(0.5)
    expect(g.scale).toBeLessThan(0.7)
  })

  it('con un visual muy pesado llega a tiempo en pocos segundos, no poco a poco', () => {
    const g = new Governor()
    const cost = () => Math.max(BUDGET, 250 * g.scale ** 2)
    let ms = 0
    while (cost() > BUDGET * 1.3 && ms < 20_000) { const dt = cost(); g.tick(dt, BUDGET); ms += dt }
    expect(ms).toBeLessThan(3000)
  })

  it('si bajar no acelera nada, el límite no es la GPU y la escala vuelve a 1 para quedarse', () => {
    const g = new Governor()
    run(g, 66, 15_000)
    expect(g.scale).toBe(1)
    let lowest = 1
    for (let ms = 0; ms < 600_000; ms += 66) { g.tick(66, BUDGET); lowest = Math.min(lowest, g.scale) }
    expect(lowest).toBe(1)
  })

  it('se recupera del todo con cuadros estables en el límite del presupuesto', () => {
    const g = new Governor()
    run(g, 66, 3000)
    run(g, BUDGET, 120_000)
    expect(g.scale).toBe(1)
  })

  it('cada recaída duplica la espera, con un tope de minutos', () => {
    const g = new Governor()
    while (g.scale === 1) g.tick(66, BUDGET)
    const waits: number[] = []
    for (let i = 0; i < 8; i++) {
      waits.push(secondsToRecover(g))
      const recovered = g.scale
      while (g.scale === recovered) g.tick(66, BUDGET)
    }
    expect(waits[1]! / waits[0]!).toBeCloseTo(2, 0)
    expect(waits[2]! / waits[1]!).toBeCloseTo(2, 0)
    expect(waits[7]).toBeGreaterThan(240)
    expect(waits[7]).toBeLessThan(330)
  })
})

describe('Governors', () => {
  const run = (g: Governors, key: string, fading: boolean, cost: number, frames: number) => {
    for (let i = 0; i < frames; i++) g.tick(key, fading, Math.max(33, cost * g.scale(key) ** 2), 33)
  }

  it('una transición entre dos visuales no baja la calidad de uno que ya va bien solo', () => {
    const g = new Governors()
    const [aurora, magma] = [visualsKey('aurora', []), visualsKey('magma', [])]
    run(g, aurora, false, 30, 100)
    run(g, magma, false, 30, 100)
    for (let turn = 0; turn < 20; turn++) run(g, turn % 2 ? magma : aurora, true, 90, 60)
    expect([g.scale(aurora), g.scale(magma)]).toEqual([1, 1])
  })

  it('un visual pesado que nadie ha visto aprende desde la transición', () => {
    const g = new Governors()
    run(g, visualsKey('niebla', []), true, 200, 60)
    expect(g.scale(visualsKey('niebla', []))).toBeLessThan(0.6)
  })

  it('cambiar el orden de las superficies no empieza de cero', () => {
    expect(visualsKey('s', ['a', 'b'])).toBe(visualsKey('s', ['b', 'a']))
  })
})

describe('activeGuide', () => {
  const calibration: Calibration = { pattern: 'grid', borders: true, ids: true, marks: false }
  const receivedGuide = { ...NO_GUIDE, pattern: 'red' as const }
  const base = { studioMode: 'edit' as const, calibration, receivedGuide, selectedSurfaceId: 'puerta', selectedVertex: 2, draft: null }
  const guide = (screen: Screen, more: Partial<Parameters<typeof activeGuide>[0]> = {}) => activeGuide({ ...base, screen, ...more })
  const adjusting = { ...NO_GUIDE, pattern: 'grid', borders: true, surfaceId: 'puerta', corner: 2 }

  it('solo el estudio en edición muestra patrón, bordes y lo que se ajusta', () => {
    expect(guide('studio')).toEqual(adjusting)
    expect(guide('onboarding')).toEqual(NO_GUIDE)
    expect(guide('home')).toEqual(NO_GUIDE)
    expect(guide('studio', { studioMode: 'preview' })).toEqual(NO_GUIDE)
  })
  it('mientras se dibuja una superficie muestra sus puntos', () => {
    const points = [{ x: 0.1, y: 0.2 }]
    expect(guide('studio', { draft: { kind: 'quad', points } })).toEqual({ ...adjusting, surfaceId: null, corner: null, points })
  })
  it('las marcas para la foto van solas', () => {
    expect(guide('studio', { calibration: { ...calibration, marks: true } })).toEqual({ ...NO_GUIDE, marks: true })
  })
  it('la proyección local muestra solo el patrón', () => {
    expect(guide('projection')).toEqual({ ...NO_GUIDE, pattern: 'grid' })
  })
  it('el receptor muestra solo la guía recibida', () => {
    expect(guide('receiver')).toEqual(receivedGuide)
  })
  it('el resto de pantallas no muestra guía', () => {
    for (const s of ['home', 'library', 'settings'] as const) expect(guide(s)).toEqual(NO_GUIDE)
  })
})

describe('ownVisualSizes', () => {
  const surface = (w: number, h: number, visualId: string | null, more = {}) => ({ ...createSurface('quad', 'x', rectVertices(0.5, 0.5, w, h)), visualId, ...more })
  const sizes = (...surfaces: ReturnType<typeof surface>[]) => Object.fromEntries(ownVisualSizes({ mode: 'independent', surfaces }))

  it('cada visual se dibuja del tamaño de su superficie más grande', () => {
    expect(sizes(surface(0.25, 0.5, 'aurora'), surface(0.5, 0.5, 'aurora'), surface(0.1, 0.1, 'nebula')).aurora).toEqual({ width: 0.5, height: 0.5 })
  })
  it('no gasta en superficies ocultas, máscaras ni las que usan el visual de la escena', () => {
    expect(sizes(surface(1, 1, 'aurora', { visible: false }), surface(1, 1, 'nebula', { mask: true }), surface(1, 1, null))).toEqual({})
  })
  it('mover un poco una esquina no cambia el tamaño', () => {
    expect(sizes(surface(0.401, 0.4, 'aurora'))).toEqual(sizes(surface(0.405, 0.4, 'aurora')))
  })
  it('una puerta que comparte visual con otra más ancha lo recorta, no lo estira', () => {
    expect(coverCrop({ width: 1, height: 1 }, { width: 0.2, height: 0.8 })).toEqual([0.25, 1])
    expect(coverCrop({ width: 0.5, height: 0.5 }, { width: 0.8, height: 0.2 })).toEqual([1, 0.25])
    expect(coverCrop({ width: 0.5, height: 0.25 }, { width: 0.5, height: 0.25 })).toEqual([1, 1])
  })
  it('el visual de la escena solo se dibuja si alguna superficie encendida lo muestra', () => {
    const scene = (...surfaces: ReturnType<typeof surface>[]) => showsScene({ mode: 'independent', surfaces })
    expect(scene(surface(1, 1, 'aurora'), surface(1, 1, null))).toBe(true)
    expect(scene(surface(1, 1, 'aurora'), surface(1, 1, null, { visible: false }), surface(1, 1, null, { mask: true }))).toBe(false)
    expect(showsScene({ mode: 'span', surfaces: [surface(1, 1, 'aurora')] })).toBe(true)
  })
})

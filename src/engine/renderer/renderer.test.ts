import { describe, expect, it } from 'vitest'
import type { Calibration, Screen } from '@/store/types'
import { activeGuide } from './guide'
import { Governor } from './quality'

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

  it('baja la escala con cuadros lentos sostenidos, hasta la mitad', () => {
    const g = new Governor()
    run(g, 66, 3000)
    expect(g.scale).toBeLessThan(1)
    run(g, 66, 60_000)
    expect(g.scale).toBe(0.5)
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

describe('activeGuide', () => {
  const calibration: Calibration = { pattern: 'grid', borders: true, ids: true }
  const receivedGuide = { pattern: 'red', borders: false } as const
  const guide = (screen: Screen, studioMode: 'edit' | 'preview' = 'edit') => activeGuide({ screen, studioMode, calibration, receivedGuide })
  const none = { pattern: 'none', borders: false }

  it('estudio en edición y tutorial muestran patrón y bordes', () => {
    expect(guide('studio')).toEqual({ pattern: 'grid', borders: true })
    expect(guide('onboarding')).toEqual({ pattern: 'grid', borders: true })
    expect(guide('studio', 'preview')).toEqual(none)
  })
  it('la proyección local muestra solo el patrón', () => {
    expect(guide('projection')).toEqual({ pattern: 'grid', borders: false })
  })
  it('el receptor muestra solo la guía recibida', () => {
    expect(guide('receiver')).toEqual({ pattern: 'red', borders: false })
  })
  it('el resto de pantallas no muestra guía', () => {
    for (const s of ['home', 'library', 'settings'] as const) expect(guide(s)).toEqual(none)
  })
})

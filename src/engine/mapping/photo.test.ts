import { describe, expect, it } from 'vitest'
import { applyH, squareToQuad } from './homography'
import { cssMatrix, MARKS, orderCorners, photoToOutput } from './photo'
import type { Vec2 } from './types'

const p = (x: number, y: number): Vec2 => ({ x, y })
const close = (a: Vec2, b: Vec2) => { expect(a.x).toBeCloseTo(b.x, 9); expect(a.y).toBeCloseTo(b.y, 9) }

describe('foto → proyector', () => {
  /** What a phone held to one side and a bit low sees of the projected picture. */
  const camera = squareToQuad([p(0.18, 0.22), p(0.83, 0.12), p(0.9, 0.81), p(0.12, 0.7)])
  const pins = MARKS.map((m) => applyH(camera, m))

  it('un mueble tocado en la foto cae donde está en la imagen proyectada', () => {
    const h = photoToOutput(pins)!
    for (const corner of [p(0.2, 0.3), p(0.5, 0.5), p(0.02, 0.97), p(1, 0)]) close(applyH(h, applyH(camera, corner)), corner)
  })

  it('funciona con el iPhone girado, porque cada marca lleva su número', () => {
    const turned = (v: Vec2) => p(1 - v.y, v.x)
    close(applyH(photoToOutput(pins.map(turned))!, turned(applyH(camera, p(0.7, 0.2)))), p(0.7, 0.2))
  })

  it('rechaza marcas cruzadas, alineadas o en espejo', () => {
    const [a, b, c, d] = pins as [Vec2, Vec2, Vec2, Vec2]
    expect(photoToOutput([a, c, b, d])).toBeNull()
    expect(photoToOutput([p(0, 0), p(0.3, 0.3), p(0.6, 0.6), p(0.9, 0.9)])).toBeNull()
    expect(photoToOutput([b, a, d, c])).toBeNull()
  })

  it('la matriz CSS lleva los píxeles de la foto a los del marco', () => {
    const photo = { width: 400, height: 300 }, frame = { width: 320, height: 180 }
    const m = cssMatrix(photoToOutput(pins)!, photo, frame).match(/-?[\d.]+(?:e-?\d+)?/g)!.slice(1).map(Number)
    MARKS.forEach((mark, i) => {
      const x = pins[i]!.x * photo.width, y = pins[i]!.y * photo.height
      const w = m[3]! * x + m[7]! * y + m[15]!
      expect((m[0]! * x + m[4]! * y + m[12]!) / w).toBeCloseTo(mark.x * frame.width, 3)
      expect((m[1]! * x + m[5]! * y + m[13]!) / w).toBeCloseTo(mark.y * frame.height, 3)
    })
  })
})

describe('esquinas en cualquier orden', () => {
  const door = [p(0.2, 0.1), p(0.6, 0.15), p(0.58, 0.8), p(0.22, 0.75)]

  it('las 24 formas de tocarlas dan la misma superficie', () => {
    const orders = door.flatMap((_, a) => door.flatMap((_, b) => door.flatMap((_, c) => door.flatMap((_, d) => (new Set([a, b, c, d]).size === 4 ? [[a, b, c, d]] : [])))))
    expect(orders).toHaveLength(24)
    for (const order of orders) expect(orderCorners(order.map((i) => door[i]!))).toEqual(door)
  })

  it('un mueble girado empieza por la esquina más cercana a arriba a la izquierda', () => {
    const tilted = [p(0.3, 0.2), p(0.7, 0.35), p(0.6, 0.7), p(0.2, 0.55)]
    expect(orderCorners([...tilted].reverse())).toEqual(tilted)
  })

  it('no acepta una esquina metida dentro de las otras tres', () => {
    expect(orderCorners([p(0.1, 0.1), p(0.9, 0.1), p(0.5, 0.9), p(0.5, 0.3)])).toBeNull()
  })

  it('no acepta esquinas pegadas', () => {
    expect(orderCorners([p(0.1, 0.1), p(0.1, 0.1), p(0.5, 0.9), p(0.5, 0.3)])).toBeNull()
  })
})

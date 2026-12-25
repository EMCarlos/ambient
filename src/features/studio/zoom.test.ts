import { expect, it } from 'vitest'
import { FIT, inside, pinch, toFrame, type View } from './zoom'

const size = { width: 340, height: 190 }
const p = (x: number, y: number) => ({ x, y })

it('separar los dedos acerca justo lo que hay entre ellos', () => {
  const view = pinch(FIT, size, [p(80, 90), p(120, 90)], [p(60, 90), p(140, 90)])
  expect(view.k).toBeCloseTo(2)
  expect(toFrame(view, size, p(100, 90)).x * size.width).toBeCloseTo(100)
})

it('mover los dos dedos juntos desplaza sin cambiar el zoom', () => {
  const near: View = { k: 3, x: -200, y: -100 }
  const view = pinch(near, size, [p(80, 90), p(120, 90)], [p(90, 70), p(130, 70)])
  expect(view).toEqual({ k: 3, x: -190, y: -120 })
})

it('no se aleja más que la vista completa ni deja ver fuera del cuadro', () => {
  expect(pinch(FIT, size, [p(0, 0), p(300, 0)], [p(100, 50), p(200, 50)])).toEqual(FIT)
  const pushed = pinch({ k: 2, x: -10, y: -10 }, size, [p(80, 90), p(120, 90)], [p(280, 290), p(320, 290)])
  expect(pushed).toEqual({ k: 2, x: 0, y: 0 })
})

it('al girar el teléfono el cuadro no se queda fuera de la vista', () => {
  expect(inside({ k: 2, x: -800, y: -100 }, size)).toEqual({ k: 2, x: -340, y: -100 })
})

it('tiene un máximo', () => {
  expect(pinch(FIT, size, [p(100, 90), p(101, 90)], [p(0, 90), p(300, 90)]).k).toBe(8)
})

it('un toque con zoom cae en el punto que se ve debajo del dedo', () => {
  expect(toFrame({ k: 2, x: -340, y: 0 }, size, p(170, 95))).toEqual({ x: 0.75, y: 0.25 })
})

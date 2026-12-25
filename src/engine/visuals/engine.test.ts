import type * as THREE from 'three'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { Renderer } from '@/engine/renderer/gl1'
import { resolveParams, VISUALS } from './meta'
import { VisualEngine } from './engine'

/** Stands in for the GPU and counts what is compiled. */
function fakeRenderer() {
  let finish: () => void = () => undefined
  const gpu = { compiled: 0, slow: false, finish: () => finish() }
  const noop = () => undefined
  const renderer: Renderer = {
    debug: { onShaderError: null },
    setSize: noop, setRenderTarget: noop, setViewport: noop, setScissor: noop, setScissorTest: noop, setClearColor: noop, clear: noop, render: noop,
    compileAsync: () => { gpu.compiled++; return gpu.slow ? new Promise<void>((r) => { finish = r }) : Promise.resolve() },
  }
  return { gpu, renderer }
}

const flat = VISUALS.filter((v) => v.category !== 'ascii').map((v) => v.id)
const draw = (e: VisualEngine, id: string, size = { width: 960, height: 540 }) => e.render(id, resolveParams(id), 0.03, [0, 0, 0], size)

beforeEach(() => { vi.useFakeTimers() })
afterEach(() => { vi.useRealTimers() })

it('ocho visuales en pantalla a la vez no se destruyen entre ellos', async () => {
  const { gpu, renderer } = fakeRenderer()
  const engine = new VisualEngine(renderer)
  const ids = flat.slice(0, 8)
  engine.active = new Set(ids)
  await Promise.all(ids.map((id) => engine.ensure(id)))
  for (let frame = 0; frame < 30; frame++) {
    ids.forEach((id) => draw(engine, id))
    await vi.advanceTimersByTimeAsync(33)
  }
  expect(ids.filter((id) => !engine.isReady(id))).toEqual([])
  expect(gpu.compiled).toBe(8)
})

it('volver a un visual ya usado no lo compila otra vez', async () => {
  const { gpu, renderer } = fakeRenderer()
  const engine = new VisualEngine(renderer)
  for (const id of [...flat.slice(0, 8), flat[0]!]) { engine.active = new Set([id]); await engine.ensure(id); draw(engine, id); await vi.advanceTimersByTimeAsync(60_000); engine.prune() }
  expect(gpu.compiled).toBe(8)
})

it('un visual no está listo hasta que la gráfica termina de compilarlo', async () => {
  const { gpu, renderer } = fakeRenderer()
  gpu.slow = true
  const engine = new VisualEngine(renderer)
  const ready = engine.ensure('aurora')
  await vi.dynamicImportSettled()
  await vi.advanceTimersByTimeAsync(100)
  expect(engine.isReady('aurora')).toBe(false)
  gpu.finish()
  await ready
  expect(engine.isReady('aurora')).toBe(true)
})

it('preparar los siguientes los deja compilados, uno a uno', async () => {
  const { gpu, renderer } = fakeRenderer()
  const engine = new VisualEngine(renderer)
  const pool = [flat[0]!, 'media:foto', flat[1]!]
  await engine.warmNext(pool)
  expect(gpu.compiled).toBe(1)
  await engine.warmNext(pool)
  await engine.warmNext(pool)
  expect(gpu.compiled).toBe(2)
  await engine.ensure(flat[1]!)
  expect(gpu.compiled).toBe(2)
})

it('cada visual se dibuja al tamaño que se le pide', async () => {
  const engine = new VisualEngine(fakeRenderer().renderer)
  await engine.ensure('aurora')
  const texture = draw(engine, 'aurora', { width: 200, height: 100 }) as THREE.Texture<{ width: number; height: number }>
  expect([texture.image.width, texture.image.height]).toEqual([200, 100])
})

it('una foto que llega mientras compila su respaldo se vuelve a cargar, y no deja la pared en negro', async () => {
  const { gpu, renderer } = fakeRenderer()
  gpu.slow = true
  const engine = new VisualEngine(renderer)
  engine.active = new Set(['media:foto'])
  void engine.ensure('media:foto')
  await vi.dynamicImportSettled()
  await vi.advanceTimersByTimeAsync(100)
  void engine.retry('media:foto')
  for (let frame = 0; frame < 5; frame++) { draw(engine, 'media:foto'); await vi.advanceTimersByTimeAsync(33) }
  gpu.slow = false
  gpu.finish()
  await vi.advanceTimersByTimeAsync(0)
  for (let frame = 0; frame < 5; frame++) { draw(engine, 'media:foto'); await vi.dynamicImportSettled(); await vi.advanceTimersByTimeAsync(33) }
  expect(gpu.compiled).toBe(2)
  expect(engine.isReady('media:foto')).toBe(true)
  expect(draw(engine, 'media:foto')).not.toBeNull()
})

it('tras perder la gráfica, los visuales que no están en la pared se compilan otra vez por adelantado', async () => {
  const { gpu, renderer } = fakeRenderer()
  const engine = new VisualEngine(renderer)
  const pool = flat.slice(0, 2)
  engine.active = new Set([pool[0]!])
  await engine.ensure(pool[0]!)
  await engine.warmNext(pool)
  engine.recover()
  expect(engine.isReady(pool[0]!)).toBe(true)
  await engine.warmNext(pool)
  expect(gpu.compiled).toBe(3)
})

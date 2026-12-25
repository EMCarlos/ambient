import * as THREE from 'three'
import type { Renderer } from '@/engine/renderer/gl1'
import { isMediaId } from './meta'
import type { FrameInputs } from './pass'
import { fallbackFactory, loadVisualFactory } from './registry'
import type { VisualInstance } from './runtime'
import type { VisualParams } from './types'

/** What a visual on screen needs besides its shaders. */
interface Entry {
  target: THREE.WebGLRenderTarget
  time: number
  lastUsed: number
}

export interface PixelSize { width: number; height: number }

const MAX_ENTRIES = 5
const IDLE_EVICT_MS = 20_000

/**
 * Owns visual instances, their render targets and per-visual clocks. Loads lazily and degrades to a fallback shader.
 * Targets are freed when idle because they fill the GPU's memory. Compiled shaders are small and slow to make, so they stay.
 */
export class VisualEngine {
  /** Visuals on screen now. They are never freed, however many there are. */
  active: ReadonlySet<string> = new Set()
  private instances = new Map<string, VisualInstance>()
  private entries = new Map<string, Entry>()
  private loading = new Map<string, Promise<void>>()
  private failed = new Set<string>()
  private currentId: string | null = null

  constructor(private readonly renderer: Renderer, private readonly onFailure: (id: string) => void = () => undefined) {
    this.renderer.debug.onShaderError = (gl, program, vs, fs) => {
      if (import.meta.env.DEV) { const msg = `[shader] ${this.currentId} ${gl.getShaderInfoLog(fs)} ${gl.getShaderInfoLog(vs)} ${gl.getProgramInfoLog(program)}`; console.error(msg); ;(window as unknown as { __shaderErr?: string }).__shaderErr = msg }
      if (this.currentId) this.handleBrokenShader(this.currentId)
    }
  }

  isReady(id: string) { return this.entries.has(id) && this.instances.has(id) }

  async ensure(id: string): Promise<void> {
    if (this.isReady(id)) return
    await this.load(id)
    // `retry` may have thrown the instance away meanwhile. The next frame asks again.
    if (this.entries.has(id) || !this.instances.has(id)) return
    this.entries.set(id, { target: this.makeTarget(), time: 0, lastUsed: performance.now() })
    this.evict()
  }

  private load(id: string): Promise<void> {
    if (this.instances.has(id)) return Promise.resolve()
    const pending = this.loading.get(id)
    if (pending) return pending
    const p = (async () => {
      let instance: VisualInstance
      try {
        const factory = this.failed.has(id) ? fallbackFactory() : await loadVisualFactory(id)
        instance = await factory()
      } catch {
        this.failed.add(id)
        this.onFailure(id)
        instance = await fallbackFactory()()
      }
      await instance.prepare(this.renderer)
      this.instances.set(id, instance)
    })().finally(() => this.loading.delete(id))
    this.loading.set(id, p)
    return p
  }

  /** Compiles the first visual of `pool` that is not ready, so choosing it later does not wait. */
  async warmNext(pool: readonly string[]) {
    if (this.loading.size) return
    const id = pool.find((x) => !isMediaId(x) && !this.instances.has(x))
    if (id) await this.load(id)
  }

  /** Drops the fallback of a visual that failed, so the next frame loads it again. */
  async retry(id: string) {
    await this.loading.get(id)
    if (!this.failed.delete(id)) return
    this.release(id)
    this.discard(id)
  }

  /** Renders a visual and returns its texture, or null while it is still loading. */
  render(id: string, params: VisualParams, dt: number, audio: [number, number, number], size: PixelSize): THREE.Texture | null {
    const e = this.entries.get(id)
    const instance = this.instances.get(id)
    if (!e || !instance) { void this.ensure(id); return null }
    const width = Math.max(16, Math.round(size.width)), height = Math.max(16, Math.round(size.height))
    if (e.target.width !== width || e.target.height !== height) e.target.setSize(width, height)
    e.time += dt * params.speed
    e.lastUsed = performance.now()
    const frame: FrameInputs = { time: e.time, params, audio }
    this.currentId = id
    try {
      instance.render(this.renderer, e.target, frame, width, height)
    } catch (err) {
      if (import.meta.env.DEV) console.error('[visual]', id, err)
      if (import.meta.env.DEV) (window as unknown as { __visErr?: string }).__visErr = String(err instanceof Error ? err.stack : err)
      this.handleBrokenShader(id)
    }
    this.currentId = null
    return e.target.texture
  }

  /** Replaces a visual whose shader failed to compile with the fallback and tells the app. */
  private handleBrokenShader(id: string) {
    if (this.failed.has(id)) return
    this.failed.add(id)
    this.onFailure(id)
    this.instances.get(id)?.dispose()
    void Promise.resolve(fallbackFactory()()).then((inst) => this.instances.set(id, inst))
  }

  private makeTarget() {
    return new THREE.WebGLRenderTarget(16, 16, {
      depthBuffer: false,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
    })
  }

  private evict() {
    const idle = [...this.entries].filter(([id]) => !this.active.has(id)).sort((a, b) => a[1].lastUsed - b[1].lastUsed)
    for (const [id] of idle.slice(0, Math.max(0, this.entries.size - MAX_ENTRIES))) this.release(id)
  }

  /** Frees visuals that have been idle (called periodically). */
  prune() {
    const now = performance.now()
    for (const [id, e] of this.entries) {
      if (!this.active.has(id) && now - e.lastUsed > IDLE_EVICT_MS) this.release(id)
    }
  }

  /** After the GPU was lost. What is not on the wall loads again, so it compiles ahead of time and not during a fade. */
  recover() {
    for (const id of [...this.instances.keys()]) if (!this.active.has(id)) { this.release(id); this.discard(id) }
  }

  release(id: string) {
    this.entries.get(id)?.target.dispose()
    this.entries.delete(id)
    // A user's photo or video is the exception: its texture is large and a video keeps decoding.
    if (isMediaId(id)) this.discard(id)
  }

  private discard(id: string) {
    this.instances.get(id)?.dispose()
    this.instances.delete(id)
  }

  dispose() {
    for (const id of [...this.entries.keys()]) this.release(id)
    for (const id of [...this.instances.keys()]) this.discard(id)
  }
}

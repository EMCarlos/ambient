import * as THREE from 'three'
import type { Renderer } from '@/engine/renderer/gl1'
import type { FrameInputs } from './pass'
import { fallbackFactory, loadVisualFactory } from './registry'
import type { VisualInstance } from './runtime'
import type { VisualParams } from './types'

interface Entry {
  instance: VisualInstance
  target: THREE.WebGLRenderTarget
  time: number
  lastUsed: number
}

const MAX_ENTRIES = 5
const IDLE_EVICT_MS = 20_000

/** Owns visual instances, their render targets and per-visual clocks. Loads lazily and degrades to a fallback shader. */
export class VisualEngine {
  private entries = new Map<string, Entry>()
  private loading = new Map<string, Promise<void>>()
  private failed = new Set<string>()
  private width = 640
  private height = 360
  private currentId: string | null = null

  constructor(private readonly renderer: Renderer, private readonly onFailure: (id: string) => void = () => undefined) {
    this.renderer.debug.onShaderError = (gl, program, vs, fs) => {
      if (import.meta.env.DEV) { const msg = `[shader] ${this.currentId} ${gl.getShaderInfoLog(fs)} ${gl.getShaderInfoLog(vs)} ${gl.getProgramInfoLog(program)}`; console.error(msg); ;(window as unknown as { __shaderErr?: string }).__shaderErr = msg }
      if (this.currentId) this.handleBrokenShader(this.currentId)
    }
  }

  isReady(id: string) { return this.entries.has(id) }

  ensure(id: string): Promise<void> {
    if (this.entries.has(id)) return Promise.resolve()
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
      this.entries.set(id, { instance, target: this.makeTarget(), time: 0, lastUsed: performance.now() })
      this.evict()
    })().finally(() => this.loading.delete(id))
    this.loading.set(id, p)
    return p
  }

  /** Drops the fallback of a visual that failed, so the next frame loads it again. */
  async retry(id: string) {
    await this.loading.get(id)
    if (this.failed.delete(id)) this.release(id)
  }

  setSize(width: number, height: number) {
    const w = Math.max(16, Math.round(width))
    const h = Math.max(16, Math.round(height))
    if (w === this.width && h === this.height) return
    this.width = w
    this.height = h
    for (const e of this.entries.values()) e.target.setSize(w, h)
  }

  /** Renders a visual and returns its texture, or null while it is still loading. */
  render(id: string, params: VisualParams, dt: number, audio: [number, number, number]): THREE.Texture | null {
    const e = this.entries.get(id)
    if (!e) { void this.ensure(id); return null }
    e.time += dt * params.speed
    e.lastUsed = performance.now()
    const frame: FrameInputs = { time: e.time, params, audio }
    this.currentId = id
    try {
      e.instance.render(this.renderer, e.target, frame, this.width, this.height)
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
    const e = this.entries.get(id)
    if (e) {
      e.instance.dispose()
      void Promise.resolve(fallbackFactory()()).then((inst) => { e.instance = inst })
    }
  }

  private makeTarget() {
    return new THREE.WebGLRenderTarget(this.width, this.height, {
      depthBuffer: false,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
    })
  }

  private evict(keep: ReadonlySet<string> = new Set()) {
    const now = performance.now()
    const sorted = [...this.entries.entries()].sort((a, b) => a[1].lastUsed - b[1].lastUsed)
    for (const [id, e] of sorted) {
      const over = this.entries.size > MAX_ENTRIES
      if (keep.has(id)) continue
      if (over || now - e.lastUsed > IDLE_EVICT_MS * 3) this.release(id)
    }
  }

  /** Frees visuals not in `active` that have been idle (called periodically). */
  prune(active: ReadonlySet<string>) {
    const now = performance.now()
    for (const [id, e] of this.entries) {
      if (!active.has(id) && now - e.lastUsed > IDLE_EVICT_MS) this.release(id)
    }
  }

  release(id: string) {
    const e = this.entries.get(id)
    if (!e) return
    e.instance.dispose()
    e.target.dispose()
    this.entries.delete(id)
  }

  dispose() {
    for (const id of [...this.entries.keys()]) this.release(id)
  }
}

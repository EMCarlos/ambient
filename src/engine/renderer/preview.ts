import * as THREE from 'three'
import { BASE_PARAMS } from '@/engine/visuals/types'
import { resolveParams, isMediaId } from '@/engine/visuals/meta'
import { fallbackFactory, loadVisualFactory } from '@/engine/visuals/registry'
import type { VisualInstance } from '@/engine/visuals/runtime'
import { webglVersion } from './support'

interface Slot { id: string; canvas: HTMLCanvasElement; visible: boolean }

const W = 192
const H = 108

/** One small shared WebGL context that paints animated card previews into 2D canvases (only the visible ones). */
class PreviewHub {
  private renderer: THREE.WebGLRenderer | null = null
  private canvas: HTMLCanvasElement | null = null
  private instances = new Map<string, VisualInstance | 'loading'>()
  private slots = new Set<Slot>()
  private raf = 0
  private last = 0
  private t0 = performance.now()
  private cursor = 0
  private io: IntersectionObserver | null = null
  paused = false

  private ensureRenderer() {
    if (this.renderer || webglVersion() < 2) return
    this.canvas = document.createElement('canvas')
    this.canvas.width = W
    this.canvas.height = H
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: false, powerPreference: 'low-power' })
    this.renderer.setSize(W, H, false)
    this.io = new IntersectionObserver((entries) => {
      for (const e of entries) for (const s of this.slots) if (s.canvas === e.target) s.visible = e.isIntersecting
    })
  }

  register(canvas: HTMLCanvasElement, id: string): () => void {
    this.ensureRenderer()
    const slot: Slot = { id, canvas, visible: false }
    canvas.width = W
    canvas.height = H
    this.slots.add(slot)
    this.io?.observe(canvas)
    if (!this.raf) this.raf = requestAnimationFrame(this.loop)
    return () => {
      this.slots.delete(slot)
      this.io?.unobserve(canvas)
      if (this.slots.size === 0) { cancelAnimationFrame(this.raf); this.raf = 0 }
    }
  }

  private async load(id: string) {
    this.instances.set(id, 'loading')
    try {
      const factory = isMediaId(id) ? fallbackFactory() : await loadVisualFactory(id)
      this.instances.set(id, await factory())
    } catch {
      this.instances.set(id, await fallbackFactory()())
    }
  }

  private loop = (now: number) => {
    this.raf = requestAnimationFrame(this.loop)
    if (this.paused || document.hidden || !this.renderer || now - this.last < 66) return
    this.last = now
    const visible = [...this.slots].filter((s) => s.visible)
    if (!visible.length) return
    const time = (now - this.t0) / 1000
    const budget = Math.min(3, visible.length)
    for (let i = 0; i < budget; i++) {
      const slot = visible[(this.cursor++) % visible.length]!
      const inst = this.instances.get(slot.id)
      if (!inst) { void this.load(slot.id); continue }
      if (inst === 'loading') continue
      const params = { ...BASE_PARAMS, ...resolveParams(slot.id) }
      inst.render(this.renderer, null, { time: time * params.speed + 4, params, audio: [0, 0, 0] }, W, H)
      slot.canvas.getContext('2d')?.drawImage(this.canvas!, 0, 0, W, H)
    }
  }
}

export const previewHub = new PreviewHub()

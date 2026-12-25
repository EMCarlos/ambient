import * as THREE from 'three'
import { resolveParams } from '@/engine/visuals/meta'
import { VisualEngine } from '@/engine/visuals/engine'
import { rotationPool, useStore } from '@/store'
import { audioReactive } from '@/engine/audio/audioReactive'
import { ProjectionRenderer } from './projection'
import { RoomRenderer } from './room'
import { Gl1Renderer, type Renderer } from './gl1'
import { activeGuide } from './guide'
import { Governors, QUALITY, visualsKey } from './quality'
import { webglVersion } from './support'
import { coverCrop, ownVisual, ownVisualSizes, showsScene } from './ownVisuals'
import { boundingBox } from '@/engine/mapping/geometry'
import type { Surface } from '@/engine/mapping/types'

export type EngineViewMode = 'flat' | 'room'

/** The canvas holds the edges of the furniture, so it keeps more detail than the visuals inside them. */
const MIN_CANVAS_SCALE = 0.6
const WARM_EVERY_MS = 1500

/**
 * Singleton render loop living outside React. It reads the Zustand store directly each frame,
 * so UI changes never trigger React re-renders on the hot path.
 */
class Engine {
  readonly canvas = document.createElement('canvas')
  private renderer: Renderer | null = null
  private visuals: VisualEngine | null = null
  private projection: ProjectionRenderer | null = null
  /** Needs three.js, so it is null on WebGL 1. */
  private room: RoomRenderer | null = null
  private view: EngineViewMode = 'flat'
  private host: HTMLElement | null = null
  private ro: ResizeObserver | null = null
  private raf = 0
  private running = false
  private lost = false
  private lastFrame = 0
  private lastTick = 0
  private governors = new Governors()
  private frames = 0
  private fpsStamp = 0
  private displayId = ''
  private targetId = ''
  private fadeStart = 0
  private fadeMs = 0
  private pruneAt = 0
  private warmAt = 0
  private forceDraw = false

  constructor() {
    this.canvas.style.cssText = 'width:100%;height:100%;display:block;touch-action:none;background:#000'
    this.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault()
      this.lost = true
      useStore.getState().setEngineStatus('lost')
    })
    this.canvas.addEventListener('webglcontextrestored', () => {
      this.lost = false
      this.visuals?.recover()
      useStore.getState().setEngineStatus('ok')
      this.forceDraw = true
    })
    this.canvas.addEventListener('pointerdown', (e) => { if (this.view === 'room') this.room?.pointerDown(e.clientX) })
    this.canvas.addEventListener('pointermove', (e) => { if (this.view === 'room') this.room?.pointerMove(e.clientX, this.canvas.clientWidth) })
    for (const type of ['pointerup', 'pointercancel', 'pointerleave'] as const) this.canvas.addEventListener(type, () => this.room?.pointerUp())
  }

  /** Mounts the canvas inside `host` and starts the loop. `room` renders the 3D kitchen preview. Returns an unmount function. */
  attach(host: HTMLElement, view: EngineViewMode = 'flat'): () => void {
    this.init()
    this.host = host
    this.view = this.room ? view : 'flat'
    this.canvas.style.touchAction = this.view === 'room' ? 'pan-y' : 'none'
    host.appendChild(this.canvas)
    this.ro?.disconnect()
    this.ro = new ResizeObserver(() => { this.forceDraw = true })
    this.ro.observe(host)
    this.start()
    return () => {
      if (this.host === host) {
        this.ro?.disconnect()
        if (this.canvas.parentElement === host) host.removeChild(this.canvas)
        this.host = null
        this.stop()
      }
    }
  }

  private init() {
    if (this.renderer) return
    const store = useStore.getState()
    const version = webglVersion()
    if (!version) { store.setEngineStatus('unsupported'); return }
    try {
      if (version === 2) {
        const three = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false })
        three.autoClear = false
        three.outputColorSpace = THREE.LinearSRGBColorSpace
        this.room = new RoomRenderer(three)
        this.renderer = three
      } else this.renderer = new Gl1Renderer(this.canvas)
      this.visuals = new VisualEngine(this.renderer, (id) => useStore.getState().setToast(`El visual “${id}” no pudo compilar; se usa uno de respaldo.`))
      this.projection = new ProjectionRenderer(this.renderer)
      useStore.subscribe((s, prev) => {
        if (s.media === prev.media) return
        for (const m of s.media) if (!prev.media.includes(m)) void this.visuals?.retry(`media:${m.id}`)
      })
      store.setEngineStatus('ok')
    } catch {
      store.setEngineStatus('error')
    }
  }

  private start() {
    if (this.running || !this.renderer) return
    this.running = true
    this.lastTick = performance.now()
    this.lastFrame = 0
    this.raf = requestAnimationFrame(this.loop)
  }

  private stop() {
    this.running = false
    cancelAnimationFrame(this.raf)
  }

  private loop = (now: number) => {
    if (!this.running) return
    this.raf = requestAnimationFrame(this.loop)
    if (document.hidden || this.lost || !this.renderer || !this.visuals || !this.projection || !this.host) {
      this.lastFrame = 0
      return
    }

    const st = useStore.getState()
    const { settings } = st
    const fps = settings.lowPower || st.screen === 'receiver' ? 30 : settings.fps
    const interval = 1000 / fps
    if (!this.forceDraw && now - this.lastFrame < interval - 2) return
    const dtMs = Math.min(100, now - this.lastTick)
    const profile = st.profile
    const own = ownVisualSizes(profile)
    const { blackout } = st
    const scene = showsScene(profile)
    const keyFor = (id: string) => visualsKey(scene ? id : '', own.keys())
    const fading = scene && (this.displayId !== this.targetId || this.targetId !== profile.visualId)
    // A pause is not a slow frame and a blackout is not a fast one, so neither is measured.
    if (settings.quality === 'auto' && this.lastFrame && !blackout) this.governors.tick(keyFor(profile.visualId), fading, now - this.lastFrame, interval)
    this.lastTick = now
    this.lastFrame = now
    this.forceDraw = false

    const aspect = profile.output.width / profile.output.height
    const q = settings.quality === 'auto' ? QUALITY.medium : QUALITY[settings.quality]
    const scaleFor = (id: string) => (settings.quality === 'auto' ? this.governors.scale(keyFor(id)) : 1) * (settings.lowPower ? 0.6 : 1)
    const scale = scaleFor(profile.visualId)

    // canvas drawing buffer
    const dpr = Math.min(window.devicePixelRatio || 1, q.maxDpr) * Math.max(MIN_CANVAS_SCALE, scale)
    const cw = Math.max(2, Math.round(this.host.clientWidth * dpr))
    const ch = Math.max(2, Math.round(this.host.clientHeight * dpr))
    if (this.canvas.width !== cw || this.canvas.height !== ch) this.renderer.setSize(cw, ch, false)

    const heightAt = (s: number) => Math.max(144, Math.min(profile.output.height, Math.round(q.visualHeight * s)))

    const textures = new Map<string, THREE.Texture | null>()
    const dt = st.playing ? dtMs / 1000 : 0
    const audio = settings.audioReactive ? audioReactive.levels() : ([0, 0, 0] as [number, number, number])
    const inScene = (id: string) => scene && (id === this.displayId || id === this.targetId)
    /** Part of the output a visual is drawn for. */
    const extentOf = (id: string) => (!inScene(id) && own.get(id)) || { width: 1, height: 1 }
    const renderVisual = (id: string) => {
      if (textures.has(id)) return textures.get(id)!
      const part = extentOf(id)
      // A visual on its way out keeps the scale it had settled on. At full size a heavy one would freeze the fade.
      const vh = heightAt(id === this.displayId ? scaleFor(id) : scale)
      const size = { width: vh * aspect * part.width, height: vh * part.height }
      const tex = this.visuals!.render(id, resolveParams(id, profile.visualParams[id]), dt, audio, size)
      textures.set(id, tex)
      return tex
    }

    // crossfade bookkeeping
    if (this.targetId !== profile.visualId) {
      // Another choice in the middle of a fade starts from the picture that was seen the most.
      if (this.fadeStart && (now - this.fadeStart) * 2 > this.fadeMs) this.displayId = this.targetId
      this.fadeStart = 0
      this.targetId = profile.visualId
    }
    if (!this.displayId) this.displayId = this.targetId
    let mix = 0
    if (!blackout) {
      if (this.targetId !== this.displayId) {
        void this.visuals.ensure(this.targetId)
        if (this.visuals.isReady(this.targetId)) {
          if (this.fadeStart === 0) { this.fadeStart = now; this.fadeMs = Math.max(1, profile.playback.crossfadeSec * 1000) }
          mix = Math.min(1, (now - this.fadeStart) / this.fadeMs)
          if (mix >= 1) { this.displayId = this.targetId; this.fadeStart = 0; mix = 0 }
        }
      } else {
        this.fadeStart = 0
      }
    }

    const active = new Set<string>([this.displayId, this.targetId, ...own.keys()])
    this.visuals.active = active

    if (!blackout) {
      void this.visuals.ensure(this.displayId)
      for (const id of active) if (inScene(id) || own.has(id)) renderVisual(id)
      if (this.visuals.isReady(this.targetId)) this.canvas.dataset.visual = this.targetId
      if (now > this.pruneAt) { this.visuals.prune(); this.pruneAt = now + 5000 }
      // The projector has time between visuals and its GPU is slow to compile them.
      if (st.screen === 'receiver' && now > this.warmAt) { void this.visuals.warmNext(rotationPool(st)); this.warmAt = now + WARM_EVERY_MS }
    }

    const texFor = (s: Surface) => {
      const id = ownVisual(profile, s)
      if (id) {
        const t = textures.get(id) ?? null
        return { a: t, b: t, mix: 0, crop: coverCrop(extentOf(id), boundingBox(s.vertices)) }
      }
      return { a: textures.get(this.displayId) ?? null, b: textures.get(this.targetId) ?? null, mix, crop: null }
    }

    const room = this.view === 'room' ? this.room : null
    if (room) room.sync(profile.surfaces, aspect)
    this.projection.render(
      {
        surfaces: profile.surfaces,
        aspect,
        grade: profile.grade,
        texFor,
        ...activeGuide(st),
        blackout,
      },
      room ? room.target.width : this.canvas.width,
      room ? room.target.height : this.canvas.height,
      room?.target ?? null,
    )
    if (room) room.render(this.canvas.width, this.canvas.height, now / 1000, !blackout)

    this.frames++
    if (now - this.fpsStamp >= 500) {
      const value = Math.round((this.frames * 1000) / (now - this.fpsStamp))
      if (this.fpsStamp !== 0 && value !== useStore.getState().fps) useStore.getState().setFps(value)
      this.frames = 0
      this.fpsStamp = now
    }
  }
}

export const engine = new Engine()

if (import.meta.env.DEV) (window as unknown as { __engine: Engine }).__engine = engine
if (import.meta.env.DEV) (window as unknown as { __THREE: typeof THREE }).__THREE = THREE

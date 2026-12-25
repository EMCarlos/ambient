import { useRef, useState } from 'react'
import { boundingBox } from '@/engine/mapping/geometry'
import { hitSurface, hitVertex } from '@/engine/mapping/hitTest'
import { snapToGrid, snapToVertices } from '@/engine/mapping/snap'
import type { Surface, Vec2 } from '@/engine/mapping/types'
import { useStore } from '@/store'
import { EngineView } from '@/ui/EngineView'
import { WallPicture, type OpenPhoto } from './WallPicture'
import { ZoomStage, type StageHandlers } from './ZoomStage'

type Drag =
  | { kind: 'point'; index: number; offset: Vec2; before: Vec2[] }
  | { kind: 'vertex'; id: string; index: number; offset: Vec2; moved: boolean }
  | { kind: 'surface'; id: string; last: Vec2; moved: boolean }

const HIT_RADIUS = 0.05
/** Smaller than for finished corners, or two close corners of a small piece could not be touched. */
const POINT_RADIUS = 0.03
const SNAP_RADIUS = 0.02
const pct = (n: number) => `${n * 100}%`
const minus = (a: Vec2, b: Vec2): Vec2 => ({ x: a.x - b.x, y: a.y - b.y })
const plus = (a: Vec2, b: Vec2): Vec2 => ({ x: a.x + b.x, y: a.y + b.y })
const outline = (points: readonly Vec2[]) => points.map((v) => `${v.x},${v.y}`).join(' ')

function snap(p: Vec2, skip: string | null, radius: number): Vec2 {
  const { settings, profile } = useStore.getState()
  const q = settings.snapVertices ? snapToVertices(p, profile.surfaces, skip, radius) : p
  return settings.snapGrid && q === p ? snapToGrid(p, settings.gridStep) : q
}

/** The projector's picture on the phone. Surfaces are drawn, picked and adjusted on it by touch. */
export function MappingStage({ photo = null, black = false, onDrawn }: { photo?: OpenPhoto | null; /** Nothing behind the surfaces, not even the demo kitchen. */ black?: boolean; onDrawn?: () => void }) {
  const drag = useRef<Drag | null>(null)
  /** Selection before the finger went down. The first finger of a zoom also picks what it touches. */
  const picked = useRef<[string | null, number | null]>([null, null])
  const [covered, setCovered] = useState<Vec2 | null>(null)
  const surfaces = useStore((s) => s.profile.surfaces)
  const output = useStore((s) => s.profile.output)
  const selectedId = useStore((s) => s.selectedSurfaceId)
  const vertex = useStore((s) => s.selectedVertex)
  const draft = useStore((s) => s.draft)
  const edit = useStore((s) => s.studioMode === 'edit')
  const ids = useStore((s) => s.calibration.ids)
  const st = useStore.getState
  const aspect = output.width / output.height
  const selected = surfaces.find((s) => s.id === selectedId)

  const touchDraft = (p: Vec2, k: number) => {
    const points = st().draft!.points
    const near = points.map((v) => Math.hypot((v.x - p.x) * aspect, v.y - p.y))
    const closest = near.indexOf(Math.min(...near))
    const full = st().draft!.kind === 'quad' && points.length === 4
    const grab = closest >= 0 && (near[closest]! < POINT_RADIUS / k || full)
    const index = grab ? closest : points.length
    const at = grab ? points[closest]! : snap(p, null, SNAP_RADIUS / k)
    drag.current = { kind: 'point', index, offset: minus(at, p), before: points }
    if (!grab) st().setDraftPoints([...points, at])
    setCovered(at)
  }

  const onDown: StageHandlers['onDown'] = (p, k) => {
    if (!edit) return
    if (st().draft) { touchDraft(p, k); return }
    const { profile, selectedSurfaceId, selectedVertex, select } = st()
    picked.current = [selectedSurfaceId, selectedVertex]
    const own = profile.surfaces.filter((s) => s.id === selectedSurfaceId)
    const hit = hitVertex(p, own, (HIT_RADIUS * 1.4) / k, aspect) ?? hitVertex(p, profile.surfaces, HIT_RADIUS / k, aspect)
    if (hit) {
      const at = profile.surfaces.find((s) => s.id === hit.surfaceId)!.vertices[hit.index]!
      select(hit.surfaceId, hit.index)
      drag.current = { kind: 'vertex', id: hit.surfaceId, index: hit.index, offset: minus(at, p), moved: false }
      setCovered(at)
      return
    }
    const body = hitSurface(p, profile.surfaces)
    select(body?.id ?? null)
    if (body) drag.current = { kind: 'surface', id: body.id, last: p, moved: false }
  }

  const onMove: StageHandlers['onMove'] = (p, k) => {
    const d = drag.current
    if (!d) return
    if (d.kind === 'point') {
      const at = snap(plus(p, d.offset), null, SNAP_RADIUS / k)
      st().setDraftPoints(Object.assign([...st().draft!.points], { [d.index]: at }))
      setCovered(st().draft!.points[d.index]!)
      return
    }
    if (!d.moved) st().beginEdit()
    d.moved = true
    if (d.kind === 'vertex') {
      const at = snap(plus(p, d.offset), d.id, SNAP_RADIUS / k)
      st().dragVertex(d.id, d.index, at)
      setCovered(st().profile.surfaces.find((s) => s.id === d.id)?.vertices[d.index] ?? null)
      return
    }
    st().dragSurface(d.id, p.x - d.last.x, p.y - d.last.y)
    d.last = p
  }

  const release = () => {
    const d = drag.current
    drag.current = null
    setCovered(null)
    return d
  }

  const onUp = () => {
    const { draft: open, finishDraft } = st()
    if (release()?.kind === 'point' && open?.kind === 'quad' && open.points.length === 4 && finishDraft()) onDrawn?.()
  }

  const onCancel = () => {
    const d = release()
    if (!edit) return
    if (st().draft) { if (d?.kind === 'point') st().setDraftPoints(d.before); return }
    if (d && d.kind !== 'point' && d.moved) st().cancelEdit()
    st().select(...picked.current)
  }

  const light = !edit ? 1 : draft ? 0 : 0.35
  return (
    <ZoomStage
      aspect={aspect}
      loupe={covered}
      onDown={onDown}
      onMove={onMove}
      onUp={onUp}
      onCancel={onCancel}
      magnified={(size) => (
        <>
          {photo && <WallPicture photo={photo} size={size} />}
          <Outlines width={2} />
        </>
      )}
    >
      {(size, k) => (
        <div data-testid="stage-overlay" className="absolute inset-0">
          <EngineView className="size-full" wall={photo ? <WallPicture photo={photo} size={size} dim={!edit} /> : black ? false : null} light={photo ? light : 1} />
          <Outlines width={1.5 / k} />
          {ids && surfaces.map((s, i) => <SurfaceTag key={s.id} surface={s} index={i + 1} k={k} />)}
          {edit && !draft && selected?.vertices.map((v, i) => <Handle key={i} at={v} k={k} on={vertex === i} testId={`handle-${i}`} />)}
          {edit && draft?.points.map((v, i) => <Handle key={i} at={v} k={k} on testId={`point-${i}`} />)}
        </div>
      )}
    </ZoomStage>
  )
}

function Outlines({ width }: { width: number }) {
  const surfaces = useStore((s) => s.profile.surfaces)
  const selectedId = useStore((s) => s.selectedSurfaceId)
  const draft = useStore((s) => s.draft)
  const edit = useStore((s) => s.studioMode === 'edit')
  const line = { vectorEffect: 'non-scaling-stroke' } as const
  return (
    <svg aria-hidden viewBox="0 0 1 1" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 size-full overflow-visible">
      {surfaces.map((s) => {
        const on = s.id === selectedId
        return (
          <polygon
            key={s.id}
            points={outline(s.vertices)}
            className={on ? 'stroke-steel' : 'stroke-text-1/45'}
            fill={on && edit ? 'color-mix(in srgb, var(--color-steel) 14%, transparent)' : 'none'}
            strokeWidth={on ? width * 1.5 : width}
            strokeDasharray={s.visible ? undefined : `${width * 3} ${width * 2}`}
            {...line}
          />
        )
      })}
      {draft && draft.points.length > 1 && (
        <polygon points={outline(draft.points)} className="stroke-steel-soft" fill="none" strokeWidth={width * 1.5} strokeDasharray={`${width * 4} ${width * 3}`} {...line} />
      )}
    </svg>
  )
}

function Handle({ at, k, on, testId }: { at: Vec2; k: number; on: boolean; testId: string }) {
  return (
    <span
      data-testid={testId}
      data-selected={on}
      className="pointer-events-none absolute grid size-9 place-items-center"
      style={{ left: pct(at.x), top: pct(at.y), transform: `translate(-50%, -50%) scale(${1 / k})` }}
    >
      <span className={`block rounded-full border-2 border-steel ${on ? 'size-5 bg-steel ring-2 ring-text-1/80' : 'size-4 bg-bg/80'}`} />
    </span>
  )
}

function SurfaceTag({ surface, index, k }: { surface: Surface; index: number; k: number }) {
  const bb = boundingBox(surface.vertices)
  return (
    <span
      className="pointer-events-none absolute rounded bg-black/70 px-1.5 py-0.5 font-mono text-[11px] text-text-1"
      style={{ left: pct((bb.minX + bb.maxX) / 2), top: pct((bb.minY + bb.maxY) / 2), transform: `translate(-50%, -50%) scale(${1 / k})` }}
    >
      {index}{surface.mask ? ' máscara' : ''}
    </span>
  )
}

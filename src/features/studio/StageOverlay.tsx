import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { boundingBox } from '@/engine/mapping/geometry'
import { hitSurface, hitVertex } from '@/engine/mapping/hitTest'
import { snapToGrid, snapToVertices } from '@/engine/mapping/snap'
import type { Surface, Vec2 } from '@/engine/mapping/types'
import { useStore } from '@/store'

type Drag = { kind: 'vertex'; id: string; index: number; offset: Vec2 } | { kind: 'surface'; id: string; last: Vec2 }

const HIT_RADIUS = 0.05
const pct = (n: number) => `${n * 100}%`

/** Touch layer over the projection frame: vertex/surface dragging, snapping, labels and a loupe. */
export function StageOverlay({ selectedVertex, onSelectVertex }: { selectedVertex: number | null; onSelectVertex: (i: number | null) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const drag = useRef<Drag | null>(null)
  const [loupe, setLoupe] = useState<{ at: Vec2; target: Vec2 } | null>(null)
  const surfaces = useStore((s) => s.profile.surfaces)
  const output = useStore((s) => s.profile.output)
  const selectedId = useStore((s) => s.selectedSurfaceId)
  const mode = useStore((s) => s.studioMode)
  const ids = useStore((s) => s.calibration.ids)
  const aspect = output.width / output.height
  const edit = mode === 'edit'

  const toNorm = (e: ReactPointerEvent): Vec2 => {
    const r = ref.current!.getBoundingClientRect()
    return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }
  }

  const snap = (p: Vec2, skip: string): Vec2 => {
    const { settings } = useStore.getState()
    let q = p
    if (settings.snapVertices) q = snapToVertices(q, useStore.getState().profile.surfaces, skip, 0.02)
    if (settings.snapGrid && q === p) q = snapToGrid(q, settings.gridStep)
    return q
  }

  const onDown = (e: ReactPointerEvent) => {
    if (!edit) return
    const st = useStore.getState()
    const p = toNorm(e)
    const sel = st.profile.surfaces.find((s) => s.id === st.selectedSurfaceId)
    const own = sel ? hitVertex(p, [sel], HIT_RADIUS * 1.4, aspect) : null
    const hit = own ?? hitVertex(p, st.profile.surfaces, HIT_RADIUS, aspect)
    ref.current!.setPointerCapture(e.pointerId)
    if (hit) {
      const s = st.profile.surfaces.find((x) => x.id === hit.surfaceId)!
      const v = s.vertices[hit.index]!
      st.select(hit.surfaceId)
      onSelectVertex(hit.index)
      st.beginEdit()
      drag.current = { kind: 'vertex', id: hit.surfaceId, index: hit.index, offset: { x: v.x - p.x, y: v.y - p.y } }
      setLoupe({ at: p, target: v })
      return
    }
    const body = hitSurface(p, st.profile.surfaces)
    onSelectVertex(null)
    if (body) {
      st.select(body.id)
      st.beginEdit()
      drag.current = { kind: 'surface', id: body.id, last: p }
    } else {
      st.select(null)
    }
  }

  const onMove = (e: ReactPointerEvent) => {
    const d = drag.current
    if (!d) return
    const st = useStore.getState()
    const p = toNorm(e)
    if (d.kind === 'vertex') {
      const to = snap({ x: p.x + d.offset.x, y: p.y + d.offset.y }, d.id)
      st.dragVertex(d.id, d.index, to)
      setLoupe({ at: p, target: to })
    } else {
      st.dragSurface(d.id, p.x - d.last.x, p.y - d.last.y)
      d.last = p
    }
  }

  const onUp = () => {
    drag.current = null
    setLoupe(null)
  }

  const selected = surfaces.find((s) => s.id === selectedId)

  return (
    <div
      ref={ref}
      data-testid="stage-overlay"
      className="absolute inset-0 z-10 select-none"
      style={{ touchAction: 'none' }}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
    >
      <svg aria-hidden viewBox="0 0 1 1" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 size-full">
        {surfaces.map((s) => (
          <polygon
            key={s.id}
            points={s.vertices.map((v) => `${v.x},${v.y}`).join(' ')}
            fill={s.id === selectedId && edit ? 'rgba(255,122,69,0.14)' : 'transparent'}
            stroke={s.id === selectedId ? '#4a7dff' : 'rgba(244,237,228,0.35)'}
            strokeWidth={s.id === selectedId ? 2 : 1}
            strokeDasharray={s.visible ? undefined : '4 3'}
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </svg>
      {ids && surfaces.map((s, i) => <SurfaceTag key={s.id} surface={s} index={i + 1} />)}
      {edit &&
        selected?.vertices.map((v, i) => (
          <span
            key={i}
            data-testid={`handle-${i}`}
            data-selected={selectedVertex === i}
            className="pointer-events-none absolute grid size-9 -translate-x-1/2 -translate-y-1/2 place-items-center"
            style={{ left: pct(v.x), top: pct(v.y) }}
          >
            <span className={`block rounded-full border-2 border-steel bg-bg/80 ${selectedVertex === i ? 'size-5 bg-steel' : 'size-4'}`} />
          </span>
        ))}
      {loupe && <Loupe at={loupe.at} target={loupe.target} surface={selected} aspect={aspect} />}
    </div>
  )
}

function SurfaceTag({ surface, index }: { surface: Surface; index: number }) {
  const bb = boundingBox(surface.vertices)
  return (
    <span
      className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded bg-black/70 px-1.5 py-0.5 font-mono text-[11px] text-text-1"
      style={{ left: pct((bb.minX + bb.maxX) / 2), top: pct((bb.minY + bb.maxY) / 2) }}
    >
      {index}{surface.mask ? ' máscara' : ''}
    </span>
  )
}

/** Magnifier shown above the finger so the vertex under it stays visible. */
function Loupe({ at, target, surface, aspect }: { at: Vec2; target: Vec2; surface: Surface | undefined; aspect: number }) {
  const zoom = 5
  const size = 96
  const flip = at.y < 0.28
  return (
    <div
      className="pointer-events-none absolute z-20 overflow-hidden rounded-full border-2 border-steel bg-bg/90"
      style={{ width: size, height: size, left: `calc(${pct(at.x)} - ${size / 2}px)`, top: `calc(${pct(at.y)} + ${flip ? 56 : -(size + 56)}px)` }}
      data-testid="loupe"
    >
      <svg aria-hidden viewBox={`${target.x - 0.1 / zoom * aspect} ${target.y - 0.1 / zoom} ${0.2 / zoom * aspect} ${0.2 / zoom}`} className="size-full">
        {surface && <polygon points={surface.vertices.map((v) => `${v.x},${v.y}`).join(' ')} fill="rgba(74,125,255,0.25)" stroke="#4a7dff" strokeWidth={0.004} />}
      </svg>
      <span className="absolute top-1/2 left-0 h-px w-full bg-text-1/60" />
      <span className="absolute top-0 left-1/2 h-full w-px bg-text-1/60" />
      <span className="absolute bottom-1 left-0 w-full text-center font-mono text-[11px] text-text-1 tabular">
        {(target.x * 100).toFixed(1)}, {(target.y * 100).toFixed(1)}
      </span>
    </div>
  )
}

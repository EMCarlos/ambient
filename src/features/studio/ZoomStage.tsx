import { Maximize } from 'lucide-react'
import { useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { clamp } from '@/engine/mapping/geometry'
import type { Vec2 } from '@/engine/mapping/types'
import { useSize } from '@/ui/useSize'
import { FIT, inside, pinch, toFrame, type Size, type View } from './zoom'

/** A finger that moves less than this is a tap. */
const TAP_PX = 4
const LOUPE_PX = 112
const LOUPE_ZOOM = 4
/** Free space between the loupe and the edge of the screen. */
const EDGE = 8
/** Border and padding of the area around the frame. The margin makes corners at the edge easy to touch. */
const INSET = 15

/** `x` and `y` are pixels from the frame's corner, before zooming. */
interface Finger extends Vec2 { onScreen: Vec2 }

export interface StageHandlers {
  /** One finger touches the frame. Points go from 0 to 1 and can fall outside. `k` is the zoom. */
  onDown: (p: Vec2, k: number) => void
  onMove: (p: Vec2, k: number) => void
  onUp: () => void
  /** The gesture became a zoom, so whatever it started has to be taken back. */
  onCancel: () => void
}

interface Props extends StageHandlers {
  aspect: number
  children: (size: Size, k: number) => ReactNode
  /** Point the finger covers, to magnify it. */
  loupe: Vec2 | null
  /** What the loupe shows, drawn for a frame of the given size. */
  magnified: (size: Size) => ReactNode
  maxHeight?: string
}

/** A frame edited with one finger and zoomed with two. */
export function ZoomStage({ aspect, children, loupe, magnified, maxHeight, onDown, onMove, onUp, onCancel }: Props) {
  const area = useRef<HTMLDivElement>(null)
  const [frame, size] = useSize<HTMLDivElement>()
  const [wanted, setView] = useState<View>(FIT)
  const view = inside(wanted, size)
  const [finger, setFinger] = useState<Finger | null>(null)
  const pointers = useRef(new Map<number, Vec2>())
  const zoom = useRef<{ view: View; from: [Vec2, Vec2] } | null>(null)
  const drag = useRef<{ id: number; start: Vec2; moved: boolean } | null>(null)

  const local = (e: PointerEvent): Finger => {
    const { left, top } = area.current!.getBoundingClientRect()
    return { x: e.clientX - left - INSET, y: e.clientY - top - INSET, onScreen: { x: e.clientX, y: e.clientY } }
  }

  const down = (e: PointerEvent) => {
    if (e.button !== 0 || pointers.current.size === 2) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const p = local(e)
    pointers.current.set(e.pointerId, p)
    if (pointers.current.size === 1) {
      drag.current = { id: e.pointerId, start: p, moved: false }
      setFinger(p)
      onDown(toFrame(view, size, p), view.k)
      return
    }
    if (drag.current) { drag.current = null; onCancel() }
    setFinger(null)
    const [a, b] = [...pointers.current.values()] as [Vec2, Vec2]
    zoom.current = { view, from: [a, b] }
  }

  const move = (e: PointerEvent) => {
    if (!pointers.current.has(e.pointerId)) return
    const p = local(e)
    pointers.current.set(e.pointerId, p)
    if (zoom.current) {
      const [a, b] = [...pointers.current.values()] as [Vec2, Vec2]
      if (b) setView(pinch(zoom.current.view, size, zoom.current.from, [a, b]))
      return
    }
    const d = drag.current
    if (d?.id !== e.pointerId) return
    if (!d.moved && Math.hypot(p.x - d.start.x, p.y - d.start.y) < TAP_PX) return
    d.moved = true
    setFinger(p)
    onMove(toFrame(view, size, p), view.k)
  }

  const up = (e: PointerEvent) => {
    if (!pointers.current.delete(e.pointerId)) return
    if (pointers.current.size < 2) zoom.current = null
    if (drag.current?.id !== e.pointerId) return
    drag.current = null
    setFinger(null)
    if (e.type === 'pointerup') onUp()
    else onCancel()
  }

  // Away from the edges in view, whose corners have to be within reach.
  const centre = toFrame(view, size, { x: size.width / 2, y: size.height / 2 })
  return (
    <div className="relative mx-auto w-full" style={maxHeight ? { maxWidth: `calc(${maxHeight} * ${aspect} + 28px)` } : undefined}>
      <div
        ref={area}
        className="overflow-hidden rounded-card border border-line bg-surface-1 p-3.5 select-none [-webkit-touch-callout:none]"
        style={{ touchAction: 'none' }}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
      >
        <div ref={frame} className="relative" style={{ aspectRatio: aspect, transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})`, transformOrigin: '0 0' }}>
          {children(size, view.k)}
        </div>
      </div>
      {view.k > 1 && (
        <button type="button" onClick={() => setView(FIT)} className={`press absolute z-10 ${centre.x > 0.5 ? 'left-3' : 'right-3'} ${centre.y > 0.5 ? 'top-3' : 'bottom-3'} flex min-h-11 items-center gap-2 rounded-full border border-line-strong bg-bg/90 px-4 text-sm font-semibold`}>
          <Maximize size={16} /> Ver todo
        </button>
      )}
      {loupe && finger && size.width > 0 && createPortal(<Loupe at={loupe} finger={finger.onScreen} size={size} k={view.k} magnified={magnified} />, document.body)}
    </div>
  )
}

/** Shows what the finger covers: above it, or to one side when there is no room. On top of the page, because a scrolling panel would cut it. */
function Loupe({ at, finger, size, k, magnified }: { at: Vec2; finger: Vec2; size: Size; k: number; magnified: Props['magnified'] }) {
  const above = finger.y - LOUPE_PX - 44
  const fits = above > EDGE
  const left = fits ? finger.x - LOUPE_PX / 2 : finger.x + (finger.x > innerWidth / 2 ? -LOUPE_PX - 52 : 52)
  const zoom = Math.max(LOUPE_ZOOM, k * 1.5)
  const big = { width: size.width * zoom, height: size.height * zoom }
  return (
    <div
      aria-hidden
      data-testid="loupe"
      className="pointer-events-none fixed z-50 overflow-hidden rounded-full border-2 border-steel bg-bg"
      style={{ width: LOUPE_PX, height: LOUPE_PX, left: clamp(left, EDGE, innerWidth - LOUPE_PX - EDGE), top: fits ? above : Math.max(EDGE, finger.y - LOUPE_PX / 2) }}
    >
      <div className="absolute" style={{ ...big, left: LOUPE_PX / 2 - 2 - at.x * big.width, top: LOUPE_PX / 2 - 2 - at.y * big.height }}>
        {magnified(big)}
      </div>
      <span className="absolute top-1/2 left-0 h-px w-full bg-text-1/70" />
      <span className="absolute top-0 left-1/2 h-full w-px bg-text-1/70" />
      <span className="absolute inset-x-0 bottom-1.5 mx-auto w-fit rounded bg-bg/75 px-1 font-mono text-[11px] text-text-1 tabular">
        {(at.x * 100).toFixed(1)}, {(at.y * 100).toFixed(1)}
      </span>
    </div>
  )
}

import { MARKS } from '@/engine/mapping/photo'
import type { Vec2 } from '@/engine/mapping/types'
import { useStore } from '@/store'

/** Help painted on the wall: marks for the photo, and what the iPhone is adjusting. Wide lines, because they are seen from across the room. */
export function WallGuide() {
  const { marks, surfaceId, corner, points } = useStore((s) => s.receivedGuide)
  const surface = useStore((s) => s.profile.surfaces.find((x) => x.id === surfaceId))
  const { width, height } = useStore((s) => s.profile.output)
  const unit = height / 100
  const at = (v: Vec2) => ({ x: v.x * width, y: v.y * height })
  const outline = (surface?.vertices ?? points).map((v) => `${v.x * width},${v.y * height}`).join(' ')
  const lit = surface ? surface.vertices.filter((_, i) => i === corner) : points
  if (!marks && !surface && !points.length) return null

  return (
    <svg aria-hidden data-testid="wall-guide" data-marks={marks} data-corners={lit.length} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid meet" className="absolute inset-0 size-full">
      {marks ? (
        <>
          {/* Grey light, so the furniture also shows in the photo of a dark room. */}
          <rect width={width} height={height} fill="#7d7d7d" />
          {MARKS.map((m, i) => <Mark key={i} at={at(m)} n={i + 1} unit={unit} />)}
        </>
      ) : (
        <>
          <polygon points={outline} fill="none" stroke="#000" strokeWidth={unit * 1.1} strokeLinejoin="round" />
          <polygon points={outline} fill="none" stroke="#fff" strokeWidth={unit * 0.6} strokeLinejoin="round" />
          {lit.map((v, i) => <Target key={i} at={at(v)} unit={unit} />)}
        </>
      )}
    </svg>
  )
}

/** The exact point is where the lines cross. */
function Target({ at: { x, y }, unit }: { at: Vec2; unit: number }) {
  const cross = `M${x - unit * 7} ${y}H${x + unit * 7}M${x} ${y - unit * 7}V${y + unit * 7}`
  return (
    <g fill="none">
      <path d={cross} stroke="#000" strokeWidth={unit * 1.1} />
      <circle cx={x} cy={y} r={unit * 4} stroke="#000" strokeWidth={unit * 1.6} />
      <circle cx={x} cy={y} r={unit * 4} stroke="#fff" strokeWidth={unit * 0.9} />
      <path d={cross} stroke="#fff" strokeWidth={unit * 0.35} />
    </g>
  )
}

function Mark({ at: { x, y }, n, unit }: { at: Vec2; n: number; unit: number }) {
  const r = unit * 6
  return (
    <g>
      <circle cx={x} cy={y} r={r * 1.35} fill="#000" />
      <circle cx={x} cy={y} r={r} fill="#fff" />
      <path d={`M${x - r} ${y}H${x + r}M${x} ${y - r}V${y + r}`} stroke="#000" strokeWidth={unit * 0.5} />
      <text x={x} y={y + (y < unit * 50 ? r * 3.2 : -r * 1.9)} textAnchor="middle" fontSize={unit * 12} fontWeight={800} fill="#fff" stroke="#000" strokeWidth={unit * 1.2} paintOrder="stroke">{n}</text>
    </g>
  )
}

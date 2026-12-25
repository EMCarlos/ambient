import type { Surface, SurfaceKind, Vec2 } from './types'

export const clamp = (v: number, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v)
export const clampPoint = (p: Vec2): Vec2 => ({ x: clamp(p.x), y: clamp(p.y) })

export function signedArea(poly: readonly Vec2[]): number {
  let a = 0
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]!
    const q = poly[(i + 1) % poly.length]!
    a += p.x * q.y - q.x * p.y
  }
  return a / 2
}

export function isConvex(poly: readonly Vec2[]): boolean {
  if (poly.length < 3) return false
  let sign = 0
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]!
    const b = poly[(i + 1) % poly.length]!
    const c = poly[(i + 2) % poly.length]!
    const cross = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x)
    if (Math.abs(cross) < 1e-12) continue
    const s = Math.sign(cross)
    if (sign === 0) sign = s
    else if (s !== sign) return false
  }
  return sign !== 0
}

/** A quad is usable for a homography when it is convex and non-degenerate. */
export function isValidQuad(q: readonly Vec2[]): boolean {
  return q.length === 4 && Math.abs(signedArea(q)) > 1e-6 && isConvex(q)
}

export function boundingBox(poly: readonly Vec2[]) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
  for (const p of poly) {
    minX = Math.min(minX, p.x); minY = Math.min(minY, p.y)
    maxX = Math.max(maxX, p.x); maxY = Math.max(maxY, p.y)
  }
  return { minX, minY, maxX, maxY, width: maxX - minX, height: maxY - minY }
}

export function pointInPolygon(p: Vec2, poly: readonly Vec2[]): boolean {
  let inside = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i]!
    const b = poly[j]!
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside
  }
  return inside
}

let counter = 0
export const newId = (prefix = 's') =>
  `${prefix}_${Date.now().toString(36)}${(counter++).toString(36)}${Math.random().toString(36).slice(2, 5)}`

export function rectVertices(cx: number, cy: number, w: number, h: number): Vec2[] {
  return [
    { x: cx - w / 2, y: cy - h / 2 },
    { x: cx + w / 2, y: cy - h / 2 },
    { x: cx + w / 2, y: cy + h / 2 },
    { x: cx - w / 2, y: cy + h / 2 },
  ]
}

export function regularPolygon(cx: number, cy: number, r: number, n = 5): Vec2[] {
  return Array.from({ length: n }, (_, i) => {
    const t = -Math.PI / 2 + (i * 2 * Math.PI) / n
    return { x: cx + Math.cos(t) * r, y: cy + Math.sin(t) * r }
  })
}

export function createSurface(kind: SurfaceKind, name: string, vertices?: Vec2[]): Surface {
  const v =
    vertices ??
    (kind === 'poly' ? regularPolygon(0.5, 0.5, 0.18, 5) : rectVertices(0.5, 0.5, 0.3, 0.3))
  return {
    id: newId('surf'),
    name,
    kind,
    vertices: v,
    visible: true,
    mask: false,
    opacity: 1,
    brightness: 1,
    saturation: 1,
    tint: '#ffffff',
    visualId: null,
  }
}

const FULL = rectVertices(0.5, 0.5, 1, 1)
/** Covers everything the projector reaches. */
/** A quad near the middle of the picture. Each `n` is a bit further, so several do not hide one another. */
export const middleQuad = (n: number) => rectVertices(0.5 + (n % 5) * 0.05, 0.5 + (n % 5) * 0.05, 0.3, 0.3)
export const fullScreen = () => createSurface('quad', 'Toda la pantalla', FULL.map((v) => ({ ...v })))
export const isFullScreen = (s: Surface) => s.vertices.length === 4 && FULL.every((c) => s.vertices.some((v) => v.x === c.x && v.y === c.y))

export function duplicateSurface(s: Surface, offset = 0.03): Surface {
  return {
    ...s,
    id: newId('surf'),
    name: `${s.name} copia`,
    vertices: s.vertices.map((p) => clampPoint({ x: p.x + offset, y: p.y + offset })),
  }
}

/** Move a single vertex keeping rect surfaces axis-aligned (rect keeps its opposite corner fixed). */
export function moveVertex(s: Surface, index: number, to: Vec2): Surface {
  const p = clampPoint(to)
  const vertices = s.vertices.map((v) => ({ ...v }))
  if (s.kind === 'rect') {
    const opp = vertices[(index + 2) % 4]!
    const [tl, tr, br, bl] = [
      { x: Math.min(p.x, opp.x), y: Math.min(p.y, opp.y) },
      { x: Math.max(p.x, opp.x), y: Math.min(p.y, opp.y) },
      { x: Math.max(p.x, opp.x), y: Math.max(p.y, opp.y) },
      { x: Math.min(p.x, opp.x), y: Math.max(p.y, opp.y) },
    ] as [Vec2, Vec2, Vec2, Vec2]
    return { ...s, vertices: [tl, tr, br, bl] }
  }
  vertices[index] = p
  return { ...s, vertices }
}

export function translateSurface(s: Surface, dx: number, dy: number): Surface {
  const bb = boundingBox(s.vertices)
  const ddx = clamp(dx, -bb.minX, 1 - bb.maxX)
  const ddy = clamp(dy, -bb.minY, 1 - bb.maxY)
  return { ...s, vertices: s.vertices.map((v) => ({ x: v.x + ddx, y: v.y + ddy })) }
}

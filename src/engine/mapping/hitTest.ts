import { pointInPolygon } from './geometry'
import type { Surface, Vec2 } from './types'

export interface VertexHit { surfaceId: string; index: number }

/** Finds the closest vertex within `radius` (normalized units). Later surfaces win ties (drawn on top). */
export function hitVertex(p: Vec2, surfaces: readonly Surface[], radius: number, aspect = 1): VertexHit | null {
  let best: VertexHit | null = null
  let bestD = radius
  for (const s of surfaces) {
    if (!s.visible) continue
    s.vertices.forEach((v, index) => {
      const d = Math.hypot((v.x - p.x) * aspect, v.y - p.y)
      if (d <= bestD) { bestD = d; best = { surfaceId: s.id, index } }
    })
  }
  return best
}

/** Topmost visible surface containing the point. */
export function hitSurface(p: Vec2, surfaces: readonly Surface[]): Surface | null {
  for (let i = surfaces.length - 1; i >= 0; i--) {
    const s = surfaces[i]!
    if (s.visible && pointInPolygon(p, s.vertices)) return s
  }
  return null
}

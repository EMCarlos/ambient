import type { Surface, Vec2 } from './types'

export function snapToGrid(p: Vec2, step: number): Vec2 {
  return { x: Math.round(p.x / step) * step, y: Math.round(p.y / step) * step }
}

/** Snaps to the nearest vertex of another surface within `radius`; otherwise returns p. */
export function snapToVertices(p: Vec2, surfaces: readonly Surface[], skipId: string | null, radius: number): Vec2 {
  let best: Vec2 | null = null
  let bestD = radius
  for (const s of surfaces) {
    if (s.id === skipId) continue
    for (const v of s.vertices) {
      const d = Math.hypot(v.x - p.x, v.y - p.y)
      if (d < bestD) { bestD = d; best = v }
    }
  }
  return best ? { ...best } : p
}

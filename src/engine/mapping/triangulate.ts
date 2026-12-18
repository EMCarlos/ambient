import { signedArea } from './geometry'
import type { Vec2 } from './types'

/** Ear-clipping triangulation. Returns index triples into the polygon. */
export function triangulate(poly: readonly Vec2[]): [number, number, number][] {
  const n = poly.length
  if (n < 3) return []
  const idx = Array.from({ length: n }, (_, i) => i)
  if (signedArea(poly) < 0) idx.reverse()
  const out: [number, number, number][] = []
  const cross = (a: Vec2, b: Vec2, c: Vec2) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)
  const inTri = (p: Vec2, a: Vec2, b: Vec2, c: Vec2) =>
    cross(a, b, p) >= 0 && cross(b, c, p) >= 0 && cross(c, a, p) >= 0
  let guard = 0
  while (idx.length > 3 && guard++ < n * n) {
    let clipped = false
    for (let i = 0; i < idx.length; i++) {
      const ia = idx[(i + idx.length - 1) % idx.length]!
      const ib = idx[i]!
      const ic = idx[(i + 1) % idx.length]!
      const a = poly[ia]!, b = poly[ib]!, c = poly[ic]!
      if (cross(a, b, c) <= 1e-12) continue
      const blocked = idx.some((k) => k !== ia && k !== ib && k !== ic && inTri(poly[k]!, a, b, c))
      if (blocked) continue
      out.push([ia, ib, ic])
      idx.splice(i, 1)
      clipped = true
      break
    }
    if (!clipped) break
  }
  if (idx.length === 3) out.push([idx[0]!, idx[1]!, idx[2]!])
  return out
}

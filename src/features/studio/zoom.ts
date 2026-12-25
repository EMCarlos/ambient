import { clamp } from '@/engine/mapping/geometry'
import type { Vec2 } from '@/engine/mapping/types'

export interface Size { width: number; height: number }
/** The frame drawn `k` times larger and moved by `x`, `y` pixels. */
export interface View { k: number; x: number; y: number }

export const FIT: View = { k: 1, x: 0, y: 0 }
const MAX_ZOOM = 8

const middle = ([a, b]: readonly [Vec2, Vec2]): Vec2 => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
const spread = ([a, b]: readonly [Vec2, Vec2]) => Math.max(1, Math.hypot(a.x - b.x, a.y - b.y))

/** The view after two fingers move, in pixels. What was between them stays between them. */
export function pinch(view: View, size: Size, from: readonly [Vec2, Vec2], to: readonly [Vec2, Vec2]): View {
  const k = clamp((view.k * spread(to)) / spread(from), 1, MAX_ZOOM)
  const start = middle(from), end = middle(to)
  const shift = (axis: 'x' | 'y') => end[axis] - ((start[axis] - view[axis]) * k) / view.k
  return inside({ k, x: shift('x'), y: shift('y') }, size)
}

/** Keeps the frame filling the stage, also after the stage changes size. */
export const inside = ({ k, x, y }: View, size: Size): View => ({ k, x: clamp(x, size.width * (1 - k), 0) || 0, y: clamp(y, size.height * (1 - k), 0) || 0 })

/** Where a pixel of the stage falls in the frame, 0 to 1 on both axes. */
export const toFrame = (view: View, size: Size, p: Vec2): Vec2 => ({
  x: (p.x - view.x) / view.k / size.width,
  y: (p.y - view.y) / view.k / size.height,
})

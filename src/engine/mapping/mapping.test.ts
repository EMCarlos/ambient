import { describe, expect, it } from 'vitest'
import { applyH, quadToSquare, squareToQuad } from './homography'
import { createSurface, isConvex, isValidQuad, moveVertex, pointInPolygon, rectVertices, translateSurface } from './geometry'
import { triangulate } from './triangulate'
import { snapToGrid, snapToVertices } from './snap'
import { hitSurface, hitVertex } from './hitTest'
import { History } from './history'
import type { Vec2 } from './types'

const quad: Vec2[] = [{ x: 0.2, y: 0.1 }, { x: 0.8, y: 0.2 }, { x: 0.7, y: 0.9 }, { x: 0.1, y: 0.8 }]

describe('homography', () => {
  it('maps unit square corners to quad corners', () => {
    const h = squareToQuad(quad)
    const corners: Vec2[] = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }]
    corners.forEach((c, i) => {
      const r = applyH(h, c)
      expect(r.x).toBeCloseTo(quad[i]!.x, 9)
      expect(r.y).toBeCloseTo(quad[i]!.y, 9)
    })
  })
  it('inverse round-trips interior points', () => {
    const inv = quadToSquare(quad)!
    const fwd = squareToQuad(quad)
    const p = applyH(fwd, { x: 0.3, y: 0.6 })
    const back = applyH(inv, p)
    expect(back.x).toBeCloseTo(0.3, 9)
    expect(back.y).toBeCloseTo(0.6, 9)
  })
  it('handles affine (parallelogram) quads', () => {
    const rect = rectVertices(0.5, 0.5, 0.4, 0.2)
    const inv = quadToSquare(rect)!
    const c = applyH(inv, { x: 0.5, y: 0.5 })
    expect(c.x).toBeCloseTo(0.5)
    expect(c.y).toBeCloseTo(0.5)
  })
  it('returns null for degenerate quads', () => {
    const flat: Vec2[] = [{ x: 0, y: 0 }, { x: 0.5, y: 0 }, { x: 1, y: 0 }, { x: 0.2, y: 0 }]
    expect(isValidQuad(flat)).toBe(false)
  })
})

describe('geometry', () => {
  it('detects convexity', () => {
    expect(isConvex(quad)).toBe(true)
    const bow: Vec2[] = [{ x: 0, y: 0 }, { x: 1, y: 1 }, { x: 1, y: 0 }, { x: 0, y: 1 }]
    expect(isValidQuad(bow)).toBe(false)
  })
  it('point in polygon', () => {
    expect(pointInPolygon({ x: 0.5, y: 0.5 }, quad)).toBe(true)
    expect(pointInPolygon({ x: 0.95, y: 0.95 }, quad)).toBe(false)
  })
  it('rect keeps axis alignment when dragging a vertex', () => {
    const s = createSurface('rect', 'r', rectVertices(0.5, 0.5, 0.2, 0.2))
    const m = moveVertex(s, 2, { x: 0.8, y: 0.9 })
    expect(m.vertices[0]).toEqual({ x: 0.4, y: 0.4 })
    expect(m.vertices[2]).toEqual({ x: 0.8, y: 0.9 })
    expect(m.vertices[1]!.y).toBe(m.vertices[0]!.y)
  })
  it('clamps vertices to the frame', () => {
    const s = createSurface('quad', 'q')
    expect(moveVertex(s, 0, { x: -2, y: 5 }).vertices[0]).toEqual({ x: 0, y: 1 })
  })
  it('translate stays within frame', () => {
    const s = createSurface('quad', 'q')
    const t = translateSurface(s, 5, 5)
    expect(Math.max(...t.vertices.map((v) => v.x))).toBeLessThanOrEqual(1)
  })
})

describe('triangulate', () => {
  it('triangulates a concave L shape into n-2 triangles', () => {
    const l: Vec2[] = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 0.4 }, { x: 0.4, y: 0.4 }, { x: 0.4, y: 1 }, { x: 0, y: 1 }]
    expect(triangulate(l)).toHaveLength(4)
  })
  it('handles clockwise winding', () => {
    expect(triangulate([...quad].reverse())).toHaveLength(2)
  })
})

describe('snap / hit test', () => {
  it('snaps to grid', () => {
    expect(snapToGrid({ x: 0.234, y: 0.76 }, 0.05)).toEqual({ x: expect.closeTo(0.25), y: expect.closeTo(0.75) })
  })
  it('snaps to other surface vertices', () => {
    const a = createSurface('quad', 'a', quad)
    const p = snapToVertices({ x: 0.205, y: 0.105 }, [a], null, 0.02)
    expect(p).toEqual(quad[0])
    expect(snapToVertices({ x: 0.205, y: 0.105 }, [a], a.id, 0.02)).toEqual({ x: 0.205, y: 0.105 })
  })
  it('finds vertices and topmost surface', () => {
    const a = createSurface('quad', 'a', quad)
    const b = createSurface('quad', 'b', quad)
    expect(hitVertex({ x: 0.21, y: 0.1 }, [a, b], 0.05)?.surfaceId).toBe(b.id)
    expect(hitSurface({ x: 0.5, y: 0.5 }, [a, b])?.id).toBe(b.id)
    expect(hitVertex({ x: 0.5, y: 0.5 }, [a, b], 0.05)).toBeNull()
  })
})

describe('history', () => {
  it('undo/redo with limit', () => {
    const h = new History<number>(3)
    ;[1, 2, 3, 4].forEach((n) => h.push(n))
    expect(h.undo(5)).toBe(4)
    expect(h.redo(4)).toBe(5)
    h.push(9)
    expect(h.canRedo).toBe(false)
  })
  it('cancelar un cambio no toca lo que se podía rehacer', () => {
    const h = new History<number>()
    h.push(1)
    h.undo(2)
    h.push(1)
    expect(h.cancel()).toBe(1)
    expect(h.canUndo).toBe(false)
    expect(h.redo(1)).toBe(2)
  })
})

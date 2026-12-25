import { boundingBox, isValidQuad, rectVertices, signedArea } from './geometry'
import { quadToSquare, squareToQuad } from './homography'
import type { Mat3, Vec2 } from './types'

/** Where the projector draws the four numbered marks, in output space: TL, TR, BR, BL. */
export const MARKS: readonly Vec2[] = rectVertices(0.5, 0.5, 0.76, 0.76)

interface Size { width: number; height: number }

const multiply = (a: Mat3, b: Mat3) =>
  [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => a[r * 3]! * b[c]! + a[r * 3 + 1]! * b[3 + c]! + a[r * 3 + 2]! * b[6 + c]!)) as Mat3

/**
 * Maps the photo to what the projector shows, given where each mark is in the photo (0 to 1 on both axes).
 * Exact on the plane of the marks. Null when they cross, line up or are mirrored, which no camera can see.
 */
export function photoToOutput(pins: readonly Vec2[]): Mat3 | null {
  if (!isValidQuad(pins) || signedArea(pins) < 0) return null
  const toSquare = quadToSquare(pins)
  return toSquare && multiply(squareToQuad(MARKS), toSquare)
}

/** `transform` that straightens a photo of `photo` CSS pixels inside a frame of `frame`, from its top left corner. */
export function cssMatrix(h: Mat3, photo: Size, frame: Size): string {
  const x = (row: number, k: number) => (h[row]! * k) / photo.width
  const y = (row: number, k: number) => (h[row + 1]! * k) / photo.height
  const { width: w, height: t } = frame
  const cells = [x(0, w), x(3, t), 0, x(6, 1), y(0, w), y(3, t), 0, y(6, 1), 0, 0, 1, 0, h[2] * w, h[5] * t, 0, h[8]]
  return `matrix3d(${cells.join(',')})`
}

/** Sorts four corners touched in any order into TL, TR, BR, BL. Null when they do not make a usable quad. */
export function orderCorners(points: readonly Vec2[]): Vec2[] | null {
  const centre = { x: points.reduce((s, v) => s + v.x, 0) / 4, y: points.reduce((s, v) => s + v.y, 0) / 4 }
  const around = [...points].sort((a, b) => Math.atan2(a.y - centre.y, a.x - centre.x) - Math.atan2(b.y - centre.y, b.x - centre.x))
  // Two corners in one place, or three in a line, pass as convex but have no perspective to undo.
  if (!isValidQuad(around) || !quadToSquare(around)) return null
  const { minX, minY, maxX, maxY } = boundingBox(around)
  const box = [{ x: minX, y: minY }, { x: maxX, y: minY }, { x: maxX, y: maxY }, { x: minX, y: maxY }]
  const starting = (i: number) => around.map((_, k) => around[(k + i) % 4]!)
  const distance = (quad: Vec2[]) => quad.reduce((s, v, i) => s + (v.x - box[i]!.x) ** 2 + (v.y - box[i]!.y) ** 2, 0)
  return [0, 1, 2, 3].map(starting).sort((a, b) => distance(a) - distance(b))[0]!
}

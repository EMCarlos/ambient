import { applyH, squareToQuad } from '../src/engine/mapping/homography'
import { MARKS } from '../src/engine/mapping/photo'
import type { Vec2 } from '../src/engine/mapping/types'

/** What a phone held to one side of the wall sees: output space to photo space, both 0 to 1. */
const camera = squareToQuad([{ x: 0.2, y: 0.28 }, { x: 0.86, y: 0.2 }, { x: 0.9, y: 0.78 }, { x: 0.14, y: 0.66 }])

export const DOOR: Vec2[] = [{ x: 0.3, y: 0.25 }, { x: 0.6, y: 0.25 }, { x: 0.6, y: 0.8 }, { x: 0.3, y: 0.8 }]
/** Where each mark ended up in the photo. */
export const PINS = MARKS.map((m) => applyH(camera, m))

/** Photo of a grey wall with a magenta door, taken at an angle, with the four marks on it. */
export function wallPhoto(width = 1200, height = 900) {
  const at = (v: Vec2) => { const p = applyH(camera, v); return `${p.x * width},${p.y * height}` }
  const marks = PINS.map((p, i) => `<g transform="translate(${p.x * width} ${p.y * height})"><circle r="22"/><circle r="16" fill="#fff"/><path d="M-16 0H16M0 -16V16" stroke="#000" stroke-width="2"/><text y="${i < 2 ? 52 : -30}" font-size="34" font-family="sans-serif" text-anchor="middle" fill="#fff">${i + 1}</text></g>`)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="#5a5148"/><polygon points="${[{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }].map(at).join(' ')}" fill="#7d7d7d"/><polygon points="${DOOR.map(at).join(' ')}" fill="#ff00ff"/>${marks.join('')}</svg>`
  return { name: 'pared.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(svg) }
}

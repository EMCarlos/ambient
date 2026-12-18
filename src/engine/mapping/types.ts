export interface Vec2 {
  x: number
  y: number
}

export type SurfaceKind = 'rect' | 'quad' | 'poly'

export interface Surface {
  id: string
  name: string
  kind: SurfaceKind
  /** Normalized [0,1] coordinates inside the output frame. rect/quad order: TL, TR, BR, BL. */
  vertices: Vec2[]
  visible: boolean
  /** When true the surface paints black over other surfaces instead of content. */
  mask: boolean
  opacity: number
  brightness: number
  saturation: number
  /** Tint multiplier as #rrggbb. */
  tint: string
  /** Visual assigned in independent mode; null falls back to the profile visual. */
  visualId: string | null
}

/** Row-major 3x3 matrix. */
export type Mat3 = [number, number, number, number, number, number, number, number, number]

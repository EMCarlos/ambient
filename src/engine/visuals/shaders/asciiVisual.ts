import * as THREE from 'three'
import { buildFragment, PRELUDE } from '../prelude'
import { Pass, type FrameInputs } from '../pass'
import type { VisualFactory, VisualInstance } from '../runtime'

/** Pass 2: quantizes the field into glyph cells (denser glyph = brighter cell) with a soft glow. */
const ASCII_BODY = /* glsl */ `
uniform sampler2D uField;
uniform sampler2D uGlyphs;
uniform vec2 uGrid;
uniform float uGlyphCount;

vec3 render(vec2 p, float t) {
  vec2 g = vUv * uGrid;
  vec2 cell = floor(g);
  vec2 f = fract(g);
  vec2 cuv = (cell + 0.5) / uGrid;
  vec4 fd = texture(uField, cuv);
  float lum = fd.a;

  vec3 glow = vec3(0.0);
  for (int i = 0; i < 8; i++) {
    float a = float(i) * TAU / 8.0;
    vec2 o = vec2(cos(a), sin(a)) * 3.5 / uGrid;
    vec4 s = texture(uField, cuv + o);
    glow += s.rgb * s.a;
  }
  glow /= 8.0;

  float shimmer = hash21(cell + floor(t * 5.0));
  float gi = floor(lum * (uGlyphCount - 1.0) + 0.5 + step(0.86, shimmer) * step(0.15, lum));
  gi = clamp(gi, 0.0, uGlyphCount - 1.0);
  float ink = texture(uGlyphs, vec2((gi + f.x) / uGlyphCount, f.y)).r;
  vec3 c = fd.rgb * ink * (0.5 + 0.9 * lum) * 1.6;

  if (lum < 0.05) {
    float dust = step(0.965, hash21(cell + 3.0));
    float dInk = texture(uGlyphs, vec2((1.0 + f.x) / uGlyphCount, f.y)).r;
    c += vec3(0.45, 0.2, 0.55) * dust * dInk * 0.45;
    float ff = step(0.9965, hash21(vec2(cell.x, cell.y + floor(t * 1.5))));
    c += vec3(1.0, 0.8, 0.4) * ff * dInk * 0.8;
  }
  c += glow * 0.55 * uIntensity;
  return c;
}`

const CELL_ASPECT = 0.55
const CANDIDATES = ' .\'`:;,-~"!/\\|()[]{}<>?+=*^_itfjrxnuvczlIJYUXLCQOZmwqpdbkhao#MW&8%B@$'

/** Builds a density-sorted glyph strip with Canvas2D so the ramp always matches the platform font. */
function buildGlyphAtlas(count: number, cell = 32): THREE.Texture {
  const cw = Math.round(cell * CELL_ASPECT)
  const c = document.createElement('canvas')
  c.width = cw
  c.height = cell
  const x = c.getContext('2d', { willReadFrequently: true })!
  const font = `bold ${Math.round(cell * 0.92)}px Menlo, Consolas, "DejaVu Sans Mono", monospace`
  const scored = [...CANDIDATES].map((ch) => {
    x.clearRect(0, 0, cw, cell)
    x.font = font
    x.textBaseline = 'middle'
    x.textAlign = 'center'
    x.fillStyle = '#fff'
    x.fillText(ch, cw / 2, cell / 2)
    const d = x.getImageData(0, 0, cw, cell).data
    let ink = 0
    for (let i = 3; i < d.length; i += 4) ink += d[i]!
    return { ch, ink }
  })
  scored.sort((a, b) => a.ink - b.ink)
  const picks: string[] = []
  for (let i = 0; i < count; i++) {
    const idx = Math.round((i / (count - 1)) * (scored.length - 1))
    picks.push(scored[idx]!.ch)
  }
  picks[0] = ' '
  const atlas = document.createElement('canvas')
  atlas.width = cw * count
  atlas.height = cell
  const ax = atlas.getContext('2d')!
  ax.font = font
  ax.textBaseline = 'middle'
  ax.textAlign = 'center'
  ax.fillStyle = '#fff'
  picks.forEach((ch, i) => ax.fillText(ch, i * cw + cw / 2, cell / 2))
  const tex = new THREE.CanvasTexture(atlas)
  tex.minFilter = THREE.LinearFilter
  tex.magFilter = THREE.LinearFilter
  tex.generateMipmaps = false
  tex.colorSpace = THREE.NoColorSpace
  return tex
}

const GLYPHS = 14
const MIN_LETTER_PX = 3

/** Builds a two-pass ASCII visual: `fieldSource` paints rgb+luminance at cell resolution, then glyphs quantize it. */
export function createAsciiFactory(fieldSource: string): VisualFactory {
  return (): VisualInstance => {
    const atlas = buildGlyphAtlas(GLYPHS)
    let field: THREE.WebGLRenderTarget | null = null
    let fieldSize = ''

    const fieldPass = new Pass(`${PRELUDE}\n${fieldSource}`, { uAspect: { value: 1.78 }, uWind: { value: 1 } })
    const asciiPass = new Pass(buildFragment(ASCII_BODY), {
      uField: { value: null },
      uGlyphs: { value: atlas },
      uGrid: { value: new THREE.Vector2(100, 60) },
      uGlyphCount: { value: GLYPHS },
    })

    return {
      prepare: (renderer) => Promise.all([fieldPass.prepare(renderer), asciiPass.prepare(renderer)]),
      render(renderer, target, frame: FrameInputs, w, h) {
        const aspect = w / h
        // On a small surface the same number of rows would leave letters of a pixel or two.
        const rows = Math.max(8, Math.round(Math.min(48 + frame.params.complexity * 72, h / MIN_LETTER_PX)))
        const cols = Math.max(24, Math.round((rows * aspect) / CELL_ASPECT))
        const key = `${cols}x${rows}`
        if (key !== fieldSize) {
          field?.dispose()
          field = new THREE.WebGLRenderTarget(cols, rows, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter })
          fieldSize = key
        }
        const fld = field!
        const fu = fieldPass.material.uniforms as Record<string, THREE.IUniform>
        fu.uAspect!.value = aspect
        fu.uWind!.value = 1 + frame.params.intensity * 0.5
        fieldPass.setFrame(frame, cols, rows)
        fieldPass.render(renderer, fld)

        const au = asciiPass.material.uniforms as Record<string, THREE.IUniform>
        au.uField!.value = fld.texture
        ;(au.uGrid!.value as THREE.Vector2).set(cols, rows)
        asciiPass.setFrame(frame, w, h)
        asciiPass.render(renderer, target)
      },
      dispose() {
        field?.dispose()
        atlas.dispose()
        fieldPass.dispose()
        asciiPass.dispose()
      },
    }
  }
}

/** Declarations shared by the field passes of the ASCII visuals. */
export const FIELD_HEAD = /* glsl */ `
uniform float uAspect;
uniform float uWind;

float segDist(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
  return length(pa - ba * h);
}
`

export const FIELD_MAIN = /* glsl */ `
void main() {
  vec2 p = (vUv - 0.5) * 2.0 * vec2(uAspect, 1.0) / uScale;
  fragColor = field(p, uTime);
}
`

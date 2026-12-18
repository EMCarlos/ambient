import * as THREE from 'three'
import { buildFragment, PRELUDE } from '../prelude'
import { Pass, type FrameInputs } from '../pass'
import type { VisualFactory, VisualInstance } from '../runtime'

/** Pass 1: procedural lily bouquet written to a low-res field (rgb = color, a = luminance). */
const FIELD = /* glsl */ `
uniform float uAspect;
uniform float uWind;

const int NF = 8;
// x, y, size, start time
const vec4 FL[8] = vec4[8](
  vec4(-0.52, 0.42, 0.30, 1.4), vec4(0.55, 0.38, 0.30, 1.6), vec4(0.02, 0.70, 0.27, 1.2),
  vec4(-0.78, -0.02, 0.34, 1.0), vec4(0.78, -0.06, 0.34, 1.1), vec4(-0.02, 0.24, 0.36, 0.8),
  vec4(-0.34, -0.26, 0.32, 0.9), vec4(0.34, -0.28, 0.31, 1.3)
);

void flowerPal(int k, out vec3 deep, out vec3 mid, out vec3 tip) {
  k = k - (k / 6) * 6;
  if (k == 0) { deep = vec3(0.62, 0.80, 0.40); mid = vec3(0.96, 0.96, 0.92); tip = vec3(1.0); }
  else if (k == 1) { deep = vec3(0.92, 0.50, 0.04); mid = vec3(1.0, 0.84, 0.18); tip = vec3(1.0, 0.95, 0.6); }
  else if (k == 2) { deep = vec3(0.88, 0.30, 0.22); mid = vec3(1.0, 0.55, 0.45); tip = vec3(1.0, 0.84, 0.74); }
  else if (k == 3) { deep = vec3(0.8, 0.22, 0.02); mid = vec3(1.0, 0.48, 0.06); tip = vec3(1.0, 0.66, 0.24); }
  else if (k == 4) { deep = vec3(0.62, 0.02, 0.30); mid = vec3(0.96, 0.28, 0.55); tip = vec3(1.0, 0.86, 0.92); }
  else { deep = vec3(0.3, 0.01, 0.05); mid = vec3(0.72, 0.03, 0.1); tip = vec3(0.92, 0.22, 0.3); }
}

float segDist(vec2 p, vec2 a, vec2 b, out float h) {
  vec2 pa = p - a, ba = b - a;
  h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
  return length(pa - ba * h);
}

float easeOut(float x) { x = clamp(x, 0.0, 1.0); return 1.0 - pow(1.0 - x, 3.0); }

vec2 stemPoint(vec2 base, vec2 tip, float bulge, float s) {
  vec2 d = tip - base;
  vec2 n = normalize(vec2(-d.y, d.x));
  return base + d * s + n * bulge * sin(3.14159 * s);
}

void paint(inout vec3 col, inout float lum, vec3 c, float l) { col = c; lum = l; }

vec4 field(vec2 p, float t) {
  vec3 col = vec3(0.0);
  float lum = 0.0;
  float hgt = clamp((p.y + 1.2) / 2.4, 0.0, 1.0);
  p.x -= uWind * (0.03 * sin(t * 0.9 + p.y * 1.2) + 0.015 * sin(t * 1.7 + p.y * 2.3)) * pow(hgt, 1.5);

  vec3 stemC = vec3(0.28, 0.56, 0.26);
  // stems and leaves
  for (int i = 0; i < NF; i++) {
    vec4 f = FL[i];
    vec2 base = vec2(f.x * 0.12, -1.3);
    float grow = easeOut((t - f.w + 0.8) / 1.4);
    float bulge = 0.12 * ((i % 2 == 0) ? 1.0 : -0.7) * sign(f.x + 0.001);
    vec2 prev = base;
    float best = 1e3, bestH = 0.0;
    for (int s = 1; s <= 8; s++) {
      vec2 cur = stemPoint(base, f.xy, bulge, grow * float(s) / 8.0);
      float h;
      float d = segDist(p, prev, cur, h);
      if (d < best) { best = d; bestH = h; }
      prev = cur;
    }
    float w = 0.014;
    if (best < w) {
      float q = best / w;
      paint(col, lum, stemC * (0.7 + 0.5 * (1.0 - q)), 0.42 + 0.35 * (1.0 - q));
    }
    // two leaves per stem
    for (int k = 0; k < 2; k++) {
      float fr = 0.38 + 0.2 * float(k);
      float side = ((i + k) % 2 == 0) ? 1.0 : -1.0;
      float lg = smoothstep(fr, fr + 0.25, grow);
      if (lg <= 0.0) continue;
      vec2 a0 = stemPoint(base, f.xy, bulge, fr * grow);
      vec2 a1 = stemPoint(base, f.xy, bulge, fr * grow + 0.02);
      vec2 dir0 = normalize(a1 - a0);
      float ang = side * (0.55 + 0.2 * hash11(float(i * 7 + k)));
      vec2 dir = rot(ang) * dir0;
      float len = (0.34 - 0.06 * float(k)) * lg;
      vec2 lp = a0;
      vec2 lprev = a0;
      float lbest = 1e3, lh = 0.0, lw = 0.0;
      for (int s = 1; s <= 6; s++) {
        float u = float(s) / 6.0;
        vec2 cur = a0 + dir * len * u + vec2(0.0, -1.0) * (0.22 * len * u * u);
        float hh;
        float d = segDist(p, lprev, cur, hh);
        float u0 = float(s - 1) / 6.0;
        float hw = 0.036 * sin(3.14159 * pow(mix(u0, u, hh), 0.55));
        float nd = d / max(hw, 1e-3);
        if (nd < lbest) { lbest = nd; lh = mix(u0, u, hh); lw = hw; }
        lprev = cur;
      }
      if (lbest < 1.0) {
        float rib = smoothstep(0.0, 0.18, lbest);
        vec3 lc = mix(vec3(0.07, 0.36, 0.13), vec3(0.38, 0.76, 0.32), 0.3 + 0.6 * (1.0 - lbest));
        paint(col, lum, lc * (0.8 + 0.2 * rib), 0.35 + 0.35 * (1.0 - lbest) * rib + 0.1 * lh);
      }
    }
  }

  // flowers, back to front
  vec2 light = normalize(vec2(-0.5, 0.6));
  for (int i = 0; i < NF; i++) {
    vec4 f = FL[i];
    float swell = smoothstep(f.w + 0.6, f.w + 1.8, t);
    float bloom = smoothstep(f.w + 1.6, f.w + 4.6, t);
    float breath = 0.07 * sin(t * 0.6 + float(i) * 0.9) * smoothstep(f.w + 4.0, f.w + 6.0, t);
    float open = clamp(bloom - breath, 0.0, 1.0);
    if (swell <= 0.01) continue;
    float size = f.z * (0.35 + 0.65 * swell) * (0.55 + 0.45 * open);
    float tilt = 0.7 + 0.25 * hash11(float(i) + 3.0);
    vec2 q = (p - f.xy) / size;
    q.y /= tilt;
    float spin = 0.26 + 0.05 * sin(t * 0.5 + float(i));
    q = rot(0.0) * q;
    float r = length(q);
    if (r > 1.35) continue;
    float a = atan(q.y, q.x);
    float seg = TAU / 6.0;
    float idx = floor((a - spin) / seg + 0.5);
    vec3 deep, mid, tip;
    flowerPal(i * 5 + 1, deep, mid, tip);
    vec3 budC = vec3(0.55, 0.74, 0.36);
    float hit = 0.0;
    vec3 pc = vec3(0.0);
    float pl = 0.0;
    float bestPri = -1.0;
    for (int j = -1; j <= 1; j++) {
      float kk = idx + float(j);
      float inner = mod(kk, 2.0) < 0.5 ? 0.0 : 1.0;
      float phi = spin + kk * seg;
      float dA = a - phi;
      dA = atan(sin(dA), cos(dA));
      float along = r * cos(dA);
      float across = abs(r * sin(dA));
      float len = (inner > 0.5 ? 0.94 : 1.0) * (0.45 + 0.55 * open);
      float u = along / len;
      if (u <= 0.0 || u >= 1.0) continue;
      float wmax = (inner > 0.5 ? 0.27 : 0.21) * (0.35 + 0.65 * open) + 0.05;
      float hw = wmax * pow(sin(3.14159 * pow(u, 0.65)), 0.85);
      if (across >= hw) continue;
      float pri = inner * 2.0 + (1.0 - across / hw);
      if (pri < bestPri) continue;
      bestPri = pri;
      float v = across / hw;
      vec2 pdir = vec2(cos(phi), sin(phi));
      float lit = 0.35 + 0.65 * max(0.0, dot(pdir, -light) * 0.5 + 0.5);
      vec3 c = mix(deep, mid, smoothstep(0.0, 0.5, u));
      c = mix(c, tip, clamp((u - 0.55) * 1.8 + (v - 0.7) * 1.6, 0.0, 1.0));
      c = mix(budC, c, smoothstep(0.05, 0.5, bloom));
      float l = lit * (0.62 + 0.38 * pow(1.0 - v, 0.6));
      l *= 0.75 + 0.35 * clamp(u * 2.0, 0.0, 1.0);
      if (v < 0.1) l *= 0.65;
      float spot = step(hash21(floor(vec2(u * 14.0, v * 8.0)) + kk * 3.1 + float(i)), 0.07) * step(0.12, u) * step(u, 0.5) * step(0.4, open);
      l *= 1.0 - 0.6 * spot * float(i % 2 == 0);
      pc = c; pl = clamp(l, 0.0, 1.0);
      hit = 1.0;
    }
    if (hit > 0.0) paint(col, lum, pc, pl);
    // stamens
    float show = smoothstep(0.35, 0.85, open);
    if (show > 0.0) {
      for (int k = 0; k < 6; k++) {
        float phi = float(k) * TAU / 6.0 + 0.3;
        vec2 e = vec2(cos(phi), sin(phi)) * 0.5 * show;
        float h;
        float d = segDist(q, vec2(0.0), e, h);
        if (d < 0.025) paint(col, lum, vec3(0.78, 0.55, 0.45), 0.55);
        if (length(q - e) < 0.07) paint(col, lum, vec3(0.95, 0.42, 0.10), 0.95);
      }
    }
  }
  return vec4(col, lum);
}

void main() {
  vec2 p = (vUv - 0.5) * 2.0 * vec2(uAspect, 1.0) / uScale;
  fragColor = field(p, uTime);
}
`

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

export function createLilyFactory(): VisualFactory {
  return (): VisualInstance => {
    const atlas = buildGlyphAtlas(GLYPHS)
    let field: THREE.WebGLRenderTarget | null = null
    let fieldSize = ''

    const fieldPass = new Pass(`${PRELUDE}\n${FIELD}`, { uAspect: { value: 1.78 }, uWind: { value: 1 } })
    const asciiPass = new Pass(buildFragment(ASCII_BODY), {
      uField: { value: null },
      uGlyphs: { value: atlas },
      uGrid: { value: new THREE.Vector2(100, 60) },
      uGlyphCount: { value: GLYPHS },
    })

    return {
      render(renderer, target, frame: FrameInputs, w, h) {
        const aspect = w / h
        const rows = Math.round(48 + frame.params.complexity * 72)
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

import type { VisualFactory } from '../runtime'
import { createAsciiFactory, FIELD_HEAD, FIELD_MAIN } from './asciiVisual'

const FIELD = /* glsl */ `
${FIELD_HEAD}

void paint(inout vec3 col, inout float lum, vec3 c, float l) { col = c; lum = l; }
float ell(vec2 q, vec2 r) { return length(q / r); }

vec4 field(vec2 p, float t) {
  vec3 col = vec3(0.0);
  float lum = 0.0;

  // night sky: stars and drifting clouds
  vec2 sg = floor(p * 14.0 + vec2(t * 0.15, 0.0));
  float sh = hash21(sg);
  if (sh > 0.93) { col = vec3(0.8, 0.85, 1.0); lum = 0.25 + 0.3 * (0.5 + 0.5 * sin(t * 2.0 + sh * 60.0)); }
  float cl = fbm(vec2(p.x * 1.6 - t * 0.12, p.y * 2.4));
  if (cl > 0.62 && p.y < -0.25) { col = vec3(0.45, 0.5, 0.8); lum = 0.25 + (cl - 0.6) * 1.2; }

  float dirx = cos(t * 0.28) >= 0.0 ? 1.0 : -1.0;
  vec2 c = vec2(0.5 * sin(t * 0.28), 0.08 * sin(t * 0.7));
  vec2 q = p - c;
  q.x *= dirx;
  q /= 1.5;
  float flap = sin(t * 4.0);

  vec3 skin = vec3(0.56, 0.66, 0.84);
  vec3 skinD = vec3(0.36, 0.45, 0.66);

  // far ear, behind everything
  vec2 e1 = q - vec2(0.02, 0.08);
  e1 = rot(0.45 + 0.35 * flap) * e1;
  if (ell(e1 - vec2(-0.16, 0.12), vec2(0.2, 0.32)) < 1.0) paint(col, lum, skinD, 0.5);

  // tail and legs
  if (segDist(q, vec2(-0.3, 0.0), vec2(-0.42, -0.08 + 0.04 * sin(t * 3.0))) < 0.018) paint(col, lum, skinD, 0.5);
  if (ell(q - vec2(-0.12, -0.2), vec2(0.07, 0.09)) < 1.0) paint(col, lum, skinD, 0.55);
  if (ell(q - vec2(0.1, -0.2), vec2(0.07, 0.09)) < 1.0) paint(col, lum, skinD, 0.55);

  // body and head
  float eb = ell(q, vec2(0.34, 0.24));
  if (eb < 1.0) paint(col, lum, mix(skin, skinD, eb * 0.7), 0.82 - 0.3 * eb);
  float eh = ell(q - vec2(0.34, 0.12), vec2(0.2, 0.19));
  if (eh < 1.0) paint(col, lum, mix(skin, skinD, eh * 0.5), 0.9 - 0.25 * eh);

  // trunk
  vec2 tp = vec2(0.5, 0.06);
  float best = 1e3;
  vec2 pv = tp;
  for (int i = 1; i <= 6; i++) {
    float u = float(i) / 6.0;
    vec2 cur = tp + vec2(0.1 * sin(u * 2.4 + t * 1.5) + 0.07 * u, -0.34 * u + 0.12 * u * u);
    best = min(best, segDist(q, pv, cur));
    pv = cur;
  }
  if (best < 0.045) paint(col, lum, skin, 0.85);

  // eye and cheek
  if (length(q - vec2(0.41, 0.17)) < 0.026) paint(col, lum, vec3(0.1, 0.1, 0.2), 0.12);
  else if (length(q - vec2(0.42, 0.08)) < 0.04) paint(col, lum, vec3(1.0, 0.6, 0.7), 0.7);

  // near ear, flapping
  vec2 e2 = q - vec2(0.24, 0.16);
  e2 = rot(-0.1 - 0.5 * flap) * e2;
  float ee = ell(e2 - vec2(-0.14, 0.04), vec2(0.17, 0.3));
  if (ee < 1.0) paint(col, lum, mix(vec3(1.0, 0.7, 0.78), skin, smoothstep(0.55, 1.0, ee)), 0.95 - 0.25 * ee);

  // sparkles trailing behind
  vec2 tr = vec2(p.x - c.x + dirx * 0.55, p.y - c.y);
  vec2 sid = floor(tr * 18.0);
  if (hash21(sid + 3.0) > 0.97 && length(fract(tr * 18.0) - 0.5) < 0.3 && lum < 0.2) paint(col, lum, vec3(1.0, 0.9, 0.5), 0.6 + 0.4 * sin(t * 6.0 + sid.x));
  return vec4(col, lum);
}
${FIELD_MAIN}
`

export function createElefanteFactory(): VisualFactory {
  return createAsciiFactory(FIELD)
}

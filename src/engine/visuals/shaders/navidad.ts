import type { VisualFactory } from '../runtime'
import { createAsciiFactory, FIELD_HEAD, FIELD_MAIN } from './asciiVisual'

const FIELD = /* glsl */ `
${FIELD_HEAD}

void paint(inout vec3 col, inout float lum, vec3 c, float l) { col = c; lum = l; }

float snow(vec2 p, float t, float layer) {
  float sc = 7.0 + layer * 5.0;
  vec2 q = p * sc;
  q.y += t * (0.9 + layer * 0.7);
  q.x += sin(t * 0.7 + layer * 2.0 + q.y * 0.4) * 0.5;
  vec2 id = floor(q);
  vec2 f = fract(q) - 0.5;
  float h = hash21(id + layer * 17.0);
  vec2 o = (hash22(id + layer) - 0.5) * 0.5;
  float r = 0.12 + 0.12 * h;
  return step(0.9, h) * smoothstep(r, r * 0.4, length(f - o));
}

vec4 field(vec2 p, float t) {
  vec3 col = vec3(0.0);
  float lum = 0.0;
  p.x += uWind * 0.01 * sin(t * 0.8 + p.y * 2.0);

  float ground = -0.82 + 0.05 * sin(p.x * 2.6 + 0.6) + 0.02 * sin(p.x * 7.0);
  if (p.y < ground) paint(col, lum, vec3(0.86, 0.92, 1.0), 0.55 + 0.25 * smoothstep(ground - 0.2, ground, p.y));

  // trunk
  if (abs(p.x) < 0.045 && p.y > -0.9 && p.y < -0.62) paint(col, lum, vec3(0.45, 0.26, 0.12), 0.38);

  // tree tiers, top tier painted last
  for (int k = 3; k >= 0; k--) {
    float fk = float(k);
    float yt = 0.58 - fk * 0.27;
    float yb = yt - 0.52;
    float wb = 0.2 + fk * 0.13;
    if (p.y < yt && p.y > yb) {
      float u = (yt - p.y) / (yt - yb);
      float hw = wb * u;
      float edge = hw + 0.012 * sin(p.y * 40.0 + t);
      if (abs(p.x) < edge) {
        float shade = 0.55 + 0.3 * (1.0 - u) + 0.12 * sin(p.x * 24.0 + p.y * 9.0);
        vec3 g = mix(vec3(0.04, 0.38, 0.14), vec3(0.14, 0.7, 0.28), shade - 0.3);
        paint(col, lum, g, clamp(shade * 0.7, 0.2, 0.8));
        float gl = sin(p.x * 9.0 + p.y * 16.0 + fk * 1.7);
        if (gl > 0.93) paint(col, lum, vec3(1.0, 0.82, 0.3), 0.9);
        if (abs(p.x) > hw - 0.02 && p.y < yb + 0.3 * (1.0 - u) + 0.07) paint(col, lum, vec3(0.92, 0.97, 1.0), 0.8);
      }
    }
  }

  // ornaments
  vec2 oc = floor(p * 11.0);
  vec2 of = fract(p * 11.0) - 0.5;
  float oh = hash21(oc + 4.0);
  float treeY = 0.54 - 0.27 * floor((0.58 - p.y) / 0.27);
  float u2 = clamp((0.58 - p.y) / 0.9, 0.0, 1.0);
  bool onTree = p.y > -0.68 && p.y < 0.5 && abs(p.x) < 0.1 + 0.38 * u2 - 0.06;
  if (onTree && oh > 0.8 && length(of) < 0.3) {
    int pick = int(floor(hash21(oc + 9.0) * 4.0));
    vec3 oc3 = pick == 0 ? vec3(0.95, 0.12, 0.15) : pick == 1 ? vec3(1.0, 0.8, 0.2) : pick == 2 ? vec3(0.25, 0.5, 1.0) : vec3(1.0, 0.35, 0.8);
    float blink = 0.55 + 0.45 * sin(t * 2.4 + oh * 40.0);
    paint(col, lum, oc3, 0.55 + 0.45 * blink);
  }

  // star
  vec2 sp = p - vec2(0.0, 0.64);
  float sr = length(sp);
  float sa = atan(sp.y, sp.x);
  float starR = 0.075 * (0.55 + 0.45 * pow(abs(cos(2.5 * sa + 1.5708)), 0.6));
  float pulse = 0.85 + 0.15 * sin(t * 2.0);
  if (sr < starR) paint(col, lum, vec3(1.0, 0.9, 0.35), 1.0);
  else if (lum < 0.3) { col = vec3(1.0, 0.85, 0.35); lum = max(lum, 0.5 * exp(-sr * 9.0) * pulse); }

  // snowfall
  float s = max(max(snow(p, t, 0.0), snow(p, t, 1.0)), snow(p, t, 2.0));
  if (s > 0.2) paint(col, lum, vec3(0.9, 0.95, 1.0), 0.45 + 0.5 * s);
  return vec4(col, lum);
}
${FIELD_MAIN}
`

export function createNavidadFactory(): VisualFactory {
  return createAsciiFactory(FIELD)
}

import type { VisualFactory } from '../runtime'
import { createAsciiFactory, FIELD_HEAD, FIELD_MAIN } from './asciiVisual'

const FIELD = /* glsl */ `
${FIELD_HEAD}

vec4 field(vec2 p, float t) {
  float halfW = 0.42 + 0.03 * (1.0 - p.y);
  float vessel = step(abs(p.x), halfW) * step(abs(p.y), 0.92);
  float rim = smoothstep(halfW - 0.03, halfW, abs(p.x)) * vessel;
  vec3 col = mix(vec3(0.16, 0.04, 0.3), vec3(0.45, 0.06, 0.22), smoothstep(-0.9, 0.9, -p.y)) * vessel;
  float lum = 0.16 * vessel;

  float meta = 0.0;
  float heat = 0.0;
  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    float sp = 0.18 + 0.07 * hash11(fi + 2.0);
    float ph = fi * 1.7;
    float y = 0.62 * sin(t * sp * (uWind * 0.6 + 0.4) + ph) + 0.12 * sin(t * 0.5 + fi);
    float x = 0.14 * sin(t * (0.23 + 0.05 * fi) + ph * 2.0);
    float r = 0.075 + 0.05 * hash11(fi + 11.0);
    vec2 d = p - vec2(x, y);
    meta += r * r / (dot(d, d) + 1e-4);
  }
  // molten pool at the bottom
  float pool = 0.075 / (pow(p.y + 0.82 + 0.05 * sin(p.x * 7.0 + t), 2.0) + 0.002);
  meta += pool * step(p.y, -0.6) * 0.5;
  meta *= vessel;

  if (meta > 1.0) {
    float core = clamp((meta - 1.0) * 0.8, 0.0, 1.0);
    vec3 lava = mix(vec3(0.95, 0.16, 0.04), vec3(1.0, 0.5, 0.1), core * 0.8);
    col = lava;
    lum = 0.45 + 0.5 * core;
  } else {
    col += vec3(1.0, 0.35, 0.1) * meta * 0.5;
    lum += meta * 0.3;
  }
  col = mix(col, vec3(0.7, 0.8, 1.0), rim * 0.4);
  lum = max(lum, rim * 0.5);
  // cap and base
  if (p.y > 0.92 && p.y < 1.0 && abs(p.x) < 0.2) { col = vec3(0.8, 0.6, 0.2); lum = 0.6; }
  if (p.y < -0.92 && abs(p.x) < halfW + 0.06) { col = vec3(0.7, 0.5, 0.18); lum = 0.55; }
  return vec4(col, clamp(lum, 0.0, 1.0));
}
${FIELD_MAIN}
`

export function createLamparaFactory(): VisualFactory {
  return createAsciiFactory(FIELD)
}

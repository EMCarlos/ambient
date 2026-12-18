/** Shared GLSL used by every visual: uniforms, noise, palettes and the final grade. */
export const VERT = /* glsl */ `
in vec3 position;
out vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`

export const PRELUDE = /* glsl */ `
precision highp float;
precision highp int;
in vec2 vUv;
out vec4 fragColor;
uniform float uTime;
uniform vec2 uRes;
uniform float uBrightness;
uniform float uContrast;
uniform float uSaturation;
uniform float uScale;
uniform float uIntensity;
uniform float uComplexity;
uniform float uPalette;
uniform vec2 uDir;
uniform vec3 uAudio;

#define TAU 6.28318530718

float hash11(float p) { p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
float hash21(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
vec2 hash22(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.xx + p3.yz) * p3.zy); }

float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2(1, 0)), u.x), mix(hash21(i + vec2(0, 1)), hash21(i + vec2(1, 1)), u.x), u.y);
}

float fbm(vec2 p) {
  float s = 0.0, a = 0.5;
  mat2 r = mat2(0.8, -0.6, 0.6, 0.8);
  int oct = 3 + int(uComplexity * 3.0 + 0.5);
  for (int i = 0; i < 6; i++) {
    if (i >= oct) break;
    s += a * vnoise(p);
    p = r * p * 2.03 + 11.7;
    a *= 0.5;
  }
  return s / 0.96875;
}

vec3 cosPal(float t, vec3 a, vec3 b, vec3 c, vec3 d) { return a + b * cos(TAU * (c * t + d)); }

// 0 Brasa, 1 Oceano, 2 Aurora, 3 Neon
vec3 pal(float t) {
  int k = int(uPalette + 0.5);
  if (k == 1) return cosPal(t, vec3(0.2, 0.5, 0.6), vec3(0.2, 0.4, 0.4), vec3(1.0, 1.0, 1.0), vec3(0.55, 0.65, 0.75));
  if (k == 2) return cosPal(t, vec3(0.3, 0.6, 0.55), vec3(0.4, 0.4, 0.45), vec3(1.0, 0.8, 0.9), vec3(0.3, 0.1, 0.55));
  if (k == 3) return cosPal(t, vec3(0.5, 0.35, 0.6), vec3(0.5, 0.5, 0.5), vec3(1.0, 1.0, 1.0), vec3(0.8, 0.9, 0.0));
  return cosPal(t, vec3(0.55, 0.3, 0.25), vec3(0.45, 0.35, 0.3), vec3(1.0, 1.0, 1.0), vec3(0.0, 0.12, 0.25));
}

vec2 centered() { return (vUv - 0.5) * 2.0 * vec2(uRes.x / uRes.y, 1.0) / uScale; }
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
`

export const POST = /* glsl */ `
void main() {
  vec3 col = render(centered(), uTime);
  col *= uBrightness;
  col = max((col - 0.4) * uContrast + 0.4, 0.0);
  float l = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(vec3(l), col, uSaturation);
  fragColor = vec4(clamp(col, 0.0, 4.0), 1.0);
}
`

export function buildFragment(body: string): string {
  return `${PRELUDE}\n${body}\n${POST}`
}

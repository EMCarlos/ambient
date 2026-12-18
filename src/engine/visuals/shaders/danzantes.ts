export default /* glsl */ `
float limb(vec2 p, vec2 a, vec2 b, float w) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
  return length(pa - ba * h) - w;
}

float dancer(vec2 p, float t, float seed) {
  float ph = seed * 6.283;
  float sw = sin(t * 2.2 + ph);
  float sw2 = sin(t * 2.2 + ph + 1.7);
  float bob = 0.03 * abs(sin(t * 2.2 + ph));
  vec2 hip = vec2(0.04 * sw2, -0.12 + bob);
  vec2 chest = hip + vec2(0.06 * sw, 0.3);
  vec2 head = chest + vec2(0.03 * sw, 0.13);
  float d = length(p - head) - 0.055;
  d = min(d, limb(p, hip, chest, 0.045));
  vec2 shL = chest + vec2(-0.04, -0.03), shR = chest + vec2(0.04, -0.03);
  d = min(d, limb(p, shL, shL + vec2(-0.16, 0.12 + 0.2 * sw), 0.022));
  d = min(d, limb(p, shR, shR + vec2(0.16, 0.12 - 0.2 * sw), 0.022));
  d = min(d, limb(p, hip, hip + vec2(-0.1 - 0.08 * sw, -0.3), 0.028));
  d = min(d, limb(p, hip, hip + vec2(0.1 + 0.08 * sw2, -0.3 + 0.06 * sw), 0.028));
  return d;
}

vec3 render(vec2 p, float t) {
  vec3 bg = vec3(0.025, 0.02, 0.03) + 0.03 * fbm(p * 1.5 + t * 0.03);
  float d = 1e3;
  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    float cx = (fi - 2.0) * 0.52 * uScale + 0.06 * sin(t * 0.4 + fi);
    float cy = 0.03 * sin(t * 0.5 + fi * 2.0) - 0.05 * mod(fi, 2.0);
    float sz = 1.0 - 0.1 * mod(fi, 2.0);
    d = min(d, dancer((p - vec2(cx, cy)) / sz, t, hash11(fi + 5.0)) * sz);
  }
  float body = 1.0 - smoothstep(0.0, 0.012, d);
  float glow = exp(-max(d, 0.0) * 9.0) * 0.35;
  vec3 red = mix(vec3(0.85, 0.08, 0.06), vec3(1.0, 0.3, 0.14), 0.5 + 0.5 * sin(t * 0.7 + p.x * 2.0));
  return (bg + red * (body + glow)) * uIntensity;
}`

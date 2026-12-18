export default /* glsl */ `
vec3 render(vec2 p, float t) {
  float n = 3.0 + floor(uComplexity * 9.0);
  float a = atan(p.y, p.x) + t * 0.15 * (uDir.x + 1.2);
  float r = length(p);
  float seg = TAU / n;
  a = abs(mod(a, seg) - seg * 0.5);
  vec2 q = vec2(cos(a), sin(a)) * r;
  q += vec2(t * 0.1 * uDir.x, t * 0.1 * uDir.y);
  float f = 0.0;
  vec2 z = q * 1.6;
  for (int i = 0; i < 5; i++) {
    z = abs(z) / dot(z, z) - vec2(0.9 + 0.1 * sin(t * 0.2), 0.6);
    f += exp(-length(z) * 1.5);
  }
  float rings = 0.5 + 0.5 * sin(r * 8.0 - t * 1.2 + f * 2.0);
  vec3 c = pal(f * 0.35 + r * 0.25 + t * 0.03) * (0.35 + f * 0.6) * (0.6 + 0.6 * rings);
  c *= smoothstep(2.4, 0.3, r);
  return c * uIntensity;
}`

export default /* glsl */ `
vec3 render(vec2 p, float t) {
  float k = 1.0 + uComplexity * 2.0;
  vec2 q = p * 0.8 + uDir * t * 0.15;
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    q += (0.55 / k) * vec2(sin(q.y * 1.7 * k + t * 0.6 + fi * 1.3), cos(q.x * 1.5 * k - t * 0.5 + fi * 2.1));
  }
  float n = fbm(q + t * 0.05);
  float f = 0.5 + 0.5 * sin(n * 6.0 + t * 0.3 + length(p) * 0.8);
  vec3 c = pal(f + n * 0.6 + t * 0.02);
  c *= 0.55 + 0.9 * n;
  c += 0.25 * pal(f * 1.7 + 0.4) * smoothstep(0.55, 0.9, n);
  return c * uIntensity;
}`

export default /* glsl */ `
vec3 render(vec2 p, float t) {
  float r = length(p), a = atan(p.y, p.x);
  float arms = 2.0 + floor(uComplexity * 8.0);
  float s = sin(log(r + 0.001) * 7.0 - t * 1.8 + a * arms + (uDir.x - uDir.y) * t * 0.2);
  float m = smoothstep(-0.12, 0.12, s);
  float rings = smoothstep(-0.1, 0.1, sin(r * 16.0 - t * 2.0));
  float v = mix(m, abs(m - rings), 0.35);
  vec3 c = mix(pal(0.05 + r * 0.1) * 0.08, pal(0.5 + r * 0.2 + t * 0.03), v);
  c += v * 0.15;
  return c * uIntensity * smoothstep(3.5, 0.2, r);
}`

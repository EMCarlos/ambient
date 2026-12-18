export default /* glsl */ `
vec3 render(vec2 p, float t) {
  p += uDir * 0.12 * vec2(sin(t * 0.4), cos(t * 0.33));
  float r = length(p);
  float a = atan(p.y, p.x) / TAU;
  float z = 0.6 / (r + 0.02) + t * 1.2;
  float sides = 4.0 + floor(uComplexity * 8.0);
  float u = a * sides + t * 0.05;
  float gx = abs(fract(u) - 0.5);
  float gz = abs(fract(z * 0.8) - 0.5);
  float line = max(1.0 - smoothstep(0.0, 0.07, 0.5 - gx), 1.0 - smoothstep(0.0, 0.07, 0.5 - gz));
  float tile = hash21(floor(vec2(u, z * 0.8)));
  vec3 c = pal(z * 0.05 + tile * 0.3) * (0.15 + 0.35 * step(0.6, tile));
  c += pal(z * 0.05 + 0.5) * line * 1.4;
  c *= smoothstep(0.0, 0.5, r) * 1.0;
  c += pal(0.3) * 0.5 * exp(-r * 6.0);
  return c * uIntensity;
}`

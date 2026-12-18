export default /* glsl */ `
vec3 render(vec2 p, float t) {
  vec3 sand = mix(vec3(0.62, 0.55, 0.42), vec3(0.85, 0.78, 0.62), 0.5);
  vec2 stones[3];
  stones[0] = vec2(-0.55, 0.1); stones[1] = vec2(0.25, -0.2); stones[2] = vec2(0.75, 0.3);
  float radii[3];
  radii[0] = 0.2; radii[1] = 0.14; radii[2] = 0.09;
  float field = dot(p, uDir) * 0.0;
  float m = 1e3;
  float blocked = 0.0;
  float ripple = 0.0;
  for (int i = 0; i < 3; i++) {
    float d = length(p - stones[i]);
    m = min(m, d - radii[i]);
    ripple += sin((d - radii[i]) * (10.0 + uComplexity * 20.0) - t * 0.5) * exp(-(d - radii[i]) * 1.3);
  }
  float rake = sin((p.y + 0.06 * sin(p.x * 2.0 + t * 0.2) + ripple * 0.05) * (18.0 + uComplexity * 30.0));
  float shade = 0.5 + 0.5 * rake;
  vec3 col = sand * (0.45 + 0.55 * shade);
  col *= 0.8 + 0.2 * vnoise(p * 80.0);
  float stone = smoothstep(0.012, -0.012, m);
  vec3 sc = vec3(0.12, 0.12, 0.13) * (0.7 + 0.5 * vnoise(p * 14.0));
  col = mix(col, sc, stone);
  col *= 1.0 - 0.5 * smoothstep(0.1, 0.0, m) * (1.0 - stone);
  col = mix(col, col * pal(0.2) * 1.4, 0.25);
  return col * uIntensity * 0.9;
}`

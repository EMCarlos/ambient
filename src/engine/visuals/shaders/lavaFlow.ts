export default /* glsl */ `
vec3 ramp(float h) {
  vec3 c = mix(vec3(0.02, 0.0, 0.0), vec3(0.55, 0.04, 0.0), smoothstep(0.1, 0.4, h));
  c = mix(c, vec3(1.0, 0.35, 0.02), smoothstep(0.4, 0.65, h));
  c = mix(c, vec3(1.0, 0.85, 0.3), smoothstep(0.65, 0.95, h));
  return c;
}
vec3 render(vec2 p, float t) {
  vec2 flow = vec2(uDir.x, uDir.y - 0.6) * t * 0.12;
  vec2 q = p * 0.9 + flow;
  vec2 w = vec2(fbm(q + vec2(0.0, t * 0.05)), fbm(q + vec2(5.2, 1.3) - t * 0.04));
  float h = fbm(q * 1.2 + w * (1.4 + uComplexity));
  float crust = smoothstep(0.38, 0.6, fbm(q * 2.4 - w * 1.5));
  float heat = clamp(h * 1.5 - crust * 0.45, 0.0, 1.0);
  vec3 c = ramp(heat);
  c += vec3(1.0, 0.3, 0.0) * pow(heat, 4.0) * 0.5;
  return c * uIntensity;
}`

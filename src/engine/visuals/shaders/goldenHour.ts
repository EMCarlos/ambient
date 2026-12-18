export default /* glsl */ `
vec3 render(vec2 p, float t) {
  float y = p.y * 0.5 + 0.5;
  vec3 top = vec3(0.22, 0.1, 0.18), mid = vec3(0.95, 0.42, 0.18), low = vec3(1.0, 0.78, 0.4);
  vec3 col = mix(low, mid, smoothstep(0.1, 0.55, y));
  col = mix(col, top, smoothstep(0.5, 1.0, y));
  vec2 q = p * 0.7 + uDir * t * 0.05;
  float haze = fbm(q * 1.3 + vec2(t * 0.03, 0.0));
  float bands = fbm(vec2(q.x * 0.5, q.y * 2.5 + haze * 1.2 - t * 0.03));
  col = mix(col, col * vec3(1.2, 0.85, 0.7), bands * 0.8);
  vec2 sp = p - vec2(0.35 * sin(t * 0.05), -0.15);
  float sun = exp(-dot(sp, sp) * 2.2);
  col += vec3(1.0, 0.7, 0.3) * sun * 0.45;
  col += vec3(1.0, 0.6, 0.2) * pow(haze, 3.0) * 0.25;
  float dust = step(0.985, hash21(floor((p + vec2(0.0, t * 0.05)) * 60.0))) * (0.5 + 0.5 * sin(t + hash21(floor(p * 60.0)) * 9.0));
  col += dust * vec3(1.0, 0.9, 0.6) * 0.5;
  return col * 0.8 * uIntensity;
}`

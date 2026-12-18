export default /* glsl */ `
vec3 render(vec2 p, float t) {
  float horizon = 0.12;
  vec3 col = vec3(0.0);
  vec3 a = pal(0.1), b = pal(0.55);
  if (p.y < horizon) {
    float d = horizon - p.y + 0.0001;
    float z = 1.0 / d;
    vec2 g = vec2(p.x * z * 0.8 + uDir.x * t * 0.3, z + t * (0.8 + uDir.y * 0.5));
    float cells = 1.0 + uComplexity * 1.5;
    vec2 gf = abs(fract(g * cells) - 0.5);
    float lw = 0.03 + 0.02 * z * 0.05;
    float ln = 1.0 - smoothstep(0.0, lw * 3.0, min(0.5 - gf.x, 0.5 - gf.y));
    float fade = exp(-d * 0.9) * smoothstep(0.0, 0.22, d);
    col = mix(b, a, clamp(z * 0.1, 0.0, 1.0)) * ln * (1.5 + z * 0.05) * fade;
    col += a * 0.08 * fade;
  } else {
    float y = p.y - horizon;
    col = mix(a * 0.35, vec3(0.0, 0.0, 0.03), smoothstep(0.0, 1.2, y));
    vec2 s = p - vec2(0.0, horizon + 0.45);
    float sun = smoothstep(0.42, 0.4, length(s));
    float bars = step(0.0, sin((s.y + t * 0.02) * 60.0 * (1.0 - clamp(s.y * 2.0 + 0.4, 0.0, 1.0))));
    sun *= mix(1.0, bars, smoothstep(0.1, -0.3, s.y));
    col += mix(b, a, clamp(s.y + 0.5, 0.0, 1.0)) * sun * 1.3;
    col += b * 0.25 * exp(-abs(y) * 14.0);
  }
  return col * uIntensity;
}`

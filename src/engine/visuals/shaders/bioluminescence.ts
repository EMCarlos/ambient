export default /* glsl */ `
vec3 render(vec2 p, float t) {
  vec3 col = mix(vec3(0.0, 0.015, 0.03), vec3(0.0, 0.05, 0.09), smoothstep(-1.0, 1.0, p.y));
  col += pal(0.5) * 0.04 * fbm(p * 1.5 + t * 0.03);
  int layers = 2 + int(uComplexity * 3.0 + 0.5);
  for (int l = 0; l < 5; l++) {
    if (l >= layers) break;
    float fl = float(l);
    float sc = 4.0 + fl * 3.5;
    vec2 g = p * sc + vec2(uDir.x, uDir.y + 0.4) * t * (0.12 + fl * 0.05) + fl * 13.0;
    vec2 id = floor(g);
    for (int dx = -1; dx <= 1; dx++) {
      for (int dy = -1; dy <= 1; dy++) {
        vec2 cell = id + vec2(float(dx), float(dy));
        vec2 off = hash22(cell + fl * 7.0);
        vec2 pos = cell + 0.5 + 0.35 * sin(t * (0.4 + off * 0.8) + off * TAU);
        float d = length(g - pos);
        float pulse = 0.5 + 0.5 * sin(t * (0.6 + hash21(cell) * 1.5) + hash21(cell) * TAU);
        float glow = exp(-d * d * (14.0 - fl * 1.5)) * pulse;
        col += pal(hash21(cell + 2.0) * 0.5 + 0.1) * glow * (1.1 - fl * 0.12) * step(0.35, hash21(cell + 9.0)) + uAudio.x * glow * 0.4;
      }
    }
  }
  return col * uIntensity;
}`

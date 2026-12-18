export default /* glsl */ `
vec3 render(vec2 p, float t) {
  vec2 q = p * 0.9 + uDir * t * 0.04;
  float c1 = fbm(q * 1.1 + vec2(t * 0.02, 0.0));
  float c2 = fbm(q * 2.0 - c1 * 1.5 + 7.0 - t * 0.015);
  float c3 = fbm(q * 0.6 + c2 * 1.2 + 3.0);
  vec3 col = pal(0.1 + c1 * 0.5) * pow(c1, 2.2) * 2.0;
  col += pal(0.55 + c2 * 0.4) * pow(c2, 3.0) * 1.6;
  col += pal(0.85 + c3 * 0.3) * pow(c3, 4.0) * 1.3;
  col *= 0.45 + 0.9 * smoothstep(0.2, 0.9, c3);
  for (int l = 0; l < 3; l++) {
    float fl = float(l);
    vec2 g = (p + t * 0.01 * (fl + 1.0) * uDir) * (14.0 + fl * 16.0);
    vec2 id = floor(g);
    vec2 off = hash22(id + fl * 17.0);
    float d = length(fract(g) - off);
    float tw = 0.6 + 0.4 * sin(t * (1.0 + hash21(id) * 3.0) + hash21(id) * 20.0);
    col += vec3(0.9, 0.95, 1.0) * smoothstep(0.05 - fl * 0.012, 0.0, d) * tw * step(0.55, hash21(id + 3.0)) * (1.0 - fl * 0.2);
  }
  return col * uIntensity;
}`

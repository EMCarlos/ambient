export default /* glsl */ `
vec3 render(vec2 p, float t) {
  vec3 col = vec3(0.0);
  vec2 q = vec2(p.x * 0.8 + uDir.x * t * 0.05, p.y);
  float sky = smoothstep(-1.0, 1.0, p.y);
  col += vec3(0.01, 0.02, 0.05) * (1.0 - sky);
  int layers = 3 + int(uComplexity * 4.0);
  for (int i = 0; i < 7; i++) {
    if (i >= layers) break;
    float fi = float(i);
    float x = q.x * (1.0 + fi * 0.35) + fi * 3.1;
    float wave = fbm(vec2(x * 0.9, t * 0.12 + fi)) * 1.6 + sin(x * 1.3 + t * 0.4 + fi) * 0.25;
    float y = p.y - (0.15 + wave * 0.5 - fi * 0.07);
    float curtain = exp(-pow(max(y, -0.1) * (2.5 + fi * 0.5), 2.0)) * smoothstep(-0.5, 0.2, y + 0.4);
    float rays = 0.65 + 0.35 * vnoise(vec2(x * 8.0, t * 0.3 + fi));
    col += pal(0.1 + fi * 0.13 + y * 0.3 + t * 0.01) * curtain * rays * (0.9 - fi * 0.08);
  }
  float stars = step(0.9975, hash21(floor((p + 5.0) * 40.0))) * (0.6 + 0.4 * sin(t * 3.0 + hash21(floor(p * 40.0)) * 20.0));
  col += stars * 0.6 * (1.0 - clamp(length(col), 0.0, 1.0));
  return col * uIntensity;
}`

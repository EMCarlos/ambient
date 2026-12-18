export default /* glsl */ `
float height(vec2 p, float t) {
  float h = 0.0, a = 0.5, f = 1.0;
  vec2 d = uDir;
  for (int i = 0; i < 5; i++) {
    h += a * sin(dot(p, d) * f * 1.6 + t * (0.8 + f * 0.25));
    d = rot(1.1) * d; a *= 0.55; f *= 1.55;
  }
  return h;
}
vec3 render(vec2 p, float t) {
  vec2 e = vec2(0.02, 0.0);
  float h = height(p, t);
  vec2 n = vec2(height(p + e.xy, t) - h, height(p + e.yx, t) - h) / e.x;
  vec3 N = normalize(vec3(-n * (0.5 + uComplexity), 1.0));
  vec3 L = normalize(vec3(0.3, 0.5, 0.8));
  float diff = max(dot(N, L), 0.0);
  float spec = pow(max(dot(reflect(-L, N), vec3(0, 0, 1)), 0.0), 40.0);
  float caustic = pow(abs(sin(h * 5.0 + t)) * abs(sin(h * 3.7 - t * 0.6)), 3.0);
  vec3 deep = pal(0.15) * 0.35, shallow = pal(0.4) * 0.9;
  vec3 c = mix(deep, shallow, diff);
  c += caustic * pal(0.6) * 0.5 + spec * vec3(1.0);
  return c * uIntensity;
}`

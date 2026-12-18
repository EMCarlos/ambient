/*
 * "Ether" by nimitz (@stormoid), 2014. https://www.shadertoy.com/view/MsjSW3
 * License: Creative Commons Attribution-NonCommercial-ShareAlike 3.0 Unported.
 * Adapted for AMBIENT: AMBIENT's coordinate and time inputs, intensity control.
 * This file is distributed under the same license.
 */
export default /* glsl */ `
#define iTime uTime
mat2 m(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float map(vec3 p) {
  p.xz *= m(iTime * 0.4);
  p.xy *= m(iTime * 0.3);
  vec3 q = p * 2. + iTime;
  return length(p + vec3(sin(iTime * 0.7))) * log(length(p) + 1.) + sin(q.x + sin(q.z + sin(q.y))) * 0.5 - 1.;
}

vec3 render(vec2 c, float t) {
  vec2 p = c * 0.5;
  vec3 cl = vec3(0.);
  float d = 2.5;
  for (int i = 0; i <= 5; i++) {
    vec3 sp = vec3(0, 0, 5.) + normalize(vec3(p, -1.)) * d;
    float rz = map(sp);
    float f = clamp((rz - map(sp + .1)) * 0.5, -.1, 1.);
    vec3 l = vec3(0.1, 0.3, .4) + vec3(5., 2.5, 3.) * f;
    cl = cl * l + smoothstep(2.5, .0, rz) * .7 * l;
    d += min(rz, 1.);
  }
  return cl * uIntensity;
}`

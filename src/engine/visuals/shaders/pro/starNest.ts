/*
 * "Star Nest" by Pablo Roman Andrioli (Kali), 2013. https://www.shadertoy.com/view/XlfGRj
 * This content is under the MIT License.
 * Adapted for AMBIENT: AMBIENT's coordinate and time inputs, adjustable volume steps, no mouse, intensity control.
 */
export default /* glsl */ `
const int iterations = 17;
const float formuparam = 0.53;
const float stepsize = 0.1;
const float zoom = 0.800;
const float tile = 0.850;
const float speed = 0.010;
const float brightness = 0.0015;
const float darkmatter = 0.300;
const float distfading = 0.730;
const float saturation = 0.850;

vec3 render(vec2 c, float t) {
  vec2 uv = c / (2.0 * uRes.x / uRes.y);
  vec3 dir = vec3(uv * zoom, 1.);
  float time = t * speed + .25;
  float a1 = .5;
  float a2 = .8;
  mat2 rot1 = mat2(cos(a1), sin(a1), -sin(a1), cos(a1));
  mat2 rot2 = mat2(cos(a2), sin(a2), -sin(a2), cos(a2));
  dir.xz *= rot1;
  dir.xy *= rot2;
  vec3 from = vec3(1., .5, 0.5);
  from += vec3(time * 2., time, -2.);
  from.xz *= rot1;
  from.xy *= rot2;
  int volsteps = 10 + int(uComplexity * 10.0);
  float s = 0.1, fade = 1.;
  vec3 v = vec3(0.);
  for (int r = 0; r < 20; r++) {
    if (r >= volsteps) break;
    vec3 p = from + s * dir * .5;
    p = abs(vec3(tile) - mod(p, vec3(tile * 2.)));
    float pa, a = pa = 0.;
    for (int i = 0; i < iterations; i++) {
      p = abs(p) / dot(p, p) - formuparam;
      a += abs(length(p) - pa);
      pa = length(p);
    }
    float dm = max(0., darkmatter - a * a * .001);
    a *= a * a;
    if (r > 6) fade *= 1. - dm;
    v += fade;
    v += vec3(s, s * s, s * s * s * s) * a * brightness * fade;
    fade *= distfading;
    s += stepsize;
  }
  v = mix(vec3(length(v)), v, saturation);
  return v * .01 * uIntensity;
}`

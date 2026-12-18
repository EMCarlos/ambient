/*
 * "Creation by Silexars" by Danilo Guanabara (Danguafer), 2011. https://www.shadertoy.com/view/XsXXDn
 * License: Creative Commons Attribution-NonCommercial-ShareAlike 4.0 (Shadertoy). Credits: Danilo Guanabara.
 * Adapted for AMBIENT: AMBIENT's coordinate and time inputs, brightness capped for projection, intensity control.
 * This file is distributed under the same license.
 */
export default /* glsl */ `
vec3 render(vec2 c, float t) {
  vec3 col;
  float l, z = t;
  for (int i = 0; i < 3; i++) {
    vec2 p = c * 0.5;
    vec2 uv = vUv;
    z += .07;
    l = length(p);
    uv += p / l * (sin(z) + 1.) * abs(sin(l * 9. - z - z));
    col[i] = .01 / length(mod(uv, 1.) - .5);
  }
  return min(col / max(l, 0.02), vec3(3.0)) * uIntensity;
}`

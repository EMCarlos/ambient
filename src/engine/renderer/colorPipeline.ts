/** GLSL shared by surface materials: grade (gamma/exposure/contrast/rgb) and per-surface adjustments. */
export const GRADE_GLSL = /* glsl */ `
uniform vec4 uGrade;   // gamma, exposure, contrast, unused
uniform vec3 uGradeRGB;
vec3 applyGrade(vec3 c) {
  c *= uGrade.y * uGradeRGB;
  c = max((c - 0.35) * uGrade.z + 0.35, 0.0);
  return pow(c, vec3(uGrade.x));
}
`

/** Rewrites our GLSL ES 3.00 sources as GLSL ES 1.00. It covers what the visuals use, not the whole language. */
export function toGlsl1(source: string, stage: 'vertex' | 'fragment'): string {
  return source
    .replace(/^\s*out vec4 fragColor;/m, '')
    .replace(/\bfragColor\b/g, 'gl_FragColor')
    .replace(/^\s*in (?=\w+ \w+;)/gm, stage === 'vertex' ? 'attribute ' : 'varying ')
    .replace(/^\s*out (?=\w+ \w+;)/gm, 'varying ')
    .replace(/\btexture\(/g, 'texture2D(')
    // Old GPUs have no highp in fragment shaders, and there the plain statement does not compile.
    .replace(/^precision highp (\w+);/gm, stage === 'vertex' ? '$&' : '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp $1;\n#else\nprecision mediump $1;\n#endif')
}

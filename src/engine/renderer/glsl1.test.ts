import { expect, it } from 'vitest'
import { toGlsl1 } from './glsl1'

it('traduce entradas y salidas según la etapa', () => {
  expect(toGlsl1('in vec3 position;\nout vec2 vUv;', 'vertex')).toBe('attribute vec3 position;\nvarying vec2 vUv;')
  expect(toGlsl1('in vec2 vUv;\nout vec4 fragColor;\nvoid main() { fragColor = texture(uTex, vUv); }', 'fragment'))
    .toBe('varying vec2 vUv;\n\nvoid main() { gl_FragColor = texture2D(uTex, vUv); }')
})

it('no toca los parámetros in y out de las funciones', () => {
  const f = 'void f(\n  in vec2 p,\n  out float d) { d = p.x; }'
  expect(toGlsl1(f, 'fragment')).toBe(f)
})

it('baja la precisión solo si la gráfica no tiene la alta', () => {
  expect(toGlsl1('precision highp float;', 'fragment'))
    .toBe('#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif')
})

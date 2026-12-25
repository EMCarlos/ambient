import { expect, it } from 'vitest'
import { gelTint, VISUALS } from '@/engine/visuals/meta'
import { accentOf, contrast, litShare } from './accent'

const BOOTH = '#120d0a'
const WELL = '#2b221c'
const tints = [...VISUALS.map((v) => [v.name, gelTint(v.id)] as const), ['Archivo propio', gelTint('media:foto')] as const]

it('el contraste sigue la fórmula de WCAG', () => {
  expect(contrast('#ffffff', '#000000')).toBeCloseTo(21)
  expect(contrast('#777777', '#ffffff')).toBeCloseTo(4.48, 2)
})

it.each(tints)('con %s todo texto y botón cumple AA', (_name, tint) => {
  const a = accentOf(tint)
  expect(contrast(a.ink, a.accent)).toBeGreaterThanOrEqual(4.5)
  expect(contrast(a.ink, a.soft)).toBeGreaterThanOrEqual(4.5)
  for (const ground of [BOOTH, WELL]) expect(contrast(a.accent, ground)).toBeGreaterThanOrEqual(4.5)
  expect(contrast(a.soft, a.tint)).toBeGreaterThanOrEqual(4.5)
  for (const text of [a.accent, '#f4ede4', '#b9ab9b']) expect(contrast(text, a.tint)).toBeGreaterThanOrEqual(4.5)
})

it('los tonos claros encienden menos su gelatina y los demás no cambian', () => {
  expect(litShare('#ff4a1c')).toBe(0.7)
  expect(litShare('#0a4a7a')).toBe(0.7)
  expect(litShare('#ffffff')).toBeLessThan(0.55)
})

it('un tono que ya se lee bien no cambia', () => {
  expect(accentOf('#ff9a3c').accent).toBe('#ff9a3c')
})

it('un tono oscuro sube de luz sin volverse gris', () => {
  const { accent } = accentOf('#0a4a7a')
  const [r, , b] = [1, 3, 5].map((i) => parseInt(accent.slice(i, i + 2), 16)) as [number, number, number]
  expect(b - r).toBeGreaterThan(100)
})

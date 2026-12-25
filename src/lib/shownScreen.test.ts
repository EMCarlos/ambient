import { expect, it } from 'vitest'
import { sideOf } from './shownScreen'

it('una pantalla entra desde el lado de su pestaña', () => {
  expect(sideOf('library', 'home')).toBe('right')
  expect(sideOf('library', 'settings')).toBe('left')
  expect(sideOf('home', 'studio')).toBe('left')
  expect(sideOf('home', 'onboarding')).toBe('right')
})

it('al proyectar desde el iPhone solo se ve la imagen, sin transición', () => {
  expect(sideOf('projection', 'home')).toBeUndefined()
  expect(sideOf('home', undefined)).toBeUndefined()
})

import type { VisualMeta, VisualParams } from './types'
import { BASE_PARAMS } from './types'

const COMMON = ['speed', 'brightness', 'contrast', 'saturation', 'scale', 'intensity', 'complexity', 'direction', 'palette'] as const

export const VISUALS: VisualMeta[] = [
  { id: 'liquid-dreams', name: 'Liquid Dreams', category: 'organic', description: 'Fluidos psicodélicos multicolor que se funden sin parar.', params: [...COMMON], defaults: { scale: 1, complexity: 0.55 }, swatch: ['#ff5ea8', '#5b8cff'] },
  { id: 'lava-flow', name: 'Lava Flow', category: 'organic', description: 'Lava incandescente que fluye lenta y densa.', params: [...COMMON], defaults: { speed: 0.7, contrast: 1.2 }, swatch: ['#ff4a1c', '#ffc23c'] },
  { id: 'ocean-waves', name: 'Ocean Waves', category: 'organic', description: 'Ondas y reflejos de luz sobre el agua.', params: [...COMMON], defaults: { palette: 1, speed: 0.8 }, swatch: ['#0a4a7a', '#7fe3ff'] },
  { id: 'aurora', name: 'Aurora', category: 'organic', description: 'Luces del norte con cortinas suaves.', params: [...COMMON], defaults: { palette: 2, speed: 0.6 }, swatch: ['#2bff9a', '#7b5cff'] },
  { id: 'neon-grid', name: 'Neon Grid', category: 'geometric', description: 'Cuadrículas neón en fuga infinita.', params: [...COMMON], defaults: { palette: 3, scale: 1 }, swatch: ['#ff2fd1', '#2fe6ff'] },
  { id: 'kaleidoscope', name: 'Kaleidoscope', category: 'geometric', description: 'Patrones simétricos que giran y se transforman.', params: [...COMMON], defaults: { complexity: 0.6 }, swatch: ['#ffb02f', '#ff2f7a'] },
  { id: 'hypnotic', name: 'Hypnotic', category: 'geometric', description: 'Ilusiones ópticas en espiral.', params: [...COMMON], defaults: { contrast: 1.3, palette: 3 }, swatch: ['#ffffff', '#222222'] },
  { id: 'infinite-tunnel', name: 'Infinite Tunnel', category: 'geometric', description: 'Un túnel geométrico que nunca termina.', params: [...COMMON], defaults: { speed: 1.2 }, swatch: ['#6a5cff', '#00e5ff'] },
  { id: 'nebula', name: 'Nebula', category: 'ambient', description: 'Nubes de gas y polvo de estrellas.', params: [...COMMON], defaults: { speed: 0.5, palette: 2 }, swatch: ['#8a2fff', '#ff6a9a'] },
  { id: 'golden-hour', name: 'Golden Hour', category: 'ambient', description: 'Tonos cálidos de atardecer, orgánicos y suaves.', params: [...COMMON], defaults: { speed: 0.45 }, swatch: ['#ff9a3c', '#ffe08a'] },
  { id: 'zen-garden', name: 'Zen Garden', category: 'ambient', description: 'Ondas lentas sobre arena, para respirar.', params: [...COMMON], defaults: { speed: 0.35, saturation: 0.7 }, swatch: ['#d8c9a8', '#4a4235'] },
  { id: 'bioluminescence', name: 'Bioluminescence', category: 'ambient', description: 'Partículas luminosas que flotan en la oscuridad.', params: [...COMMON], defaults: { palette: 1, intensity: 1.2 }, swatch: ['#00ffd0', '#0a2a4a'] },
  { id: 'lily-bloom', name: 'Lily Bloom ASCII', category: 'ascii', description: 'Un ramo de lirios que florece hecho de caracteres.', params: ['speed', 'brightness', 'contrast', 'saturation', 'scale', 'intensity', 'complexity'], defaults: { intensity: 0.8 }, swatch: ['#ff6aa8', '#ffe08a'] },
]

export const VISUAL_BY_ID = new Map(VISUALS.map((v) => [v.id, v]))
export const DEFAULT_VISUAL_ID = 'liquid-dreams'

export const CATEGORY_LABELS: Record<string, string> = { organic: 'Orgánico', geometric: 'Geométrico', ambient: 'Ambiente', ascii: 'ASCII', media: 'Mis archivos' }

export function resolveParams(id: string, overrides?: Partial<VisualParams>): VisualParams {
  return { ...BASE_PARAMS, ...VISUAL_BY_ID.get(id)?.defaults, ...overrides }
}

export const isMediaId = (id: string) => id.startsWith('media:')

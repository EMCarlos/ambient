import type { VisualMeta, VisualParams } from './types'
import { BASE_PARAMS } from './types'

const COMMON = ['speed', 'brightness', 'contrast', 'saturation', 'scale', 'intensity', 'complexity', 'direction', 'palette'] as const

export const VISUALS: VisualMeta[] = [
  { id: 'liquid-dreams', name: 'Sueños Líquidos', category: 'organic', description: 'Fluidos psicodélicos multicolor que se funden sin parar.', params: [...COMMON], defaults: { scale: 1, complexity: 0.55 }, swatch: ['#ff5ea8', '#5b8cff'] },
  { id: 'lava-flow', name: 'Magma Viva', category: 'organic', description: 'Lava incandescente que fluye lenta y densa.', params: [...COMMON], defaults: { speed: 0.7, contrast: 1.2 }, swatch: ['#ff4a1c', '#ffc23c'] },
  { id: 'ocean-waves', name: 'Mar de Luz', category: 'organic', description: 'Ondas y reflejos de luz sobre el agua.', params: [...COMMON], defaults: { palette: 1, speed: 0.8 }, swatch: ['#0a4a7a', '#7fe3ff'] },
  { id: 'aurora', name: 'Cortinas del Norte', category: 'organic', description: 'Luces del norte con cortinas suaves.', params: [...COMMON], defaults: { palette: 2, speed: 0.6 }, swatch: ['#2bff9a', '#7b5cff'] },
  { id: 'neon-grid', name: 'Autopista Neón', category: 'geometric', description: 'Cuadrículas neón en fuga infinita.', params: [...COMMON], defaults: { palette: 3, scale: 1 }, swatch: ['#ff2fd1', '#2fe6ff'] },
  { id: 'kaleidoscope', name: 'Caleidoscopio', category: 'geometric', description: 'Patrones simétricos que giran y se transforman.', params: [...COMMON], defaults: { complexity: 0.6 }, swatch: ['#ffb02f', '#ff2f7a'] },
  { id: 'hypnotic', name: 'Espiral Hipnótica', category: 'geometric', description: 'Ilusiones ópticas en espiral.', params: [...COMMON], defaults: { contrast: 1.3, palette: 3 }, swatch: ['#ffffff', '#222222'] },
  { id: 'infinite-tunnel', name: 'Túnel Infinito', category: 'geometric', description: 'Un túnel geométrico que nunca termina.', params: [...COMMON], defaults: { speed: 1.2 }, swatch: ['#6a5cff', '#00e5ff'] },
  { id: 'nebula', name: 'Nube Estelar', category: 'ambient', description: 'Nubes de gas y polvo de estrellas.', params: [...COMMON], defaults: { speed: 0.5, palette: 2 }, swatch: ['#8a2fff', '#ff6a9a'] },
  { id: 'golden-hour', name: 'Hora Dorada', category: 'ambient', description: 'Tonos cálidos de atardecer, orgánicos y suaves.', params: [...COMMON], defaults: { speed: 0.45 }, swatch: ['#ff9a3c', '#ffe08a'] },
  { id: 'zen-garden', name: 'Jardín de Arena', category: 'ambient', description: 'Ondas lentas sobre arena, para respirar.', params: [...COMMON], defaults: { speed: 0.35, saturation: 0.7 }, swatch: ['#d8c9a8', '#4a4235'] },
  { id: 'bioluminescence', name: 'Mar Luminoso', category: 'ambient', description: 'Partículas luminosas que flotan en la oscuridad.', params: [...COMMON], defaults: { palette: 1, intensity: 1.2 }, swatch: ['#00ffd0', '#0a2a4a'] },
  { id: 'lily-bloom', name: 'Ramo de Lirios', category: 'ascii', description: 'Un ramo de lirios que florece, dibujado con letras y símbolos.', params: ['speed', 'brightness', 'contrast', 'saturation', 'scale', 'intensity', 'complexity'], defaults: { intensity: 0.8 }, swatch: ['#ff6aa8', '#ffe08a'] },
  { id: 'noche-buena', name: 'Noche Buena', category: 'ascii', description: 'Un árbol de Navidad con luces que parpadean bajo la nieve.', params: ['speed', 'brightness', 'contrast', 'saturation', 'scale', 'intensity', 'complexity'], defaults: { intensity: 0.9 }, swatch: ['#1fa84a', '#e8333b'] },
  { id: 'orejon-volador', name: 'Dumbo', category: 'ascii', description: 'Un elefantito de orejas enormes que vuela entre nubes y estrellas.', params: ['speed', 'brightness', 'contrast', 'saturation', 'scale', 'intensity', 'complexity'], defaults: { intensity: 0.9 }, swatch: ['#8fa8d6', '#ffb3c1'] },
  { id: 'lampara-de-lava', name: 'Lámpara de Lava', category: 'ascii', description: 'Burbujas de cera incandescente que suben y se funden en la penumbra.', params: ['speed', 'brightness', 'contrast', 'saturation', 'scale', 'intensity', 'complexity'], defaults: { intensity: 0.9 }, swatch: ['#ff5a1f', '#6a1fa8'] },
  { id: 'danzantes', name: 'Danzantes Rojos', category: 'ambient', description: 'Siluetas rojas que bailan sobre negro puro, ideales para paneles.', params: [...COMMON], defaults: { speed: 1 }, swatch: ['#d9140f', '#14080a'] },
]

export const VISUAL_BY_ID = new Map(VISUALS.map((v) => [v.id, v]))
export const DEFAULT_VISUAL_ID = 'liquid-dreams'

export const CATEGORY_LABELS: Record<string, string> = { organic: 'Orgánico', geometric: 'Geométrico', ambient: 'Ambiente', ascii: 'Letras', media: 'Mis archivos' }

/** Swatchbook catalog number for a visual, e.g. `G-07`; uploaded media share the `M` series. */
export function gelNumber(id: string): string {
  const i = VISUALS.findIndex((v) => v.id === id)
  return i < 0 ? 'M-01' : `G-${String(i + 1).padStart(2, '0')}`
}

/** The gel tint a visual lays over the room: its dominant swatch colour. */
export function gelTint(id: string): string {
  return VISUAL_BY_ID.get(id)?.swatch[0] ?? '#4a7dff'
}

export function resolveParams(id: string, overrides?: Partial<VisualParams>): VisualParams {
  return { ...BASE_PARAMS, ...VISUAL_BY_ID.get(id)?.defaults, ...overrides }
}

export const isMediaId = (id: string) => id.startsWith('media:')

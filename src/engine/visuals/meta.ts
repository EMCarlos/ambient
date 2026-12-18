import type { VisualCredit, VisualMeta, VisualParams } from './types'
import { BASE_PARAMS } from './types'

const COMMON = ['speed', 'brightness', 'contrast', 'saturation', 'scale', 'intensity', 'complexity', 'direction', 'palette'] as const
const PRO = ['speed', 'brightness', 'contrast', 'saturation', 'scale', 'intensity', 'complexity'] as const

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
  { id: 'niebla-viva', name: 'Niebla Viva', category: 'pro', description: 'Un vuelo lento entre nubes volumétricas que cambian de color.', params: [...PRO], defaults: { complexity: 0.5 }, swatch: ['#e0a060', '#3a2a40'], credit: { work: 'Protean clouds', author: 'nimitz', license: 'CC BY-NC-SA 3.0', url: 'https://www.shadertoy.com/view/3l23Rh' } },
  { id: 'eter', name: 'Éter', category: 'pro', description: 'Una forma líquida de luz que respira y se retuerce.', params: [...PRO], defaults: { speed: 0.8 }, swatch: ['#4ad0ff', '#ff9a5a'], credit: { work: 'Ether', author: 'nimitz', license: 'CC BY-NC-SA 3.0', url: 'https://www.shadertoy.com/view/MsjSW3' } },
  { id: 'nido-de-estrellas', name: 'Nido de Estrellas', category: 'pro', description: 'Un viaje por un fractal de estrellas y polvo cósmico.', params: [...PRO], defaults: { complexity: 0.6 }, swatch: ['#7aa0ff', '#ffd27a'], credit: { work: 'Star Nest', author: 'Pablo Roman Andrioli (Kali)', license: 'MIT', url: 'https://www.shadertoy.com/view/XlfGRj' } },
  { id: 'creacion', name: 'Creación', category: 'pro', description: 'Anillos de luz cromática que nacen del centro, un clásico del demoscene.', params: [...PRO], defaults: { speed: 0.6, intensity: 0.8 }, swatch: ['#ff3b3b', '#3b7bff'], credit: { work: 'Creation by Silexars', author: 'Danilo Guanabara', license: 'CC BY-NC-SA 4.0', url: 'https://www.shadertoy.com/view/XsXXDn' } },
  { id: 'fuji-neon', name: 'Fuji Neón', category: 'pro', description: 'El monte Fuji al atardecer sobre una cuadrícula retro de los 80.', params: [...PRO], defaults: {}, swatch: ['#ff3fbf', '#ff8a1c'], credit: { work: 'Cyber Fuji 2020', author: 'kaiware007', license: 'CC BY-NC-SA 4.0', url: 'https://www.shadertoy.com/view/Wt33Wf' } },
  { id: 'mar-abierto', name: 'Mar Abierto', category: 'pro', description: 'Olas en alta mar bajo un cielo claro, sin una sola textura.', params: [...PRO], defaults: { complexity: 0.5 }, swatch: ['#1d6fa0', '#cfe8ff'], credit: { work: 'Seascape', author: 'Alexander Alekseev (TDM)', license: 'CC BY-NC-SA 3.0', url: 'https://www.shadertoy.com/view/Ms2SD1' } },
]

export const VISUAL_BY_ID = new Map(VISUALS.map((v) => [v.id, v]))

export const LICENSE_URL: Record<VisualCredit['license'], string> = {
  'CC BY-NC-SA 3.0': 'https://creativecommons.org/licenses/by-nc-sa/3.0/deed.es',
  'CC BY-NC-SA 4.0': 'https://creativecommons.org/licenses/by-nc-sa/4.0/deed.es',
  MIT: 'https://opensource.org/license/mit',
}
export const DEFAULT_VISUAL_ID = 'liquid-dreams'

export const CATEGORY_LABELS: Record<string, string> = { organic: 'Orgánico', geometric: 'Geométrico', ambient: 'Ambiente', ascii: 'Letras', pro: 'Pro', media: 'Mis archivos' }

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

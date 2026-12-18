export type VisualCategory = 'organic' | 'geometric' | 'ambient' | 'ascii' | 'pro'

/** Attribution for a visual adapted from someone else's work. */
export interface VisualCredit {
  work: string
  author: string
  license: 'CC BY-NC-SA 3.0' | 'CC BY-NC-SA 4.0' | 'MIT'
  url: string
}

export interface VisualParams {
  speed: number
  brightness: number
  contrast: number
  saturation: number
  scale: number
  intensity: number
  complexity: number
  /** Movement direction in degrees. */
  direction: number
  palette: number
}

export type ParamKey = keyof VisualParams

export interface ParamSpec { key: ParamKey; label: string; min: number; max: number; step: number }

export interface VisualMeta {
  id: string
  name: string
  category: VisualCategory
  description: string
  /** Params exposed in the UI for this visual. */
  params: ParamKey[]
  defaults: Partial<VisualParams>
  /** Two-tone swatch for cards before the live preview mounts. */
  swatch: [string, string]
  credit?: VisualCredit
}

export const PARAM_SPECS: Record<ParamKey, ParamSpec> = {
  speed: { key: 'speed', label: 'Velocidad', min: 0, max: 3, step: 0.05 },
  brightness: { key: 'brightness', label: 'Brillo', min: 0.2, max: 2, step: 0.05 },
  contrast: { key: 'contrast', label: 'Contraste', min: 0.5, max: 2, step: 0.05 },
  saturation: { key: 'saturation', label: 'Saturación', min: 0, max: 2, step: 0.05 },
  scale: { key: 'scale', label: 'Escala', min: 0.4, max: 3, step: 0.05 },
  intensity: { key: 'intensity', label: 'Intensidad', min: 0, max: 2, step: 0.05 },
  complexity: { key: 'complexity', label: 'Complejidad', min: 0, max: 1, step: 0.05 },
  direction: { key: 'direction', label: 'Dirección', min: 0, max: 360, step: 5 },
  palette: { key: 'palette', label: 'Paleta', min: 0, max: 3, step: 1 },
}

export const BASE_PARAMS: VisualParams = {
  speed: 1, brightness: 1, contrast: 1, saturation: 1, scale: 1, intensity: 1, complexity: 0.5, direction: 0, palette: 0,
}

export const PALETTE_NAMES = ['Brasa', 'Océano', 'Aurora', 'Neón'] as const

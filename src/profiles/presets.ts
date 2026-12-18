export interface Grade {
  gamma: number
  exposure: number
  contrast: number
  /** Per-channel gain. */
  rgb: [number, number, number]
}

export type GradePresetId = 'standard' | 'dark-wood' | 'black-surface' | 'bright-neon' | 'white-surface'

export interface GradePreset { id: GradePresetId; name: string; hint: string; grade: Grade }

export const GRADE_PRESETS: GradePreset[] = [
  { id: 'standard', name: 'Standard', hint: 'Sin corrección.', grade: { gamma: 1, exposure: 1, contrast: 1, rgb: [1, 1, 1] } },
  { id: 'dark-wood', name: 'Dark Wood', hint: 'Colores luminosos, movimiento definido y alto contraste para madera oscura.', grade: { gamma: 0.8, exposure: 1.3, contrast: 1.3, rgb: [1, 1, 1.12] } },
  { id: 'black-surface', name: 'Black Surface', hint: 'Máximo brillo y gamma levantada para superficies negras.', grade: { gamma: 0.72, exposure: 1.45, contrast: 1.2, rgb: [1.03, 1, 1.1] } },
  { id: 'bright-neon', name: 'Bright Neon', hint: 'Colores saturados y negros profundos.', grade: { gamma: 0.9, exposure: 1.15, contrast: 1.4, rgb: [1.05, 0.98, 1.08] } },
  { id: 'white-surface', name: 'White Surface', hint: 'Suaviza el brillo para superficies claras.', grade: { gamma: 1.1, exposure: 0.85, contrast: 1.05, rgb: [1, 1, 0.97] } },
]

export const PRESET_BY_ID = new Map(GRADE_PRESETS.map((p) => [p.id, p]))
export const LUMEN_NOTE = 'Estos ajustes optimizan la imagen, pero no aumentan los lúmenes físicos del proyector.'

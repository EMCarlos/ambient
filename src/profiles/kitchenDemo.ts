import { createSurface, rectVertices } from '@/engine/mapping/geometry'
import { createProfile } from './factory'
import { PRESET_BY_ID } from './presets'
import type { Profile } from './schema'

export const KITCHEN_DEMO_ID = 'prof_kitchen_demo'

/** Profile that matches the bundled kitchen backdrop so the app can be explored without a projector. */
export function createKitchenDemo(): Profile {
  const s = (name: string, v: ReturnType<typeof rectVertices>, kind: 'rect' | 'quad' | 'poly' = 'rect') => createSurface(kind, name, v)
  const surfaces = [
    s('Puerta izquierda', rectVertices(0.17, 0.3, 0.2, 0.34)),
    s('Puerta centro', rectVertices(0.4, 0.3, 0.2, 0.34)),
    s('Puerta derecha', rectVertices(0.63, 0.3, 0.2, 0.34)),
    s('Estante', [{ x: 0.78, y: 0.16 }, { x: 0.95, y: 0.14 }, { x: 0.95, y: 0.4 }, { x: 0.78, y: 0.44 }], 'quad'),
    s('Backsplash', [{ x: 0.08, y: 0.56 }, { x: 0.3, y: 0.52 }, { x: 0.55, y: 0.52 }, { x: 0.82, y: 0.56 }, { x: 0.8, y: 0.7 }, { x: 0.1, y: 0.7 }], 'poly'),
    s('Cajón', rectVertices(0.45, 0.84, 0.7, 0.12)),
  ]
  const p = createProfile('Kitchen Demo', {
    id: KITCHEN_DEMO_ID,
    surfaces,
    backdrop: true,
    gradePreset: 'dark-wood',
    grade: structuredClone(PRESET_BY_ID.get('dark-wood')!.grade),
    visualId: 'golden-hour',
  })
  return p
}

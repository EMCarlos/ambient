import { boundingBox } from '@/engine/mapping/geometry'
import type { Surface } from '@/engine/mapping/types'
import type { Profile } from '@/profiles/schema'

/** The visual a surface shows instead of the profile's, or null. */
export const ownVisual = ({ mode }: Pick<Profile, 'mode'>, s: Surface) => (mode === 'independent' ? s.visualId : null)

/** Whether the visual of the scene is seen anywhere. */
export const showsScene = (profile: Pick<Profile, 'mode' | 'surfaces'>) => profile.surfaces.some((s) => s.visible && !s.mask && !ownVisual(profile, s))

interface Extent { width: number; height: number }

/** Part of a picture, centred, that fills a surface without stretching it. Both sizes are fractions of the output. */
export function coverCrop(picture: Extent, surface: Extent): [number, number] {
  const ratio = (surface.width * picture.height) / Math.max(1e-6, surface.height * picture.width)
  return ratio < 1 ? [ratio, 1] : [1, 1 / ratio]
}

const STEP = 1 / 32
const roundUp = (v: number) => Math.min(1, Math.max(STEP, Math.ceil(v / STEP) * STEP))

/**
 * Visuals that belong to one surface or a few, with the part of the output they cover (0 to 1). Drawing them at
 * that size keeps their proportions and is what lets a modest projector show several. Rounded, so dragging a
 * corner does not make a new texture every frame.
 */
export function ownVisualSizes(profile: Pick<Profile, 'mode' | 'surfaces'>): Map<string, Extent> {
  const sizes = new Map<string, Extent>()
  for (const s of profile.surfaces) {
    const id = ownVisual(profile, s)
    if (!id || !s.visible || s.mask) continue
    const box = boundingBox(s.vertices)
    const size = { width: roundUp(box.width), height: roundUp(box.height) }
    const known = sizes.get(id)
    if (!known || size.width * size.height > known.width * known.height) sizes.set(id, size)
  }
  return sizes
}

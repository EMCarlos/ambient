import type { Vec2 } from '@/engine/mapping/types'
import { getStores, idb } from '@/lib/storage'

/** Photo of the wall for one profile. It never leaves this device: it is not in the profile, so it is neither exported nor sent. */
export interface WallPhoto {
  profileId: string
  blob: Blob
  width: number
  height: number
  /** Where each projected mark is in the photo, 0 to 1 on both axes. */
  pins: Vec2[]
}

const MAX_SIDE = 2048

export const savePhoto = (photo: WallPhoto) => idb.set(photo.profileId, photo, getStores().photos)
export const getPhoto = (profileId: string) => idb.get<WallPhoto>(profileId, getStores().photos)
export const deletePhoto = (profileId: string) => idb.del(profileId, getStores().photos)

/** Deletes the photos of profiles that are no longer stored. It runs at the next start, which leaves time to undo. */
export async function sweepPhotos() {
  const { photos, profiles } = getStores()
  const known = await idb.keys(profiles)
  for (const id of await idb.keys(photos)) if (!known.includes(id)) await idb.del(id, photos)
}

/** A phone photo has far more detail than the screen can show, and drawing it whole makes dragging slow. */
export async function shrinkPhoto(file: Blob): Promise<Pick<WallPhoto, 'blob' | 'width' | 'height'>> {
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    const scale = Math.min(1, MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(image.naturalWidth * scale)
    canvas.height = Math.round(image.naturalHeight * scale)
    canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.85))
    if (!blob) throw new Error('No se pudo leer la foto.')
    return { blob, width: canvas.width, height: canvas.height }
  } finally {
    URL.revokeObjectURL(url)
  }
}

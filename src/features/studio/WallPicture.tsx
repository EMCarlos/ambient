import { useEffect, useMemo, useState } from 'react'
import { cssMatrix, photoToOutput } from '@/engine/mapping/photo'
import { deletePhoto, getPhoto, savePhoto, type WallPhoto } from '@/profiles/photos'
import { useStore } from '@/store'
import type { Size } from './zoom'

export interface OpenPhoto extends WallPhoto { url: string }

const openPhoto = (photo: WallPhoto): OpenPhoto => ({ ...photo, url: URL.createObjectURL(photo.blob) })

/** The photo of the active profile, while a screen shows it. */
export function useWallPhoto() {
  const profileId = useStore((s) => s.profile.id)
  const [open, setOpen] = useState<OpenPhoto | null>(null)
  useEffect(() => {
    let live = true
    void getPhoto(profileId).then((p) => { if (live && p) setOpen(openPhoto(p)) }, () => undefined)
    return () => { live = false }
  }, [profileId])
  useEffect(() => () => { if (open) URL.revokeObjectURL(open.url) }, [open])

  return {
    photo: open?.profileId === profileId ? open : null,
    save: (next: WallPhoto) => { setOpen(openPhoto(next)); return savePhoto(next) },
    remove: () => { setOpen(null); return deletePhoto(profileId) },
  }
}

/** The photo as the projector would see it: whatever is on the wall lands where the projector paints it. */
export function WallPicture({ photo, size, dim = false }: { photo: OpenPhoto; size: Size; dim?: boolean }) {
  const h = useMemo(() => photoToOutput(photo.pins), [photo.pins])
  if (!h) return null
  const { width, height } = photo
  return (
    <div className="absolute inset-0 overflow-hidden bg-black">
      <img
        src={photo.url}
        alt=""
        draggable={false}
        data-testid="wall-photo"
        className="pointer-events-none absolute top-0 left-0 max-w-none"
        style={{ width, height, transformOrigin: '0 0', transform: cssMatrix(h, photo, size), filter: dim ? 'brightness(0.45)' : undefined }}
      />
    </div>
  )
}

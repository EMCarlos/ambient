import { getStores, idb } from '@/lib/storage'
import { migrateProfile } from './migrations'
import { profileSchema, type Profile } from './schema'

export interface MediaRecord { id: string; name: string; type: 'image' | 'video'; mime: string; size: number; blob: Blob; createdAt: number }
export type MediaInfo = Omit<MediaRecord, 'blob'>

export async function saveProfile(p: Profile): Promise<void> {
  await idb.set(p.id, { ...p, updatedAt: Date.now() }, getStores().profiles)
}

export async function listProfiles(): Promise<Profile[]> {
  const raw = (await idb.values(getStores().profiles)) as unknown[]
  const out: Profile[] = []
  for (const r of raw) {
    try {
      const parsed = profileSchema.safeParse(migrateProfile(r))
      if (parsed.success) out.push(parsed.data)
    } catch { /* skip corrupt records */ }
  }
  return out.sort((a, b) => a.createdAt - b.createdAt)
}

export async function deleteProfile(id: string): Promise<void> {
  await idb.del(id, getStores().profiles)
}

export async function saveMedia(rec: MediaRecord): Promise<void> {
  await idb.set(rec.id, rec, getStores().media)
}
export async function getMedia(id: string): Promise<MediaRecord | undefined> {
  return (await idb.get(id, getStores().media)) as MediaRecord | undefined
}
export async function listMedia(): Promise<MediaInfo[]> {
  const all = (await idb.values(getStores().media)) as MediaRecord[]
  return all.map(({ blob: _blob, ...info }) => info).sort((a, b) => a.createdAt - b.createdAt)
}
export async function deleteMedia(id: string): Promise<void> {
  await idb.del(id, getStores().media)
}

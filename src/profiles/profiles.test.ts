import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { createKitchenArt, createKitchenDemo } from './kitchenDemo'
import { getPhoto, savePhoto, sweepPhotos } from './photos'
import { createProfile } from './factory'
import { parseProfile, ProfileImportError, serializeProfile } from './serialize'
import { deleteProfile, getMedia, listMedia, listProfiles, saveMedia, saveProfile } from './repository'
import { getStores, idb, resetStoresForTest } from '@/lib/storage'
import { profileSchema } from './schema'
import { buildPool, pickNext, pickPrevious, toggleFavorite } from '@/engine/visuals/selection'
import { VISUALS } from '@/engine/visuals/meta'

describe('profile serialization', () => {
  it('kitchen demo is valid and has >= 5 surfaces', () => {
    const p = createKitchenDemo()
    expect(profileSchema.safeParse(p).success).toBe(true)
    expect(p.surfaces.length).toBeGreaterThanOrEqual(5)
  })
  it('round-trips through export/import', () => {
    const p = createKitchenDemo()
    expect(parseProfile(serializeProfile(p))).toEqual(p)
  })
  it('regenerates id when requested', () => {
    const p = createKitchenDemo()
    expect(parseProfile(serializeProfile(p), { regenerateId: true }).id).not.toBe(p.id)
  })
  it('rejects invalid json and foreign files with readable errors', () => {
    expect(() => parseProfile('{nope')).toThrow(ProfileImportError)
    expect(() => parseProfile('{"hello":1}')).toThrow(/AMBIENT/)
  })
  it('rejects out-of-range vertices', () => {
    const p = createKitchenDemo()
    p.surfaces[0]!.vertices[0] = { x: 4, y: 0 }
    expect(() => parseProfile(serializeProfile(p))).toThrow(ProfileImportError)
  })
  it('migrates v1 profiles', () => {
    const p = createProfile('legacy') as unknown as Record<string, unknown>
    delete p.output
    delete p.backdrop
    p.schemaVersion = 1
    p.aspect = 4 / 3
    const text = JSON.stringify({ app: 'ambient', kind: 'profile', exportedAt: 1, profile: p })
    const out = parseProfile(text)
    expect(out.schemaVersion).toBe(2)
    expect(out.output.width / out.output.height).toBeCloseTo(4 / 3, 1)
  })
  it('swaps retired visuals in saved profiles for their replacement', () => {
    const p = { ...createKitchenArt(), visualId: 'danzantes' }
    p.surfaces[0]!.visualId = 'danzantes'
    const out = parseProfile(serializeProfile(p))
    expect(out.visualId).toBe('fuji-neon')
    expect(out.surfaces[0]!.visualId).toBe('fuji-neon')
  })
  it('rejects newer versions', () => {
    const p = { ...createProfile('x'), schemaVersion: 99 }
    expect(() => parseProfile(JSON.stringify({ app: 'ambient', kind: 'profile', exportedAt: 1, profile: p }))).toThrow(/versión/)
  })
})

describe('persistence', () => {
  beforeEach(async () => {
    resetStoresForTest()
    const { clear } = await import('idb-keyval')
    const { getStores } = await import('@/lib/storage')
    await clear(getStores().profiles)
    await clear(getStores().media)
  })
  it('saves, lists and deletes profiles', async () => {
    const a = createProfile('A')
    await saveProfile(a)
    await saveProfile(createKitchenDemo())
    expect((await listProfiles()).map((p) => p.name).sort()).toEqual(['A', 'Kitchen Demo'])
    await deleteProfile(a.id)
    expect(await listProfiles()).toHaveLength(1)
  })
  it('ignores corrupt records', async () => {
    const { idb, getStores } = await import('@/lib/storage')
    await idb.set('bad', { junk: true }, getStores().profiles)
    await saveProfile(createProfile('ok'))
    expect(await listProfiles()).toHaveLength(1)
  })
  it('la foto de la pared se borra con su perfil, y no con uno que no se pudo leer', async () => {
    const p = createProfile('Living')
    const photo = { blob: new Blob(['jpg']), width: 4, height: 3, pins: [] }
    await savePhoto({ ...photo, profileId: p.id })
    await savePhoto({ ...photo, profileId: 'borrado' })
    await savePhoto({ ...photo, profileId: 'ilegible' })
    await saveProfile(p)
    await idb.set('ilegible', { schemaVersion: 99 }, getStores().profiles)
    await sweepPhotos()
    expect((await getPhoto(p.id))?.width).toBe(4)
    expect(await getPhoto('ilegible')).toBeDefined()
    expect(await getPhoto('borrado')).toBeUndefined()
  })
  it('stores media blobs', async () => {
    await saveMedia({ id: 'm1', name: 'a.png', type: 'image', mime: 'image/png', size: 3, blob: new Blob(['abc']), createdAt: 1 })
    expect((await listMedia())[0]?.name).toBe('a.png')
    expect((await getMedia('m1'))?.size).toBe(3)
  })
})

describe('visual selection', () => {
  const pool = ['a', 'b', 'c']
  it('advances sequentially and wraps', () => {
    expect(pickNext({ current: 'a', pool, shuffle: false })).toBe('b')
    expect(pickNext({ current: 'c', pool, shuffle: false })).toBe('a')
    expect(pickPrevious('a', pool)).toBe('c')
  })
  it('shuffle never repeats current', () => {
    for (let i = 0; i < 20; i++) expect(pickNext({ current: 'b', pool, shuffle: true, rng: () => Math.random() })).not.toBe('b')
  })
  it('catalog has core, ASCII and credited third-party visuals', () => {
    expect(VISUALS).toHaveLength(22)
    expect(buildPool({ playlist: [], favorites: [], favoritesOnly: false })).toHaveLength(22)
  })
  it('every third-party visual credits its author, license and source', () => {
    const credited = VISUALS.filter((v) => v.credit)
    expect(credited).toHaveLength(6)
    for (const v of credited) {
      expect(v.credit?.author).toBeTruthy()
      expect(v.credit?.url).toMatch(/^https:\/\/www\.shadertoy\.com\/view\//)
      expect(['CC BY-NC-SA 3.0', 'CC BY-NC-SA 4.0', 'MIT']).toContain(v.credit?.license)
    }
  })
  it('playlist and favorites prioritize', () => {
    expect(buildPool({ playlist: ['aurora', 'nope'], favorites: [], favoritesOnly: false })).toEqual(['aurora'])
    expect(buildPool({ playlist: [], favorites: ['nebula'], favoritesOnly: true })).toEqual(['nebula'])
    expect(buildPool({ playlist: [], favorites: [], favoritesOnly: true })).toHaveLength(22)
  })
  it('toggles favorites', () => {
    expect(toggleFavorite([], 'x')).toEqual(['x'])
    expect(toggleFavorite(['x'], 'x')).toEqual([])
  })
})

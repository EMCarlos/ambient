import { create } from 'zustand'
import { createSurface, duplicateSurface, moveVertex, newId, translateSurface } from '@/engine/mapping/geometry'
import { History } from '@/engine/mapping/history'
import type { Surface, SurfaceKind, Vec2 } from '@/engine/mapping/types'
import { createKitchenArt, createKitchenDemo, KITCHEN_ART_ID, KITCHEN_DEMO_ID } from '@/profiles/kitchenDemo'
import { createProfile } from '@/profiles/factory'
import { PRESET_BY_ID, type GradePresetId } from '@/profiles/presets'
import { deleteMedia, deleteProfile, listMedia, listProfiles, saveMedia, saveProfile } from '@/profiles/repository'
import { parseProfile, serializeProfile } from '@/profiles/serialize'
import { copyName, MAX_NAME, type Profile } from '@/profiles/schema'
import { loadPrefs, requestPersistence, savePrefs } from '@/lib/storage'
import { buildPool, pickNext, pickPrevious, toggleFavorite } from '@/engine/visuals/selection'
import { isMediaId, resolveParams } from '@/engine/visuals/meta'
import type { ShowPatch } from '@/connection/link'
import type { VisualParams } from '@/engine/visuals/types'
import { DEFAULT_SETTINGS, SLEEP_MINUTES, type Calibration, type EngineStatus, type Guide, type MediaInfo, type Pattern, type Screen, type Settings } from './types'

export interface ToastAction { label: string; run: () => void }

const history = new History<Surface[]>(50)
const pendingMediaDeletes = new Map<string, ReturnType<typeof setTimeout>>()
const clone = <T,>(v: T): T => structuredClone(v)

export interface AppStore {
  ready: boolean
  screen: Screen
  engineStatus: EngineStatus
  profiles: Profile[]
  profile: Profile
  media: MediaInfo[]
  settings: Settings
  selectedSurfaceId: string | null
  canUndo: boolean
  canRedo: boolean
  playing: boolean
  blackout: boolean
  studioMode: 'edit' | 'preview'
  calibration: Calibration
  /** Guide sent by the iPhone while this device is the projector. */
  receivedGuide: Guide
  fps: number
  toast: string | null
  toastAction: ToastAction | null
  sleepAt: number | null
  sleepMinutes: number
  startSleep: (minutes: number | null) => void

  hydrate: () => Promise<void>
  go: (screen: Screen) => void
  setToast: (msg: string | null, action?: ToastAction) => void
  setEngineStatus: (s: EngineStatus) => void
  setFps: (n: number) => void
  patchSettings: (p: Partial<Settings>) => void

  // profiles
  selectProfile: (id: string) => void
  newProfile: (name: string) => Profile
  renameProfile: (name: string) => void
  duplicateProfile: () => void
  removeProfile: (id: string) => void
  exportProfile: () => string
  importProfile: (text: string) => Profile
  patchProfile: (p: Partial<Profile>) => void
  setGradePreset: (id: GradePresetId) => void

  // mapping
  select: (id: string | null) => void
  addSurface: (kind: SurfaceKind) => Surface
  updateSurface: (id: string, patch: Partial<Surface>, record?: boolean) => void
  dragVertex: (id: string, index: number, to: Vec2) => void
  dragSurface: (id: string, dx: number, dy: number) => void
  removeSurface: (id: string) => void
  duplicateSurfaceById: (id: string) => void
  reorderSurface: (id: string, dir: -1 | 1) => void
  beginEdit: () => void
  undo: () => void
  redo: () => void

  // playback / visuals
  setVisual: (id: string) => void
  setVisualParams: (visualId: string, patch: Partial<VisualParams>) => void
  nextVisual: (dir?: 1 | -1) => void
  randomVisual: () => void
  toggleFavorite: (id: string) => void
  setPlaying: (v: boolean) => void
  setBlackout: (v: boolean) => void
  setStudioMode: (m: 'edit' | 'preview') => void
  setCalibration: (p: Partial<Calibration>) => void
  setPattern: (p: Pattern) => void

  // projector link
  applyScene: (profile: Profile, pool: string[]) => void
  applyShow: (patch: ShowPatch) => void

  addMedia: (file: File) => Promise<MediaInfo>
  removeMedia: (id: string) => Promise<void>
}

/** Ids the rotation picks from. The projector follows the iPhone's list, minus files that have not arrived. */
export function rotationPool({ screen, profile, settings, media }: Pick<AppStore, 'screen' | 'profile' | 'settings' | 'media'>): string[] {
  const own = media.map((m) => `media:${m.id}`)
  if (screen === 'receiver' && settings.receivedPool) return settings.receivedPool.filter((id) => !isMediaId(id) || own.includes(id))
  return buildPool({ playlist: profile.playback.playlist, favorites: settings.favorites, favoritesOnly: settings.favoritesOnly, extra: own })
}

let persistTimer: ReturnType<typeof setTimeout> | undefined
const schedulePersist = (get: () => AppStore) => {
  clearTimeout(persistTimer)
  persistTimer = setTimeout(() => {
    const { profile, ready } = get()
    if (ready) void saveProfile(profile)
  }, 300)
}

/** The Settings option that covers a timer this device did not start. */
const sleepOption = (leftMs: number) => SLEEP_MINUTES.find((m) => m * 60_000 >= leftMs) ?? SLEEP_MINUTES.at(-1)!

const initialProfile = createKitchenDemo()

export const useStore = create<AppStore>((set, get) => {
  /** Applies a profile edit, persists it and keeps the profiles list in sync. */
  const mutate = (fn: (p: Profile) => Profile) => {
    const next = { ...fn(get().profile), updatedAt: Date.now() }
    set((s) => ({ profile: next, profiles: s.profiles.map((p) => (p.id === next.id ? next : p)) }))
    schedulePersist(get)
  }
  const setHistoryFlags = () => set({ canUndo: history.canUndo, canRedo: history.canRedo })

  return {
    ready: false,
    screen: 'home',
    engineStatus: 'booting',
    profiles: [initialProfile],
    profile: initialProfile,
    media: [],
    settings: loadPrefs(DEFAULT_SETTINGS),
    selectedSurfaceId: null,
    canUndo: false,
    canRedo: false,
    playing: true,
    blackout: false,
    studioMode: 'edit',
    calibration: { pattern: 'none', borders: true, ids: true },
    receivedGuide: { pattern: 'none', borders: false },
    fps: 0,
    toast: null,
    toastAction: null,
    sleepAt: null,
    sleepMinutes: 0,
    startSleep: (minutes) => set({ sleepAt: minutes ? Date.now() + minutes * 60_000 : null, sleepMinutes: minutes ?? 0 }),

    async hydrate() {
      void requestPersistence()
      let profiles = await listProfiles().catch(() => [] as Profile[])
      if (!profiles.some((p) => p.id === KITCHEN_DEMO_ID)) {
        const demo = createKitchenDemo()
        profiles = [demo, ...profiles]
        void saveProfile(demo)
      }
      if (!profiles.some((p) => p.id === KITCHEN_ART_ID)) {
        const art = createKitchenArt()
        profiles = [...profiles, art]
        void saveProfile(art)
      }
      const media = await listMedia().catch(() => [] as MediaInfo[])
      const last = get().settings.lastProfileId
      const profile = profiles.find((p) => p.id === last) ?? profiles[0]!
      history.clear()
      set({ profiles, profile, media, ready: true, canUndo: false, canRedo: false })
    },

    go: (screen) => set({ screen }),
    setToast: (toast, action) => set({ toast, toastAction: action ?? null }),
    setEngineStatus: (engineStatus) => set({ engineStatus }),
    setFps: (fps) => set({ fps }),
    patchSettings(p) {
      const settings = { ...get().settings, ...p }
      set({ settings })
      savePrefs(settings)
    },

    selectProfile(id) {
      const p = get().profiles.find((x) => x.id === id)
      if (!p) return
      history.clear()
      set({ profile: p, selectedSurfaceId: null, canUndo: false, canRedo: false })
      get().patchSettings({ lastProfileId: id })
    },
    newProfile(name) {
      const p = createProfile(name.trim().slice(0, MAX_NAME) || 'Nuevo perfil')
      set((s) => ({ profiles: [...s.profiles, p] }))
      void saveProfile(p)
      get().selectProfile(p.id)
      return p
    },
    renameProfile(name) {
      mutate((p) => ({ ...p, name: name.trim().slice(0, MAX_NAME) || p.name }))
    },
    duplicateProfile() {
      const src = get().profile
      const copy: Profile = { ...clone(src), id: newId('prof'), name: copyName(src.name), createdAt: Date.now() }
      set((s) => ({ profiles: [...s.profiles, copy] }))
      void saveProfile(copy)
      get().selectProfile(copy.id)
    },
    removeProfile(id) {
      const { profiles } = get()
      if (profiles.length <= 1) return
      const removed = profiles.find((p) => p.id === id)
      const wasActive = get().profile.id === id
      const rest = profiles.filter((p) => p.id !== id)
      set({ profiles: rest })
      void deleteProfile(id)
      if (wasActive) get().selectProfile(rest[0]!.id)
      if (removed) {
        get().setToast(`Perfil “${removed.name}” eliminado.`, {
          label: 'Deshacer',
          run: () => {
            set((s) => ({ profiles: [...s.profiles, removed].sort((a, b) => a.createdAt - b.createdAt) }))
            void saveProfile(removed)
            if (wasActive) get().selectProfile(removed.id)
          },
        })
      }
    },
    exportProfile: () => serializeProfile(get().profile),
    importProfile(text) {
      const p = parseProfile(text, { regenerateId: true })
      set((s) => ({ profiles: [...s.profiles, p] }))
      void saveProfile(p)
      get().selectProfile(p.id)
      return p
    },
    patchProfile: (patch) => mutate((p) => ({ ...p, ...patch })),
    setGradePreset(id) {
      const preset = PRESET_BY_ID.get(id)
      if (!preset) return
      mutate((p) => ({ ...p, gradePreset: id, grade: clone(preset.grade) }))
    },

    select: (id) => set({ selectedSurfaceId: id }),
    beginEdit() {
      history.push(clone(get().profile.surfaces))
      setHistoryFlags()
    },
    addSurface(kind) {
      get().beginEdit()
      const n = get().profile.surfaces.length + 1
      const s = createSurface(kind, `Superficie ${n}`)
      const off = ((n - 1) % 5) * 0.04
      s.vertices = s.vertices.map((v) => ({ x: Math.min(1, v.x - 0.1 + off), y: Math.min(1, v.y - 0.05 + off) }))
      mutate((p) => ({ ...p, surfaces: [...p.surfaces, s] }))
      set({ selectedSurfaceId: s.id })
      return s
    },
    updateSurface(id, patch, record = false) {
      if (record) get().beginEdit()
      mutate((p) => ({ ...p, surfaces: p.surfaces.map((s) => (s.id === id ? { ...s, ...patch } : s)) }))
    },
    dragVertex(id, index, to) {
      mutate((p) => ({ ...p, surfaces: p.surfaces.map((s) => (s.id === id ? moveVertex(s, index, to) : s)) }))
    },
    dragSurface(id, dx, dy) {
      mutate((p) => ({ ...p, surfaces: p.surfaces.map((s) => (s.id === id ? translateSurface(s, dx, dy) : s)) }))
    },
    removeSurface(id) {
      get().beginEdit()
      mutate((p) => ({ ...p, surfaces: p.surfaces.filter((s) => s.id !== id) }))
      if (get().selectedSurfaceId === id) set({ selectedSurfaceId: null })
    },
    duplicateSurfaceById(id) {
      const src = get().profile.surfaces.find((s) => s.id === id)
      if (!src) return
      get().beginEdit()
      const copy = { ...duplicateSurface(src), name: copyName(src.name) }
      mutate((p) => ({ ...p, surfaces: [...p.surfaces, copy] }))
      set({ selectedSurfaceId: copy.id })
    },
    reorderSurface(id, dir) {
      get().beginEdit()
      mutate((p) => {
        const arr = [...p.surfaces]
        const i = arr.findIndex((s) => s.id === id)
        const j = i + dir
        if (i < 0 || j < 0 || j >= arr.length) return p
        ;[arr[i], arr[j]] = [arr[j]!, arr[i]!]
        return { ...p, surfaces: arr }
      })
    },
    undo() {
      const prev = history.undo(clone(get().profile.surfaces))
      if (prev) mutate((p) => ({ ...p, surfaces: prev }))
      setHistoryFlags()
    },
    redo() {
      const next = history.redo(clone(get().profile.surfaces))
      if (next) mutate((p) => ({ ...p, surfaces: next }))
      setHistoryFlags()
    },

    setVisual: (id) => mutate((p) => ({ ...p, visualId: id })),
    setVisualParams(visualId, patch) {
      mutate((p) => ({ ...p, visualParams: { ...p.visualParams, [visualId]: { ...resolveParams(visualId, p.visualParams[visualId]), ...patch } } }))
    },
    nextVisual(dir = 1) {
      const { profile } = get()
      const pool = rotationPool(get())
      const id = dir === 1 ? pickNext({ current: profile.visualId, pool, shuffle: profile.playback.shuffle }) : pickPrevious(profile.visualId, pool)
      get().setVisual(id)
    },
    randomVisual() {
      get().setVisual(pickNext({ current: get().profile.visualId, pool: rotationPool(get()), shuffle: true }))
    },
    toggleFavorite: (id) => get().patchSettings({ favorites: toggleFavorite(get().settings.favorites, id) }),
    setPlaying: (playing) => set({ playing }),
    setBlackout: (blackout) => set({ blackout }),
    setStudioMode: (studioMode) => set({ studioMode }),
    setCalibration: (p) => set((s) => ({ calibration: { ...s.calibration, ...p } })),
    setPattern: (pattern) => set((s) => ({ calibration: { ...s.calibration, pattern } })),

    applyScene(scene, pool) {
      const { profile: current, settings } = get()
      const profile = { ...scene, visualId: current.visualId }
      if (profile.id !== current.id) history.clear()
      set((s) => ({ profile, profiles: s.profiles.some((p) => p.id === profile.id) ? s.profiles.map((p) => (p.id === profile.id ? profile : p)) : [...s.profiles, profile] }))
      schedulePersist(get)
      if (settings.lastProfileId !== profile.id || settings.receivedPool?.join() !== pool.join()) get().patchSettings({ lastProfileId: profile.id, receivedPool: pool })
    },
    /** One `set`, so nobody observes or reports half a patch. */
    applyShow({ visualId, sleepAt, ...rest }) {
      const current = get().profile
      const changed = visualId !== undefined && visualId !== current.visualId
      const profile = changed ? { ...current, visualId, updatedAt: Date.now() } : current
      set((s) => ({
        ...rest,
        ...(changed && { profile, profiles: s.profiles.map((p) => (p.id === profile.id ? profile : p)) }),
        ...(sleepAt !== undefined && { sleepAt, sleepMinutes: sleepAt === null ? 0 : s.sleepMinutes || sleepOption(sleepAt - Date.now()) }),
      }))
      if (changed) schedulePersist(get)
    },

    async addMedia(file) {
      const type = file.type.startsWith('video/') ? 'video' : file.type.startsWith('image/') ? 'image' : null
      if (!type) throw new Error('Formato no compatible. Usa imágenes o videos MP4.')
      if (file.size > 150 * 1024 * 1024) throw new Error('El archivo supera los 150 MB.')
      const info: MediaInfo = { id: newId('media'), name: file.name, type, mime: file.type, size: file.size, createdAt: Date.now() }
      await saveMedia({ ...info, blob: file })
      set((s) => ({ media: [...s.media, info] }))
      return info
    },
    async removeMedia(id) {
      const removed = get().media.find((m) => m.id === id)
      const wasActive = get().profile.visualId === `media:${id}`
      set((s) => ({ media: s.media.filter((m) => m.id !== id) }))
      if (wasActive) get().setVisual('liquid-dreams')
      clearTimeout(pendingMediaDeletes.get(id))
      pendingMediaDeletes.set(id, setTimeout(() => { pendingMediaDeletes.delete(id); void deleteMedia(id) }, 6000))
      if (removed) {
        get().setToast(`“${removed.name}” eliminado.`, {
          label: 'Deshacer',
          run: () => {
            clearTimeout(pendingMediaDeletes.get(id))
            pendingMediaDeletes.delete(id)
            set((s) => ({ media: [...s.media, removed] }))
            if (wasActive) get().setVisual(`media:${id}`)
          },
        })
      }
    },
  }
})

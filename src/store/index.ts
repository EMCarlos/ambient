import { create } from 'zustand'
import { clampPoint, createSurface, duplicateSurface, fullScreen, isFullScreen, middleQuad, moveVertex, newId, translateSurface } from '@/engine/mapping/geometry'
import { History } from '@/engine/mapping/history'
import { orderCorners } from '@/engine/mapping/photo'
import type { Surface, Vec2 } from '@/engine/mapping/types'
import { createKitchenArt, createKitchenDemo, KITCHEN_ART_ID, KITCHEN_DEMO_ID } from '@/profiles/kitchenDemo'
import { createProfile } from '@/profiles/factory'
import { PRESET_BY_ID, type GradePresetId } from '@/profiles/presets'
import { deleteMedia, deleteProfile, listMedia, listProfiles, saveMedia, saveProfile } from '@/profiles/repository'
import { sweepPhotos } from '@/profiles/photos'
import { parseProfile, serializeProfile } from '@/profiles/serialize'
import { copyName, MAX_NAME, MAX_SURFACES, MAX_VERTICES, type Profile } from '@/profiles/schema'
import { loadPrefs, requestPersistence, savePrefs } from '@/lib/storage'
import { buildPool, pickNext, pickPrevious, toggleFavorite } from '@/engine/visuals/selection'
import { isMediaId, resolveParams } from '@/engine/visuals/meta'
import type { ShowPatch } from '@/connection/link'
import { NO_GUIDE } from '@/engine/renderer/guide'
import { ownVisual } from '@/engine/renderer/ownVisuals'
import type { VisualParams } from '@/engine/visuals/types'
import { DEFAULT_SETTINGS, SLEEP_MINUTES, type Calibration, type Draft, type EngineStatus, type Guide, type MediaInfo, type Pattern, type Screen, type Settings } from './types'

export interface ToastAction { label: string; run: () => void }

/** `visualId` is null when the change was not about the visual of the scene, which the rotation may have moved since. */
type Mapping = Pick<Profile, 'surfaces' | 'mode'> & { visualId: string | null }
const history = new History<Mapping>(50)
const pendingMediaDeletes = new Map<string, ReturnType<typeof setTimeout>>()
const clone = <T,>(v: T): T => structuredClone(v)
const mappingOf = ({ surfaces, mode, visualId }: Profile, scene = false): Mapping => clone({ surfaces, mode, visualId: scene ? visualId : null })

export interface AppStore {
  ready: boolean
  screen: Screen
  engineStatus: EngineStatus
  profiles: Profile[]
  profile: Profile
  media: MediaInfo[]
  settings: Settings
  selectedSurfaceId: string | null
  /** Corner of the selected surface that is being adjusted, or null for all of it. */
  selectedVertex: number | null
  draft: Draft | null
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
  select: (id: string | null, vertex?: number | null) => void
  startDraft: (kind: Draft['kind']) => void
  setDraftPoints: (points: Vec2[]) => void
  cancelDraft: () => void
  /** Turns the draft into a surface. False when its corners do not make one, and then the draft stays. */
  finishDraft: () => boolean
  /** A new surface near the middle of the picture. */
  addSurface: () => void
  /** Selects the surface that covers the whole screen, or adds it behind the others. */
  coverScreen: () => void
  updateSurface: (id: string, patch: Partial<Surface>, record?: boolean) => void
  dragVertex: (id: string, index: number, to: Vec2) => void
  dragSurface: (id: string, dx: number, dy: number) => void
  removeSurface: (id: string) => void
  duplicateSurfaceById: (id: string) => void
  reorderSurface: (id: string, dir: -1 | 1) => void
  beginEdit: () => void
  /** Drops the edit in progress, as if it had never begun. */
  cancelEdit: () => void
  undo: () => void
  redo: () => void
  /** Gives a surface its own visual. `null` returns it to the one of the scene. */
  setSurfaceVisual: (id: string, visualId: string | null) => void
  /** Shows the same visual on every surface. */
  shareVisual: (visualId: string) => void

  // playback / visuals
  setVisual: (id: string) => void
  /** The user picks a visual for the scene. Says so when no surface would show it. */
  chooseVisual: (id: string) => void
  setVisualParams: (visualId: string, patch: Partial<VisualParams>) => void
  /** The visual that `nextVisual` would bring. With shuffle on it is a new draw each time. */
  peekVisual: (dir: 1 | -1) => string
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

/** The surface every profile starts with, still untouched. The first drawn one replaces it, or nothing would seem to change. */
const isStarter = (s: Surface) => {
  const { id: _id, ...untouched } = fullScreen()
  return Object.entries(untouched).every(([key, value]) => JSON.stringify(s[key as keyof Surface]) === JSON.stringify(value))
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
  const restore = (entry: Mapping | undefined) => {
    if (entry) mutate((p) => ({ ...p, ...entry, visualId: entry.visualId ?? p.visualId }))
    setHistoryFlags()
  }
  const setHistoryFlags = () => set({ canUndo: history.canUndo, canRedo: history.canRedo })
  const insert = (make: (names: string[]) => Surface, replaceStarter = false) => {
    const { surfaces } = get().profile
    const kept = replaceStarter && surfaces.length === 1 && isStarter(surfaces[0]!) ? [] : surfaces
    if (surfaces.length >= MAX_SURFACES) { get().setToast(`Un perfil admite hasta ${MAX_SURFACES} superficies.`); return }
    get().beginEdit()
    const s = make(surfaces.map((x) => x.name))
    mutate((p) => ({ ...p, surfaces: isFullScreen(s) ? [s, ...kept] : [...kept, s] }))
    get().select(s.id)
  }
  const nextName = (taken: string[]) => {
    let n = 1
    while (taken.includes(`Superficie ${n}`)) n++
    return `Superficie ${n}`
  }

  return {
    ready: false,
    screen: 'home',
    engineStatus: 'booting',
    profiles: [initialProfile],
    profile: initialProfile,
    media: [],
    settings: loadPrefs(DEFAULT_SETTINGS),
    selectedSurfaceId: null,
    selectedVertex: null,
    draft: null,
    canUndo: false,
    canRedo: false,
    playing: true,
    blackout: false,
    studioMode: 'edit',
    calibration: { pattern: 'none', borders: true, ids: true, marks: false },
    receivedGuide: NO_GUIDE,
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
      void sweepPhotos().catch(() => undefined)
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
      set({ profile: p, selectedSurfaceId: null, selectedVertex: null, draft: null, canUndo: false, canRedo: false })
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

    select: (id, vertex = null) => set({ selectedSurfaceId: id, selectedVertex: vertex }),
    beginEdit() {
      history.push(mappingOf(get().profile))
      setHistoryFlags()
    },
    cancelEdit: () => restore(history.cancel()),
    startDraft: (kind) => set({ draft: { kind, points: [] }, selectedSurfaceId: null, selectedVertex: null }),
    setDraftPoints(points) {
      const { draft } = get()
      if (draft) set({ draft: { ...draft, points: points.slice(0, draft.kind === 'quad' ? 4 : MAX_VERTICES).map(clampPoint) } })
    },
    cancelDraft: () => set({ draft: null }),
    finishDraft() {
      const { draft } = get()
      if (!draft) return false
      const vertices = draft.kind === 'quad' ? orderCorners(draft.points) : draft.points.length > 2 && draft.points
      if (!vertices) return false
      set({ draft: null })
      insert((taken) => createSurface(draft.kind, nextName(taken), vertices), true)
      return true
    },
    addSurface: () => insert((taken) => createSurface('quad', nextName(taken), middleQuad(taken.length))),
    coverScreen() {
      const known = get().profile.surfaces.find(isFullScreen)
      if (known) get().select(known.id)
      else insert(fullScreen)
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
      if (get().selectedSurfaceId === id) get().select(null)
    },
    duplicateSurfaceById(id) {
      const src = get().profile.surfaces.find((s) => s.id === id)
      if (!src) return
      insert(() => ({ ...duplicateSurface(src), name: copyName(src.name) }))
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
      restore(history.undo((prev) => mappingOf(get().profile, prev.visualId !== null)))
    },
    redo() {
      restore(history.redo((next) => mappingOf(get().profile, next.visualId !== null)))
    },
    setSurfaceVisual(id, visualId) {
      get().beginEdit()
      // While everything shared one visual, what each surface had assigned was not on the wall.
      mutate((p) => ({ ...p, mode: 'independent', surfaces: p.surfaces.map((s) => (s.id === id ? { ...s, visualId } : p.mode === 'span' ? { ...s, visualId: null } : s)) }))
    },
    shareVisual(visualId) {
      const { profile } = get()
      if (profile.mode === 'span' && profile.visualId === visualId) return
      history.push(mappingOf(profile, true))
      setHistoryFlags()
      mutate((p) => ({ ...p, mode: 'span', visualId, surfaces: p.surfaces.map((s) => ({ ...s, visualId: null })) }))
    },

    setVisual: (id) => mutate((p) => ({ ...p, visualId: id })),
    chooseVisual(id) {
      get().setVisual(id)
      const { profile } = get()
      const lit = profile.surfaces.filter((s) => s.visible && !s.mask)
      if (lit.length && lit.every((s) => ownVisual(profile, s))) get().setToast('Cada superficie tiene su propio visual.', { label: 'Usar este en todas', run: () => get().shareVisual(id) })
    },
    setVisualParams(visualId, patch) {
      mutate((p) => ({ ...p, visualParams: { ...p.visualParams, [visualId]: { ...resolveParams(visualId, p.visualParams[visualId]), ...patch } } }))
    },
    peekVisual(dir) {
      const { profile } = get()
      const pool = rotationPool(get())
      return dir === 1 ? pickNext({ current: profile.visualId, pool, shuffle: profile.playback.shuffle }) : pickPrevious(profile.visualId, pool)
    },
    nextVisual: (dir = 1) => get().setVisual(get().peekVisual(dir)),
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
      const users = get().profile.surfaces.filter((s) => s.visualId === `media:${id}`).map((s) => s.id)
      const assign = (visualId: string | null) => {
        if (users.length) mutate((p) => ({ ...p, surfaces: p.surfaces.map((s) => (users.includes(s.id) ? { ...s, visualId } : s)) }))
      }
      set((s) => ({ media: s.media.filter((m) => m.id !== id) }))
      assign(null)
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
            assign(`media:${id}`)
            if (wasActive) get().setVisual(`media:${id}`)
          },
        })
      }
    },
  }
})

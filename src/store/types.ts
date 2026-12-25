import type { Vec2 } from '@/engine/mapping/types'
import type { Profile } from '@/profiles/schema'
import type { MediaInfo } from '@/profiles/repository'

export type Quality = 'auto' | 'low' | 'medium' | 'high'
export type Pattern = 'none' | 'grid' | 'red' | 'green' | 'blue' | 'white'
export type Screen = 'home' | 'library' | 'studio' | 'settings' | 'projection' | 'receiver' | 'onboarding'
export type EngineStatus = 'booting' | 'ok' | 'lost' | 'unsupported' | 'error'

export interface Settings {
  quality: Quality
  fps: 30 | 60
  lowPower: boolean
  showFps: boolean
  snapGrid: boolean
  gridStep: number
  snapVertices: boolean
  favorites: string[]
  favoritesOnly: boolean
  onboardingDone: boolean
  audioReactive: boolean
  lastProfileId: string | null
  homeView: 'room' | 'flat'
  /** Shows the wall photo, or the demo kitchen, behind the surfaces in Mapping Studio. */
  studioBackdrop: boolean
  /** Rotation list sent by the iPhone. Only used while this device is the projector. */
  receivedPool: string[] | null
}

export const DEFAULT_SETTINGS: Settings = {
  quality: 'auto',
  fps: 60,
  lowPower: false,
  showFps: false,
  snapGrid: false,
  gridStep: 0.05,
  snapVertices: true,
  favorites: [],
  favoritesOnly: false,
  onboardingDone: false,
  audioReactive: false,
  lastProfileId: null,
  homeView: 'room',
  studioBackdrop: true,
  receivedPool: null,
}

export const SLEEP_MINUTES = [15, 30, 60, 120]

export interface Calibration {
  pattern: Pattern
  borders: boolean
  ids: boolean
  /** The wall shows the four numbered marks, to take a photo of them. */
  marks: boolean
}

/** Calibration help drawn over the visuals. */
export interface Guide {
  pattern: Pattern
  borders: boolean
  marks: boolean
  /** Surface being adjusted, and which of its corners. */
  surfaceId: string | null
  corner: number | null
  /** Corners touched so far of a surface that does not exist yet. */
  points: Vec2[]
}

/** A surface being drawn corner by corner. */
export interface Draft {
  kind: 'quad' | 'poly'
  points: Vec2[]
}

export type { Profile, MediaInfo }

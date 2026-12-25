import { fullScreen, newId } from '@/engine/mapping/geometry'
import { DEFAULT_VISUAL_ID } from '@/engine/visuals/meta'
import { PRESET_BY_ID } from './presets'
import { SCHEMA_VERSION, type Profile } from './schema'

export function createProfile(name: string, overrides: Partial<Profile> = {}): Profile {
  const now = Date.now()
  return {
    schemaVersion: SCHEMA_VERSION,
    id: newId('prof'),
    name,
    createdAt: now,
    updatedAt: now,
    output: { width: 1280, height: 720 },
    mode: 'span',
    surfaces: [fullScreen()],
    visualId: DEFAULT_VISUAL_ID,
    visualParams: {},
    gradePreset: 'standard',
    grade: structuredClone(PRESET_BY_ID.get('standard')!.grade),
    backdrop: false,
    playback: { autoplay: false, intervalSec: 60, crossfadeSec: 2, shuffle: false, playlist: [], sleepMinutes: null },
    ...overrides,
  }
}

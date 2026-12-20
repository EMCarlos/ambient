import { RETIRED_VISUALS } from '@/engine/visuals/meta'
import { SCHEMA_VERSION } from './schema'

type Raw = Record<string, unknown>

/** Each migration upgrades from version N to N+1. */
const MIGRATIONS: Record<number, (p: Raw) => Raw> = {
  1: (p) => {
    const { aspect, ...rest } = p as Raw & { aspect?: number }
    const height = 720
    const width = Math.round(height * (typeof aspect === 'number' && aspect > 0 ? aspect : 16 / 9))
    return {
      ...rest,
      output: rest.output ?? { width, height },
      backdrop: rest.backdrop ?? false,
      schemaVersion: 2,
    }
  },
}

export function migrateProfile(raw: unknown): unknown {
  if (typeof raw !== 'object' || raw === null) return raw
  let p = raw as Raw
  let v = typeof p.schemaVersion === 'number' ? p.schemaVersion : 1
  if (v > SCHEMA_VERSION) throw new Error(`El perfil es de una versión más nueva (${v}). Actualiza AMBIENT.`)
  while (v < SCHEMA_VERSION) {
    const step = MIGRATIONS[v]
    if (!step) throw new Error(`No hay migración desde la versión ${v}`)
    p = step(p)
    v = p.schemaVersion as number
  }
  return retireVisuals(p)
}

/** Points saved profiles and surfaces at the replacement for any visual removed from the catalog. */
function retireVisuals(p: Raw): Raw {
  const swap = (id: unknown) => (typeof id === 'string' && id in RETIRED_VISUALS ? RETIRED_VISUALS[id] : id)
  const surfaces = Array.isArray(p.surfaces) ? p.surfaces.map((s: Raw) => (s && typeof s === 'object' ? { ...s, visualId: swap(s.visualId) } : s)) : p.surfaces
  return { ...p, visualId: swap(p.visualId), surfaces }
}

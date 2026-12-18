import { newId } from '@/engine/mapping/geometry'
import { migrateProfile } from './migrations'
import { exportSchema, profileSchema, SCHEMA_VERSION, type Profile } from './schema'

export class ProfileImportError extends Error {}

export function serializeProfile(profile: Profile): string {
  return JSON.stringify({ app: 'ambient', kind: 'profile', exportedAt: Date.now(), profile }, null, 2)
}

/** Parses, migrates and validates an exported profile. Throws ProfileImportError with a readable message. */
export function parseProfile(text: string, opts: { regenerateId?: boolean } = {}): Profile {
  let json: unknown
  try {
    json = JSON.parse(text)
  } catch {
    throw new ProfileImportError('El archivo no es un JSON válido.')
  }
  const wrapper = exportSchema.safeParse(json)
  if (!wrapper.success) throw new ProfileImportError('El archivo no parece un perfil exportado por AMBIENT.')
  let migrated: unknown
  try {
    migrated = migrateProfile(wrapper.data.profile)
  } catch (e) {
    throw new ProfileImportError(e instanceof Error ? e.message : 'No se pudo migrar el perfil.')
  }
  const parsed = profileSchema.safeParse(migrated)
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    throw new ProfileImportError(`Perfil inválido en "${issue?.path.join('.') ?? ''}": ${issue?.message ?? 'error'}`)
  }
  const p = parsed.data
  return opts.regenerateId ? { ...p, id: newId('prof'), updatedAt: Date.now() } : p
}

export { SCHEMA_VERSION }

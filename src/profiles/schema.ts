import { z } from 'zod'

export const SCHEMA_VERSION = 2
export const MAX_NAME = 60
export const MAX_SURFACES = 64
export const MAX_VERTICES = 32
/** A name the schema rejects would make the saved profile unreadable. */
export const copyName = (name: string) => `${name.slice(0, MAX_NAME - 6)} copia`

export const vec2Schema = z.object({ x: z.number().min(0).max(1), y: z.number().min(0).max(1) })
const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/)

export const surfaceSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(MAX_NAME),
  kind: z.enum(['rect', 'quad', 'poly']),
  vertices: z.array(vec2Schema).min(3).max(MAX_VERTICES),
  visible: z.boolean(),
  mask: z.boolean(),
  opacity: z.number().min(0).max(1),
  brightness: z.number().min(0).max(3),
  saturation: z.number().min(0).max(3),
  tint: hex,
  visualId: z.string().nullable(),
}).refine((s) => (s.kind === 'poly' ? s.vertices.length >= 3 : s.vertices.length === 4), { message: 'Número de vértices inválido para el tipo de superficie' })

const gradeSchema = z.object({
  gamma: z.number().min(0.3).max(3),
  exposure: z.number().min(0.2).max(3),
  contrast: z.number().min(0.3).max(3),
  rgb: z.tuple([z.number().min(0).max(2), z.number().min(0).max(2), z.number().min(0).max(2)]),
})

const paramsSchema = z.object({
  speed: z.number(), brightness: z.number(), contrast: z.number(), saturation: z.number(), scale: z.number(),
  intensity: z.number(), complexity: z.number(), direction: z.number(), palette: z.number(),
}).partial()

export const profileSchema = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION),
  id: z.string().min(1),
  name: z.string().min(1).max(MAX_NAME),
  createdAt: z.number(),
  updatedAt: z.number(),
  output: z.object({ width: z.number().int().min(160).max(7680), height: z.number().int().min(90).max(4320) }),
  mode: z.enum(['span', 'independent']),
  surfaces: z.array(surfaceSchema).max(MAX_SURFACES),
  visualId: z.string(),
  visualParams: z.record(z.string(), paramsSchema),
  gradePreset: z.enum(['standard', 'dark-wood', 'black-surface', 'bright-neon', 'white-surface', 'custom']),
  grade: gradeSchema,
  backdrop: z.boolean(),
  backdropId: z.enum(['kitchen', 'art']).optional(),
  playback: z.object({
    autoplay: z.boolean(),
    intervalSec: z.number().min(5).max(3600),
    crossfadeSec: z.number().min(0).max(10),
    shuffle: z.boolean(),
    playlist: z.array(z.string()),
    sleepMinutes: z.number().min(1).max(720).nullable(),
  }),
})

export type Profile = z.infer<typeof profileSchema>

export const exportSchema = z.object({
  app: z.literal('ambient'),
  kind: z.literal('profile'),
  exportedAt: z.number(),
  profile: z.unknown(),
})

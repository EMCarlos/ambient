import { z } from 'zod'
import { MAX_VERTICES, profileSchema, vec2Schema } from '@/profiles/schema'

export const PROTOCOL_VERSION = 2
export const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
export const CODE_LENGTH = 6
export const peerIdFor = (code: string) => `ambient-${code.toUpperCase()}`
export const MAX_MEDIA_BYTES = 25 * 1024 * 1024
export const CHUNK_BYTES = 48 * 1024

/** Durations are relative so the two clocks never have to agree. */
const showSchema = z.object({
  visualId: z.string().min(1),
  playing: z.boolean(),
  blackout: z.boolean(),
  sleepInMs: z.number().min(0).nullable(),
  sinceSwitchMs: z.number().min(0),
})

export const messageSchema = z.discriminatedUnion('t', [
  z.object({
    t: z.literal('hello'),
    role: z.enum(['controller', 'receiver']),
    v: z.number(),
    screen: z.object({ width: z.number().positive(), height: z.number().positive() }).optional(),
    show: showSchema.optional(),
    /** Last `show-set` the projector applied, from this or an earlier connection. */
    ack: z.number().int().min(0).default(0),
  }),
  z.object({ t: z.literal('scene'), profile: profileSchema, pool: z.array(z.string()) }),
  z.object({ t: z.literal('show-set'), seq: z.number().int().min(1), patch: showSchema.omit({ sinceSwitchMs: true }).partial() }),
  z.object({ t: z.literal('show'), ack: z.number().int().min(0), show: showSchema }),
  z.object({
    t: z.literal('guide'),
    pattern: z.enum(['none', 'grid', 'red', 'green', 'blue', 'white']),
    borders: z.boolean(),
    // The two devices update on their own, so an older iPhone may not send these.
    marks: z.boolean().default(false),
    surfaceId: z.string().nullable().default(null),
    corner: z.number().int().min(0).nullable().default(null),
    points: z.array(vec2Schema).max(MAX_VERTICES).default([]),
  }),
  z.object({ t: z.literal('ping'), ts: z.number() }),
  z.object({ t: z.literal('pong'), ts: z.number(), fps: z.number().optional() }),
  z.object({ t: z.literal('media-offer'), id: z.string(), name: z.string(), mime: z.string(), size: z.number(), type: z.enum(['image', 'video']) }),
  z.object({ t: z.literal('media-chunk'), id: z.string(), index: z.number().int().min(0), total: z.number().int().min(1), data: z.instanceof(ArrayBuffer).or(z.instanceof(Uint8Array)) }),
  z.object({ t: z.literal('media-reject'), id: z.string(), reason: z.string() }),
  z.object({ t: z.literal('media-want'), id: z.string() }),
  z.object({ t: z.literal('media-have'), id: z.string() }),
])

export type Message = z.infer<typeof messageSchema>
export type MessageOf<T extends Message['t']> = Extract<Message, { t: T }>
export type ShowWire = z.infer<typeof showSchema>
export type ShowPatchWire = MessageOf<'show-set'>['patch']

export function generateCode(rng: () => number = Math.random): string {
  let s = ''
  for (let i = 0; i < CODE_LENGTH; i++) s += CODE_ALPHABET[Math.floor(rng() * CODE_ALPHABET.length)]
  return s
}

export function normalizeCode(input: string): string | null {
  const c = input.toUpperCase().replace(/[^A-Z0-9]/g, '')
  return c.length === CODE_LENGTH && [...c].every((ch) => CODE_ALPHABET.includes(ch)) ? c : null
}

/** Code inside the address of the projector's QR, or a bare code. */
export const pairCodeFrom = (text: string) => normalizeCode(text.match(/[?&]connect=([^&#]+)/)?.[1] ?? text)

export const isScene = (raw: unknown) => typeof raw === 'object' && raw !== null && 't' in raw && raw.t === 'scene'

export function parseMessage(raw: unknown): Message | null {
  const r = messageSchema.safeParse(raw)
  return r.success ? r.data : null
}

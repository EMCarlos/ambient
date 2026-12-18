import { z } from 'zod'
import { profileSchema } from '@/profiles/schema'

export const PROTOCOL_VERSION = 1
export const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
export const CODE_LENGTH = 6
export const peerIdFor = (code: string) => `ambient-${code.toUpperCase()}`
export const MAX_MEDIA_BYTES = 25 * 1024 * 1024
export const CHUNK_BYTES = 48 * 1024

export const messageSchema = z.discriminatedUnion('t', [
  z.object({ t: z.literal('hello'), role: z.enum(['controller', 'receiver']), v: z.number() }),
  z.object({ t: z.literal('sync'), profile: profileSchema, playing: z.boolean(), blackout: z.boolean() }),
  z.object({ t: z.literal('ping'), ts: z.number() }),
  z.object({ t: z.literal('pong'), ts: z.number() }),
  z.object({ t: z.literal('media-offer'), id: z.string(), name: z.string(), mime: z.string(), size: z.number(), type: z.enum(['image', 'video']) }),
  z.object({ t: z.literal('media-chunk'), id: z.string(), index: z.number().int().min(0), total: z.number().int().min(1), data: z.instanceof(ArrayBuffer).or(z.instanceof(Uint8Array)) }),
  z.object({ t: z.literal('media-reject'), id: z.string(), reason: z.string() }),
  z.object({ t: z.literal('media-want'), id: z.string() }),
])

export type Message = z.infer<typeof messageSchema>

export function generateCode(rng: () => number = Math.random): string {
  let s = ''
  for (let i = 0; i < CODE_LENGTH; i++) s += CODE_ALPHABET[Math.floor(rng() * CODE_ALPHABET.length)]
  return s
}

export function normalizeCode(input: string): string | null {
  const c = input.toUpperCase().replace(/[^A-Z0-9]/g, '')
  return c.length === CODE_LENGTH && [...c].every((ch) => CODE_ALPHABET.includes(ch)) ? c : null
}

export function parseMessage(raw: unknown): Message | null {
  const r = messageSchema.safeParse(raw)
  return r.success ? r.data : null
}

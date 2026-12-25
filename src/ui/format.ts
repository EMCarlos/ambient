import { VISUAL_BY_ID } from '@/engine/visuals/meta'
import type { MediaInfo } from '@/profiles/repository'

export const surfaceCount = (n: number) => `${n} ${n === 1 ? 'superficie' : 'superficies'}`

export const visualName = (id: string, media: readonly MediaInfo[]) =>
  VISUAL_BY_ID.get(id)?.name ?? media.find((m) => `media:${m.id}` === id)?.name ?? 'Archivo propio'

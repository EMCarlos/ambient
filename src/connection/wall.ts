import { ownVisual } from '@/engine/renderer/ownVisuals'
import { useStore } from '@/store'
import { useConnection, type ConnectionState } from './store'

export interface WallNews {
  /** The wall shows what this iPhone asked for, so the iPhone can be locked. */
  ready: boolean
  /** Waiting for a confirmation that normally takes a moment. */
  brief?: boolean
  title: string
  detail: string
}

export interface Asked {
  playing: boolean
  blackout: boolean
  /** Visuals on the lit surfaces. */
  visualIds: string[]
}

/** What Inicio says about the wall, or null when there is no projector. */
export function wallNews(c: ConnectionState, { playing, blackout, visualIds }: Asked): WallNews | null {
  if (c.role !== 'controller') return null
  if (c.status !== 'connected') {
    return c.paired
      ? { ready: false, title: 'Buscando el proyector', detail: c.error ?? 'Si está encendido, sigue proyectando solo.' }
      : { ready: false, title: 'Conectando…', detail: c.error ?? `Proyector ${c.code}` }
  }
  if (c.error) return { ready: false, title: 'Conectado, pero sin control', detail: c.error }
  if (c.transfer) return { ready: false, title: `Enviando “${c.transfer.name}”, ${Math.round(c.transfer.progress * 100)} %`, detail: 'No bloquees el iPhone todavía.' }
  if (c.filesRefused.some((id) => visualIds.includes(`media:${id}`))) {
    return { ready: false, title: 'El proyector no tiene tu archivo', detail: 'Pesa demasiado o no cabe. Elige otro visual.' }
  }
  if (!c.settled || !c.wallFps || c.filesPending.length) return { ready: false, brief: true, title: 'Enviando a la pared…', detail: 'Espera un momento para bloquear el iPhone.' }
  const title = blackout ? 'La pared está a oscuras' : playing ? 'Proyectando en la pared' : 'En pausa en la pared'
  return { ready: true, title, detail: 'Ya puedes bloquear el iPhone.' }
}

export function useWallNews(): WallNews | null {
  const conn = useConnection()
  const playing = useStore((s) => s.playing)
  const blackout = useStore((s) => s.blackout)
  const profile = useStore((s) => s.profile)
  const visualIds = profile.surfaces.filter((s) => s.visible && !s.mask).map((s) => ownVisual(profile, s) ?? profile.visualId)
  return wallNews(conn, { playing, blackout, visualIds })
}

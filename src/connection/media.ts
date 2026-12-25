import type { DataConnection } from 'peerjs'
import { getMedia, saveMedia } from '@/profiles/repository'
import { useStore } from '@/store'
import { CHUNK_BYTES, MAX_MEDIA_BYTES, type Message, type MessageOf } from './protocol'
import { useConnection } from './store'

/** Bytes queued in the data channel before a transfer waits, low enough to keep taps and pings quick. */
const MAX_BUFFERED_BYTES = 256 * 1024

export type Channel = Pick<DataConnection, 'open' | 'dataChannel'> & { send: (m: Message) => unknown }

/** Files the projector cannot take. Kept across connections so each reconnect does not repeat the warning. */
const undeliverable = new Set<string>()

/** iPhone side of one connection: offers files and streams the wanted ones one at a time. */
export class MediaSender {
  private offered = new Set<string>()
  private pending = new Set<string>()
  private queue = Promise.resolve()

  constructor(private readonly channel: Channel) { this.report() }

  async offer(ids: Iterable<string>) {
    const fresh = [...new Set(ids)].filter((id) => !this.offered.has(id) && !undeliverable.has(id))
    for (const id of fresh) { this.offered.add(id); this.pending.add(id) }
    if (fresh.length) this.report()
    for (const id of fresh) {
      const rec = await getMedia(id)
      if (!this.channel.open) return
      if (!rec) { this.offered.delete(id); this.held(id); continue }
      if (rec.size > MAX_MEDIA_BYTES) {
        this.refuse(id)
        useStore.getState().setToast(`“${rec.name}” supera 25 MB y no se enviará al proyector.`)
        continue
      }
      this.channel.send({ t: 'media-offer', id, name: rec.name, mime: rec.mime, size: rec.size, type: rec.type })
    }
  }

  wanted(id: string): Promise<void> {
    this.queue = this.queue.then(() => this.stream(id)).catch(() => undefined)
    return this.queue
  }

  rejected({ id, reason }: MessageOf<'media-reject'>) {
    this.refuse(id)
    useStore.getState().setToast(`El proyector rechazó el archivo: ${reason}`)
  }

  /** The projector holds the file, or there is nothing left to send. */
  held(id: string) {
    if (this.pending.delete(id)) this.report()
  }

  private refuse(id: string) {
    undeliverable.add(id)
    this.pending.delete(id)
    this.report()
  }

  private report() {
    if (this.channel.open) useConnection.setState({ filesPending: [...this.pending], filesRefused: [...undeliverable] })
  }

  private async stream(id: string) {
    const rec = await getMedia(id)
    if (!rec) { this.held(id); return }
    const buf = await rec.blob.arrayBuffer()
    const total = Math.max(1, Math.ceil(buf.byteLength / CHUNK_BYTES))
    try {
      for (let i = 0; i < total; i++) {
        while (this.channel.open && this.channel.dataChannel.bufferedAmount > MAX_BUFFERED_BYTES) await new Promise((r) => setTimeout(r, 15))
        if (!this.channel.open) return
        this.channel.send({ t: 'media-chunk', id, index: i, total, data: buf.slice(i * CHUNK_BYTES, (i + 1) * CHUNK_BYTES) })
        useConnection.setState({ transfer: { name: rec.name, progress: (i + 1) / total } })
      }
    } finally {
      useConnection.setState({ transfer: null })
    }
  }
}

/** Projector side of one connection. Unfinished files are dropped with the instance. */
export class MediaReceiver {
  private incoming = new Map<string, { offer: MessageOf<'media-offer'>; chunks: BlobPart[]; received: number }>()

  constructor(private readonly channel: Channel) {}

  async offered(offer: MessageOf<'media-offer'>) {
    if (offer.size > MAX_MEDIA_BYTES) { this.reject(offer.id, 'demasiado grande'); return }
    const stored = await getMedia(offer.id)
    if (!this.channel.open) return
    if (stored) { this.channel.send({ t: 'media-have', id: offer.id }); return }
    this.incoming.set(offer.id, { offer, chunks: [], received: 0 })
    this.channel.send({ t: 'media-want', id: offer.id })
  }

  async chunk({ id, index, total, data }: MessageOf<'media-chunk'>) {
    const file = this.incoming.get(id)
    if (!file || file.chunks[index]) return
    file.chunks[index] = data as BlobPart
    if (++file.received < total) return
    this.incoming.delete(id)
    const { name, type, mime, size } = file.offer
    const info = { id, name, type, mime, size, createdAt: Date.now() }
    try {
      await saveMedia({ ...info, blob: new Blob(file.chunks, { type: mime }) })
    } catch {
      this.reject(id, 'no queda espacio en el proyector')
      return
    }
    useStore.setState((s) => ({ media: [...s.media.filter((m) => m.id !== id), info] }))
    if (this.channel.open) this.channel.send({ t: 'media-have', id })
  }

  private reject(id: string, reason: string) {
    if (this.channel.open) this.channel.send({ t: 'media-reject', id, reason })
  }
}

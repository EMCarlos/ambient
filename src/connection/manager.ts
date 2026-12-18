import type { DataConnection, Peer } from 'peerjs'
import { saveMedia, getMedia, saveProfile } from '@/profiles/repository'
import { useStore } from '@/store'
import { CHUNK_BYTES, MAX_MEDIA_BYTES, PROTOCOL_VERSION, generateCode, normalizeCode, parseMessage, peerIdFor, type Message } from './protocol'
import { useConnection } from './store'

const HEARTBEAT_MS = 2000
const TIMEOUT_MS = 6000
const SYNC_MS = 33

const set = (p: Partial<ReturnType<typeof useConnection.getState>>) => useConnection.setState(p)

/**
 * Real transport over WebRTC data channels (PeerJS cloud signalling, free).
 * Controller (iPhone) pushes state; Receiver (projector browser) renders independently.
 * Nothing is simulated: statuses reflect actual channel events and heartbeat timing.
 */
class ConnectionManager {
  private peer: Peer | null = null
  private conn: DataConnection | null = null
  private heartbeat: ReturnType<typeof setInterval> | null = null
  private lastSeen = 0
  private unsub: (() => void) | null = null
  private syncTimer: ReturnType<typeof setTimeout> | null = null
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null
  private attempts = 0
  private targetCode: string | null = null
  private incoming = new Map<string, { chunks: ArrayBuffer[]; total: number; meta: Extract<Message, { t: 'media-offer' }> }>()
  private offered = new Set<string>()
  private alive = false

  // ---------- Receiver ----------
  async startReceiver(existingCode?: string): Promise<string> {
    this.disconnect()
    const code = existingCode ?? generateCode()
    set({ role: 'receiver', status: 'connecting', code, error: null, paired: false, latencyMs: null })
    this.alive = true
    try {
      const { Peer } = await import('peerjs')
      const peer = new Peer(peerIdFor(code), { debug: 0 })
      this.peer = peer
      peer.on('open', () => set({ status: 'disconnected' }))
      peer.on('connection', (c) => this.acceptController(c))
      peer.on('disconnected', () => { if (this.alive) { set({ status: 'reconnecting' }); peer.reconnect() } })
      peer.on('error', (e) => {
        if (e.type === 'unavailable-id') { void this.startReceiver() ; return }
        set({ status: 'failed', error: friendlyError(e.type) })
      })
    } catch (e) {
      set({ status: 'failed', error: e instanceof Error ? e.message : 'No se pudo iniciar el receptor' })
    }
    return code
  }

  private acceptController(c: DataConnection) {
    this.conn?.close()
    this.conn = c
    c.on('open', () => {
      this.lastSeen = Date.now()
      set({ status: 'connected', paired: true, error: null })
      this.send({ t: 'hello', role: 'receiver', v: PROTOCOL_VERSION })
      this.startWatchdog('receiver')
    })
    c.on('data', (d) => this.onData(d))
    c.on('close', () => { if (this.conn === c) this.onLost('Se cerró la conexión con el iPhone.') })
    c.on('error', () => { if (this.conn === c) this.onLost('Error en el canal.') })
  }

  // ---------- Controller ----------
  async connectController(rawCode: string): Promise<void> {
    const code = normalizeCode(rawCode)
    if (!code) { set({ role: 'controller', status: 'failed', error: 'El código debe tener 6 caracteres (letras y números).' }); return }
    this.disconnect()
    this.targetCode = code
    this.alive = true
    this.attempts = 0
    set({ role: 'controller', status: 'connecting', code, error: null, latencyMs: null })
    await this.dial()
  }

  private async dial() {
    if (!this.alive || !this.targetCode) return
    try {
      const { Peer } = await import('peerjs')
      this.peer?.destroy()
      const peer = new Peer({ debug: 0 })
      this.peer = peer
      peer.on('error', (e) => this.dialFailed(friendlyError(e.type)))
      peer.on('open', () => {
        const c = peer.connect(peerIdFor(this.targetCode!), { reliable: true, serialization: 'binary' })
        this.conn = c
        const openTimeout = setTimeout(() => { if (!c.open) this.dialFailed('El proyector no respondió. Revisa el código y que la página Receptor esté abierta.') }, 12000)
        c.on('open', () => {
          clearTimeout(openTimeout)
          this.attempts = 0
          this.lastSeen = Date.now()
          this.send({ t: 'hello', role: 'controller', v: PROTOCOL_VERSION })
          set({ status: 'connected', error: null })
          this.pushState(true)
          this.watchStore()
          this.startWatchdog('controller')
        })
        c.on('data', (d) => this.onData(d))
        c.on('close', () => { if (this.conn === c) this.onLost('El proyector se desconectó.') })
        c.on('error', () => { if (this.conn === c) this.onLost('Error en el canal.') })
      })
    } catch (e) {
      this.dialFailed(e instanceof Error ? e.message : 'No se pudo conectar')
    }
  }

  private dialFailed(msg: string) {
    if (!this.alive) return
    this.attempts++
    if (this.attempts >= 5) { set({ status: 'failed', error: msg }); this.stopTimers(); return }
    set({ status: 'reconnecting', error: msg })
    this.scheduleReconnect()
  }

  private scheduleReconnect() {
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer)
    const delay = Math.min(15000, 1000 * 2 ** this.attempts)
    this.reconnectTimer = setTimeout(() => void this.dial(), delay)
  }

  private onLost(msg: string) {
    const role = useConnection.getState().role
    this.stopTimers()
    if (role === 'receiver') {
      set({ status: 'disconnected', paired: false, error: msg, latencyMs: null })
    } else if (this.alive) {
      set({ status: 'reconnecting', error: msg, latencyMs: null })
      this.attempts++
      this.scheduleReconnect()
    }
  }

  private startWatchdog(role: 'controller' | 'receiver') {
    this.stopHeartbeat()
    this.heartbeat = setInterval(() => {
      if (Date.now() - this.lastSeen > TIMEOUT_MS) { this.onLost('Sin respuesta (más de 6 s).'); return }
      if (role === 'controller') this.send({ t: 'ping', ts: Date.now() })
    }, HEARTBEAT_MS)
  }

  private stopHeartbeat() { if (this.heartbeat) clearInterval(this.heartbeat); this.heartbeat = null }

  private stopTimers() {
    this.stopHeartbeat()
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer)
    this.unsub?.()
    this.unsub = null
    try { this.conn?.close() } catch { /* already closed */ }
  }

  disconnect() {
    this.alive = false
    this.stopTimers()
    if (this.syncTimer) clearTimeout(this.syncTimer)
    this.peer?.destroy()
    this.peer = null
    this.conn = null
    this.offered.clear()
    set({ role: 'none', status: 'idle', code: null, error: null, paired: false, latencyMs: null, transfer: null })
  }

  // ---------- Messaging ----------
  private send(m: Message) {
    if (this.conn?.open) this.conn.send(m)
  }

  private watchStore() {
    this.unsub?.()
    let last = { profile: useStore.getState().profile, playing: useStore.getState().playing, blackout: useStore.getState().blackout }
    this.unsub = useStore.subscribe((s) => {
      if (s.profile !== last.profile || s.playing !== last.playing || s.blackout !== last.blackout) {
        const urgent = s.blackout !== last.blackout
        last = { profile: s.profile, playing: s.playing, blackout: s.blackout }
        this.pushState(urgent)
      }
    })
  }

  private pushState(immediate: boolean) {
    const go = () => {
      this.syncTimer = null
      const { profile, playing, blackout } = useStore.getState()
      void this.offerMedia(profile)
      this.send({ t: 'sync', profile, playing, blackout })
    }
    if (immediate) { go(); return }
    if (!this.syncTimer) this.syncTimer = setTimeout(go, SYNC_MS)
  }

  private async offerMedia(profile: ReturnType<typeof useStore.getState>['profile']) {
    const ids = new Set<string>()
    const collect = (v: string | null) => { if (v?.startsWith('media:')) ids.add(v.slice(6)) }
    collect(profile.visualId)
    profile.surfaces.forEach((s) => collect(s.visualId))
    for (const id of ids) {
      if (this.offered.has(id)) continue
      this.offered.add(id)
      const rec = await getMedia(id)
      if (!rec) continue
      if (rec.size > MAX_MEDIA_BYTES) { useStore.getState().setToast(`“${rec.name}” supera 25 MB y no se enviará al proyector.`); continue }
      this.send({ t: 'media-offer', id, name: rec.name, mime: rec.mime, size: rec.size, type: rec.type })
    }
  }

  private async streamMedia(id: string) {
    const rec = await getMedia(id)
    if (!rec) return
    const buf = await rec.blob.arrayBuffer()
    const total = Math.max(1, Math.ceil(buf.byteLength / CHUNK_BYTES))
    for (let i = 0; i < total; i++) {
      if (!this.conn?.open) return
      this.send({ t: 'media-chunk', id, index: i, total, data: buf.slice(i * CHUNK_BYTES, (i + 1) * CHUNK_BYTES) })
      set({ transfer: { name: rec.name, progress: (i + 1) / total } })
      if (i % 16 === 15) await new Promise((r) => setTimeout(r, 0))
    }
    set({ transfer: null })
  }

  private onData(raw: unknown) {
    const m = parseMessage(raw)
    if (!m) return
    this.lastSeen = Date.now()
    const role = useConnection.getState().role
    switch (m.t) {
      case 'ping': this.send({ t: 'pong', ts: m.ts }); break
      case 'pong': set({ latencyMs: Date.now() - m.ts }); break
      case 'hello': if (m.v !== PROTOCOL_VERSION) set({ error: 'Versión de protocolo distinta. Actualiza ambas pantallas.' }); break
      case 'sync':
        if (role === 'receiver') {
          useStore.setState((s) => ({
            profile: m.profile,
            profiles: s.profiles.some((p) => p.id === m.profile.id) ? s.profiles.map((p) => (p.id === m.profile.id ? m.profile : p)) : [...s.profiles, m.profile],
            playing: m.playing,
            blackout: m.blackout,
          }))
          void saveProfile(m.profile)
        }
        break
      case 'media-offer':
        if (role === 'receiver') void this.handleOffer(m)
        break
      case 'media-want': if (role === 'controller') void this.streamMedia(m.id); break
      case 'media-reject': useStore.getState().setToast(`El proyector rechazó el archivo: ${m.reason}`); break
      case 'media-chunk': if (role === 'receiver') void this.handleChunk(m); break
    }
  }

  private async handleOffer(m: Extract<Message, { t: 'media-offer' }>) {
    if (m.size > MAX_MEDIA_BYTES) { this.send({ t: 'media-reject', id: m.id, reason: 'demasiado grande' }); return }
    if (await getMedia(m.id)) return
    this.incoming.set(m.id, { chunks: [], total: 0, meta: m })
    // "media-want" is the controller-side trigger to start streaming (receiver asks for it)
    this.send({ t: 'media-want', id: m.id })
  }

  private async handleChunk(m: Extract<Message, { t: 'media-chunk' }>) {
    const entry = this.incoming.get(m.id)
    if (!entry) return
    entry.total = m.total
    const data = m.data instanceof Uint8Array ? (m.data.buffer.slice(m.data.byteOffset, m.data.byteOffset + m.data.byteLength) as ArrayBuffer) : m.data
    entry.chunks[m.index] = data
    if (entry.chunks.filter(Boolean).length === m.total) {
      this.incoming.delete(m.id)
      await saveMedia({ id: m.id, name: entry.meta.name, type: entry.meta.type, mime: entry.meta.mime, size: entry.meta.size, blob: new Blob(entry.chunks, { type: entry.meta.mime }), createdAt: Date.now() })
      useStore.setState((s) => ({ media: [...s.media.filter((x) => x.id !== m.id), { id: m.id, name: entry.meta.name, type: entry.meta.type, mime: entry.meta.mime, size: entry.meta.size, createdAt: Date.now() }] }))
    }
  }
}

function friendlyError(type: string): string {
  switch (type) {
    case 'peer-unavailable': return 'No se encontró el proyector. Verifica el código y que la página Receptor esté abierta.'
    case 'network': return 'Sin conexión con el servidor de emparejamiento.'
    case 'server-error': return 'El servidor de emparejamiento no responde.'
    case 'browser-incompatible': return 'Este navegador no soporta WebRTC.'
    case 'webrtc': return 'Falló la conexión directa (¿redes distintas o aisladas?).'
    default: return `Error de conexión (${type}).`
  }
}

export const connection = new ConnectionManager()

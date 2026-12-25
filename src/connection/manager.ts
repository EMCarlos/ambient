import type { DataConnection, Peer } from 'peerjs'
import { z } from 'zod'
import { clamp } from '@/engine/mapping/geometry'
import { activeGuide, NO_GUIDE } from '@/engine/renderer/guide'
import { isMediaId } from '@/engine/visuals/meta'
import { isUnattended, lastSwitchAt, setLastSwitchAt, unattended } from '@/lib/playback'
import { loadLocal, loadSession, saveLocal, saveSession } from '@/lib/storage'
import type { Profile } from '@/profiles/schema'
import { rotationPool, useStore, type AppStore } from '@/store'
import { diffShow, EMPTY_OUTBOX, firstPairing, onHello, onShow, outputForScreen, patchFromWire, queuePatch, reconnectDelay, showToWire, unlink, type Outbox, type Show, type Size, type Step } from './link'
import { MediaReceiver, MediaSender } from './media'
import { CODE_LENGTH, PROTOCOL_VERSION, generateCode, isScene, normalizeCode, parseMessage, peerIdFor, type Message, type MessageOf } from './protocol'
import { IDLE, useConnection, type ConnectionState } from './store'

const HEARTBEAT_MS = 2000
const TIMEOUT_MS = 6000
const OPEN_TIMEOUT_MS = 12_000
const SCENE_MS = 33
/** Lets the messages already waiting arrive before the last scene is read. */
const SETTLE_MS = 4
/** The iPhone goes silent while its camera is open, and the marks have to be there for the photo. */
const MARKS_GRACE_MS = 120_000
const FIRST_PAIRING_ATTEMPTS = 5
const PROJECTOR_KEY = 'ambient:projector:v1'
const IDENTITY_KEY = 'ambient:receiver:v1'
const SLEEP_KEY = 'ambient:receiver-sleep:v1'
const PAUSE_KEY = 'ambient:receiver-pause:v1'
const VERSION_MISMATCH = 'Versión de protocolo distinta. Actualiza ambas pantallas.'

/** The token lets a restarted projector reclaim its code while the signalling server still holds the old session. */
const identitySchema = z.object({ code: z.string().length(CODE_LENGTH), token: z.string().min(1), paired: z.boolean() })
type Identity = z.infer<typeof identitySchema>
/** `setAt` exposes a clock that started in the past, common on boards without a battery. */
const sleepSchema = z.object({ at: z.number(), setAt: z.number() })
const pauseSchema = z.object({ playing: z.boolean(), blackout: z.boolean() })

type Timer = ReturnType<typeof setTimeout> | undefined

const set = (p: Partial<ConnectionState>) => useConnection.setState(p)
const showOf = (s: AppStore): Show => ({ visualId: s.profile.visualId, playing: s.playing, blackout: s.blackout, sleepAt: s.sleepAt })

/**
 * Real transport over WebRTC data channels (PeerJS cloud signalling, free).
 * The controller (iPhone) owns the scene and the receiver (projector browser) owns the show; see link.ts.
 * Nothing is simulated: statuses reflect actual channel events and heartbeat timing.
 */
class ConnectionManager {
  private peer: Peer | null = null
  private conn: DataConnection | null = null
  /** Grows with each start and stop, so async work from an earlier one can tell it is stale. */
  private session = 0
  private attempt: () => Promise<void> = async () => undefined
  private attempts = 0
  private attemptAt = 0
  private lastSeen = 0
  private retryTimer: Timer
  /** The projector's real screen, known while connected. */
  private wallScreen: Size | null = null
  private openTimer: Timer
  private registerTimer: Timer
  private syncTimer: Timer
  private syncedAt = 0
  private sceneDirty = false
  private guideSent = ''
  private heartbeat: ReturnType<typeof setInterval> | undefined
  private unsub: (() => void) | null = null
  // Controller
  private outbox: Outbox = EMPTY_OUTBOX
  private sender: MediaSender | null = null
  // Receiver
  private identity: Identity | null = null
  private inbox: MediaReceiver | null = null
  private ack = 0
  private ackSent = 0
  private switchSent = 0
  private lastScene: unknown = null
  private settleTimer: Timer
  private marksTimer: Timer

  constructor() {
    if (typeof window === 'undefined') return
    document.addEventListener('visibilitychange', this.wake)
    window.addEventListener('pageshow', this.wake)
    window.addEventListener('online', this.wake)
  }

  // ---------- Receiver ----------
  startReceiver() {
    this.stop()
    const saved = identitySchema.safeParse(loadLocal(IDENTITY_KEY))
    this.setIdentity(saved.success ? saved.data : newIdentity())
    set({ role: 'receiver', status: 'connecting' })
    restoreShow()
    this.unsub = useStore.subscribe((s, prev) => {
      if (s.sleepAt !== prev.sleepAt) saveLocal(SLEEP_KEY, s.sleepAt && { at: s.sleepAt, setAt: Date.now() })
      if (s.playing !== prev.playing || s.blackout !== prev.blackout) saveSession(PAUSE_KEY, { playing: s.playing, blackout: s.blackout })
      if (diffShow(showOf(prev), showOf(s)) || lastSwitchAt() !== this.switchSent) this.sendShow()
    })
    this.attempt = () => this.register()
    void this.attempt()
  }

  private setIdentity(identity: Identity) {
    this.identity = identity
    saveLocal(IDENTITY_KEY, identity)
    set({ code: identity.code, paired: identity.paired })
  }

  private async register() {
    const session = this.session
    this.attemptAt = Date.now()
    clearTimeout(this.retryTimer)
    const Peer = await loadPeer()
    if (session !== this.session) return
    if (!Peer) { set({ status: 'reconnecting', error: friendlyError('network') }); this.retryLater(); return }
    if (this.peer && !this.peer.destroyed) {
      if (this.peer.disconnected) { this.peer.reconnect(); this.expectRegistration(this.peer) }
      return
    }
    const { code, token } = this.identity!
    const peer = this.usePeer(new Peer(peerIdFor(code), { debug: 0, token }))
    this.expectRegistration(peer)
    peer.on('open', () => {
      this.attempts = 0
      if (!this.conn) set({ status: 'disconnected', error: null })
    })
    peer.on('connection', (c) => this.acceptController(c))
    peer.on('error', (e) => {
      if (this.peer !== peer) return
      if (e.type === 'browser-incompatible') { this.usePeer(null); set({ status: 'failed', error: friendlyError(e.type) }); return }
      if (e.type === 'unavailable-id' && !this.identity!.paired) {
        this.usePeer(null)
        this.setIdentity(newIdentity())
        this.retryLater()
        return
      }
      if (!this.conn && !peer.open) set({ error: friendlyError(e.type) })
    })
    // Only signalling is gone here. An open data channel keeps working without it.
    peer.on('disconnected', () => {
      if (this.peer !== peer) return
      if (!this.conn) set({ status: 'reconnecting' })
      this.retryLater()
    })
  }

  /** A server can take the socket and never answer. Disconnecting (not destroying) keeps an open data channel. */
  private expectRegistration(peer: Peer) {
    clearTimeout(this.registerTimer)
    this.registerTimer = setTimeout(() => { if (this.peer === peer && !peer.open) peer.disconnect() }, OPEN_TIMEOUT_MS)
  }

  private acceptController(c: DataConnection) {
    const lost = () => {
      if (this.conn !== c) return
      this.dropChannel()
      const clear = () => useStore.setState({ receivedGuide: NO_GUIDE })
      if (useStore.getState().receivedGuide.marks) this.marksTimer = setTimeout(clear, MARKS_GRACE_MS)
      else clear()
      set({ status: this.peer?.open ? 'disconnected' : 'reconnecting', error: null, latencyMs: null })
    }
    c.on('open', () => {
      this.dropChannel()
      clearTimeout(this.marksTimer)
      this.conn = c
      this.inbox = new MediaReceiver(c)
      this.ackSent = this.ack
      set({ status: 'connected', error: null })
      const dpr = window.devicePixelRatio || 1
      const screen = { width: Math.round(window.screen.width * dpr), height: Math.round(window.screen.height * dpr) }
      this.send({ t: 'hello', role: 'receiver', v: PROTOCOL_VERSION, screen, show: this.show(), ack: this.ack })
      this.watch(lost)
    })
    this.listen(c, (m) => this.onControllerMessage(m), lost)
  }

  private onControllerMessage(m: Message) {
    const store = useStore.getState()
    switch (m.t) {
      case 'hello':
        if (m.v !== PROTOCOL_VERSION) set({ error: VERSION_MISMATCH })
        else if (!this.identity!.paired) this.setIdentity({ ...this.identity!, paired: true })
        break
      case 'scene': store.applyScene(m.profile, m.pool); break
      case 'show-set':
        this.ack = m.seq
        store.applyShow(patchFromWire(m.patch, Date.now()))
        if (this.ackSent !== this.ack) this.sendShow()
        break
      case 'guide': {
        const { t: _t, ...receivedGuide } = m
        useStore.setState({ receivedGuide })
        break
      }
      case 'media-offer': void this.inbox?.offered(m); break
      case 'media-chunk': void this.inbox?.chunk(m); break
    }
  }

  private show() {
    return showToWire({ ...showOf(useStore.getState()), switchedAt: lastSwitchAt() }, Date.now())
  }

  private sendShow() {
    this.ackSent = this.ack
    this.switchSent = lastSwitchAt()
    this.send({ t: 'show', ack: this.ack, show: this.show() })
  }

  // ---------- Controller ----------
  connectController(rawCode: string) {
    const code = normalizeCode(rawCode)
    this.stop()
    if (!code) { set({ status: 'failed', error: 'El código debe tener 6 caracteres (letras y números).' }); return }
    const paired = rememberedProjector() === code
    this.outbox = paired ? EMPTY_OUTBOX : firstPairing(showOf(useStore.getState()))
    set({ role: 'controller', status: 'connecting', code, paired })
    this.unsub = useStore.subscribe((s, prev) => this.onLocalChange(s, prev))
    this.attempt = () => this.dial(code)
    void this.attempt()
  }

  /** Goes back to the remembered projector, if there is one and nothing else is running. */
  resume() {
    const { role } = useConnection.getState()
    const code = rememberedProjector()
    if (code && role === 'none') this.connectController(code)
  }

  /** Forgets the current projector. Cancelling a first attempt with another code goes back to the remembered one. */
  disconnect() {
    if (useConnection.getState().paired) saveLocal(PROJECTOR_KEY, null)
    this.stop()
    this.resume()
  }

  private async dial(code: string) {
    // A hidden page would fight the visible one for the projector. `wake` dials when it returns.
    if (document.hidden) { this.attemptAt = 0; return }
    const session = this.session
    this.attemptAt = Date.now()
    clearTimeout(this.retryTimer)
    this.dropChannel()
    const Peer = await loadPeer()
    if (session !== this.session) return
    if (!Peer) { this.dialFailed(friendlyError('network')); return }
    const peer = this.usePeer(new Peer({ debug: 0 }))
    const failed = (error: string, absent = false) => {
      if (this.peer === peer && !this.conn) this.dialFailed(error, absent)
    }
    this.openTimer = setTimeout(() => failed(friendlyError('server-error')), OPEN_TIMEOUT_MS)
    peer.on('error', (e) => failed(friendlyError(e.type), e.type === 'peer-unavailable'))
    peer.on('disconnected', () => failed(friendlyError('network')))
    peer.on('open', () => {
      if (this.peer !== peer) return
      const c = peer.connect(peerIdFor(code), { reliable: true, serialization: 'binary' })
      const lost = () => { if (this.conn === c) this.dialFailed('El proyector se desconectó.', true) }
      clearTimeout(this.openTimer)
      this.openTimer = setTimeout(() => failed('El proyector no respondió. Revisa el código y que AMBIENT esté abierto en él.', true), OPEN_TIMEOUT_MS)
      c.on('open', () => {
        if (this.peer !== peer) return
        clearTimeout(this.openTimer)
        this.conn = c
        this.sender = new MediaSender(c)
        set({ status: 'connected', error: null, wallFps: null })
        this.send({ t: 'hello', role: 'controller', v: PROTOCOL_VERSION, ack: 0 })
        this.sceneDirty = true
        this.guideSent = ''
        this.sync()
        this.watch(lost, () => this.send({ t: 'ping', ts: Date.now() }))
      })
      this.listen(c, (m) => this.onProjectorMessage(m, code), lost)
      c.on('error', () => failed(friendlyError('webrtc')))
    })
  }

  private dialFailed(error: string, absent = false) {
    this.dropChannel()
    this.usePeer(null)
    const { paired } = useConnection.getState()
    if (!paired && this.attempts >= FIRST_PAIRING_ATTEMPTS - 1) {
      this.stop()
      set({ status: 'failed', error })
      return
    }
    // A remembered projector that is off is expected, not an error.
    set({ status: 'reconnecting', error: paired && absent ? null : error, latencyMs: null })
    this.retryLater()
  }

  private onProjectorMessage(m: Message, code: string) {
    const now = Date.now()
    switch (m.t) {
      case 'hello': this.onProjectorHello(m, code); break
      case 'show': this.apply(onShow(this.outbox, m.ack, m.show, now)); break
      case 'pong': set({ latencyMs: now - m.ts, wallFps: m.fps || null }); break
      case 'media-want': void this.sender?.wanted(m.id); break
      case 'media-have': this.sender?.held(m.id); break
      case 'media-reject': this.sender?.rejected(m); break
    }
  }

  private onProjectorHello({ v, screen, show, ack }: MessageOf<'hello'>, code: string) {
    if (v !== PROTOCOL_VERSION || !show) { set({ error: VERSION_MISMATCH }); return }
    this.attempts = 0
    saveLocal(PROJECTOR_KEY, code)
    set({ paired: true })
    this.wallScreen = screen ?? null
    this.fitOutput()
    this.apply(onHello(this.outbox, ack, show, Date.now()))
    this.send({ t: 'ping', ts: Date.now() })
  }

  private fitOutput() {
    const { profile, patchProfile } = useStore.getState()
    const output = this.wallScreen && outputForScreen(profile.output, this.wallScreen)
    if (output) patchProfile({ output })
  }

  private apply({ outbox, send, adopt }: Step) {
    this.outbox = outbox
    set({ settled: outbox.linked && !outbox.pending })
    if (send) this.send(send)
    if (!adopt) return
    const { switchedAt, ...show } = adopt
    unattended(() => useStore.getState().applyShow(show))
    setLastSwitchAt(switchedAt)
  }

  private onLocalChange(s: AppStore, prev: AppStore) {
    const patch = isUnattended() ? null : diffShow(showOf(prev), showOf(s))
    if (patch) this.apply(queuePatch(this.outbox, patch, Date.now()))
    if (!this.conn) return
    if (s.profile.output !== prev.profile.output) this.fitOutput()
    if (patch?.visualId) void this.sender?.offer(mediaIds([patch.visualId]))
    this.sceneDirty ||= sceneChanged(s, prev)
    if (!this.sceneDirty && JSON.stringify(activeGuide(s)) === this.guideSent) return
    // The first change of a drag leaves at once. The rest are spaced out.
    this.syncTimer ??= setTimeout(() => this.sync(), clamp(SCENE_MS - (Date.now() - this.syncedAt), 0, SCENE_MS))
  }

  /** Sends the scene and the guide, whichever changed. */
  private sync() {
    clearTimeout(this.syncTimer)
    this.syncTimer = undefined
    this.syncedAt = Date.now()
    const s = useStore.getState()
    if (this.sceneDirty) this.sendScene(s)
    this.sceneDirty = false
    const guide = activeGuide(s), key = JSON.stringify(guide)
    if (key === this.guideSent) return
    this.guideSent = key
    this.send({ t: 'guide', ...guide })
  }

  private sendScene(s: AppStore) {
    const pool = rotationPool(s)
    this.send({ t: 'scene', profile: s.profile, pool })
    // What is on the wall now goes first.
    void this.sender?.offer(mediaIds([s.profile.visualId, ...s.profile.surfaces.map((x) => x.visualId), ...pool]))
  }

  // ---------- Shared ----------
  private listen(c: DataConnection, onMessage: (m: Message) => void, lost: () => void) {
    c.on('data', (raw) => {
      if (this.conn !== c) return
      if (isScene(raw)) { this.lastSeen = Date.now(); this.settleScene(raw, onMessage); return }
      const m = parseMessage(raw)
      if (!m) return
      this.lastSeen = Date.now()
      if (m.t === 'ping') this.send({ t: 'pong', ts: m.ts, fps: drawnFps() })
      else onMessage(m)
    })
    c.on('close', lost)
    c.on('error', lost)
  }

  /** While dragging, scenes arrive faster than a slow projector applies them. Only the newest matters. */
  private settleScene(raw: unknown, onMessage: (m: Message) => void) {
    this.lastScene = raw
    this.settleTimer ??= setTimeout(() => {
      this.settleTimer = undefined
      const m = parseMessage(this.lastScene)
      this.lastScene = null
      if (m) onMessage(m)
    }, SETTLE_MS)
  }

  private watch(lost: () => void, beat?: () => void) {
    this.lastSeen = Date.now()
    this.heartbeat = setInterval(() => {
      if (this.isStale()) lost()
      else beat?.()
    }, HEARTBEAT_MS)
  }

  private isStale() { return Date.now() - this.lastSeen > TIMEOUT_MS }

  private send(m: Message) {
    if (this.conn?.open) this.conn.send(m)
  }

  private retryLater() {
    clearTimeout(this.retryTimer)
    this.retryTimer = setTimeout(() => void this.attempt(), reconnectDelay(this.attempts++))
  }

  /** The page or the network is back: skip the backoff wait. */
  private wake = () => {
    if (document.hidden) return
    const { role, status } = useConnection.getState()
    if (status === 'failed') this.resume()
    if (role === 'none' || status === 'failed') return
    if (role === 'receiver' ? this.peer?.open : this.conn?.open && !this.isStale()) return
    // visibilitychange, pageshow and online arrive together, so one attempt serves them all.
    if (Date.now() - this.attemptAt < 3000) return
    if (this.conn && role === 'controller') set({ status: 'reconnecting', latencyMs: null })
    this.attempts = 0
    void this.attempt()
  }

  private usePeer<T extends Peer | null>(peer: T): T {
    const old = this.peer
    this.peer = peer
    old?.destroy()
    return peer
  }

  /** Forgets the channel before closing it, so its own close event is not taken for a loss. */
  private dropChannel() {
    clearInterval(this.heartbeat)
    clearTimeout(this.openTimer)
    clearTimeout(this.syncTimer)
    this.syncTimer = undefined
    this.outbox = unlink(this.outbox)
    set({ settled: false, filesPending: [] })
    this.sender = null
    this.inbox = null
    this.wallScreen = null
    const c = this.conn
    this.conn = null
    try { c?.close() } catch { /* already closed */ }
  }

  /** Ends the current role without forgetting the pairing. */
  stop() {
    this.session++
    clearTimeout(this.retryTimer)
    clearTimeout(this.registerTimer)
    clearTimeout(this.settleTimer)
    this.settleTimer = undefined
    clearTimeout(this.marksTimer)
    this.attempts = 0
    this.ack = 0
    this.unsub?.()
    this.unsub = null
    this.dropChannel()
    this.usePeer(null)
    this.identity = null
    this.outbox = EMPTY_OUTBOX
    useStore.setState({ receivedGuide: NO_GUIDE })
    set(IDLE)
  }
}

/**
 * A reload must not turn a dark room bright or lose the sleep timer. Turning the projector on again does
 * start lit, or it would look broken, so pause and blackout only live as long as the page session.
 */
function restoreShow() {
  const sleep = sleepSchema.safeParse(loadLocal(SLEEP_KEY)).data
  const now = Date.now()
  const pause = pauseSchema.safeParse(loadSession(PAUSE_KEY))
  // A deadline that passed during the reload still counts. One from an earlier evening does not.
  const keep = sleep && (pause.success || (sleep.setAt <= now && sleep.at > now))
  useStore.getState().applyShow({ ...(pause.success && pause.data), sleepAt: keep ? sleep.at : null })
  const { playing, blackout } = useStore.getState()
  saveSession(PAUSE_KEY, { playing, blackout })
  if (!keep) saveLocal(SLEEP_KEY, null)
}

const newIdentity = (): Identity => ({ code: generateCode(), token: Math.random().toString(36).slice(2), paired: false })

const rememberedProjector = () => {
  const code = loadLocal(PROJECTOR_KEY)
  return typeof code === 'string' ? normalizeCode(code) : null
}

/** Frames that reach the wall now. A hidden page or a lost GPU leaves the last count behind. */
function drawnFps() {
  const { fps, engineStatus } = useStore.getState()
  return document.hidden || engineStatus === 'lost' ? 0 : fps
}

const mediaIds = (visualIds: (string | null)[]) => visualIds.flatMap((id) => (id && isMediaId(id) ? [id.slice('media:'.length)] : []))

function sceneChanged(s: AppStore, prev: AppStore): boolean {
  const { profile, settings, media } = s
  if (profile !== prev.profile) {
    const keys = Object.keys({ ...prev.profile, ...profile }) as (keyof Profile)[]
    if (keys.some((k) => k !== 'visualId' && k !== 'updatedAt' && profile[k] !== prev.profile[k])) return true
  }
  return (settings !== prev.settings || media !== prev.media) && rotationPool(s).join() !== rotationPool(prev).join()
}

/** PeerJS is a lazy chunk, so offline it may not load. */
const loadPeer = () => import('peerjs').then((m) => m.Peer, () => null)

function friendlyError(type: string): string {
  switch (type) {
    case 'peer-unavailable': return 'No se encontró el proyector. Revisa el código y que AMBIENT esté abierto en él.'
    case 'unavailable-id': return 'El servidor aún guarda la sesión anterior de este proyector. Reintentando…'
    case 'network': return 'Sin conexión con el servidor de emparejamiento.'
    case 'server-error': return 'El servidor de emparejamiento no responde.'
    case 'browser-incompatible': return 'Este navegador no soporta WebRTC.'
    case 'webrtc': return 'Falló la conexión directa (¿redes distintas o aisladas?).'
    default: return `Error de conexión (${type}).`
  }
}

export const connection = new ConnectionManager()

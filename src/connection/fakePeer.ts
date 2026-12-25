type Handler = (arg?: unknown) => void

class Emitter {
  private handlers: Record<string, Handler[]> = {}
  on(event: string, f: Handler) { (this.handlers[event] ??= []).push(f) }
  emit(event: string, arg?: unknown) { for (const f of [...(this.handlers[event] ?? [])]) f(arg) }
}

/** The network both fake devices share. */
export const net = {
  peers: new Map<string, FakePeer>(),
  /** The signalling server takes the socket and never answers. */
  silentServer: false,
  /** Messages from the projector get lost and closes go unnoticed, like a phone out of Wi-Fi range. */
  phoneIsDeaf: false,
  /** The projector is drawing and its messages pile up. Turning it off delivers them all at once. */
  backlog: null as (() => void)[] | null,
  dials: 0,
  reset() { Object.assign(this, { silentServer: false, phoneIsDeaf: false, backlog: null, dials: 0 }); this.peers.clear() },
  wallIsBusy() { this.backlog = [] },
  wallIsFree() { const waiting = this.backlog ?? []; this.backlog = null; for (const deliver of waiting) deliver() },
}

class FakeConn extends Emitter {
  open = false
  other: FakeConn | null = null
  dataChannel = { bufferedAmount: 0 }
  constructor(private readonly side: 'phone' | 'wall') { super() }
  send(message: unknown) {
    if (this.side === 'wall' && net.phoneIsDeaf) return
    const copy = structuredClone(message)
    const deliver = () => { if (this.other?.open) this.other.emit('data', copy) }
    setTimeout(() => { if (this.side === 'phone' && net.backlog) net.backlog.push(deliver); else deliver() }, 5)
  }
  close() {
    if (!this.open) return
    this.open = false
    this.emit('close')
    if (!net.phoneIsDeaf) setTimeout(() => this.other?.close(), 5)
  }
}

let anonymous = 0

/** Test double for PeerJS: ids, signalling and reliable channels in memory. */
export class FakePeer extends Emitter {
  open = false
  disconnected = false
  destroyed = false
  private conns: FakeConn[] = []
  readonly id: string

  constructor(id?: unknown) {
    super()
    this.id = typeof id === 'string' ? id : `anonymous-${anonymous++}`
    if (typeof id !== 'string') net.dials++
    this.register()
  }
  private register() {
    if (net.silentServer) return
    setTimeout(() => {
      if (this.destroyed || this.disconnected) return
      this.open = true
      net.peers.set(this.id, this)
      this.emit('open', this.id)
    }, 20)
  }
  reconnect() { this.disconnected = false; this.register() }
  disconnect() {
    if (this.disconnected) return
    this.disconnected = true
    this.open = false
    if (net.peers.get(this.id) === this) net.peers.delete(this.id)
    this.emit('disconnected')
  }
  connect(id: string) {
    const phone = new FakeConn('phone')
    setTimeout(() => {
      const target = net.peers.get(id)
      if (!target) { this.emit('error', { type: 'peer-unavailable' }); return }
      const wall = new FakeConn('wall')
      phone.other = wall
      wall.other = phone
      this.conns.push(phone)
      target.conns.push(wall)
      target.emit('connection', wall)
      setTimeout(() => { wall.open = phone.open = true; wall.emit('open'); phone.emit('open') }, 20)
    }, 20)
    return phone
  }
  destroy() {
    if (this.destroyed) return
    this.destroyed = true
    for (const c of this.conns) c.close()
    this.disconnect()
  }
}

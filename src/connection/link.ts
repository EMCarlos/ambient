import type { MessageOf, ShowPatchWire, ShowWire } from './protocol'

/** What the wall is doing. The projector owns it; the iPhone mirrors it and asks for changes. */
export interface Show {
  visualId: string
  playing: boolean
  blackout: boolean
  /** Epoch ms in the local clock. */
  sleepAt: number | null
}
export type ShowPatch = Partial<Show>
export type TimedShow = Show & { switchedAt: number }

/** The iPhone's changes that the projector has not confirmed yet. They outlive a dropped connection. */
export interface Outbox {
  /** The projector's hello arrived on the current connection, so patches can be sent. */
  linked: boolean
  /**
   * Last seq sent. It keeps growing across connections, so the projector can tell which taps it already applied.
   * 0 means `pending` holds something never sent.
   */
  seq: number
  pending: ShowPatch | null
}

export interface Step {
  outbox: Outbox
  send?: MessageOf<'show-set'>
  adopt?: TimedShow
}

export const EMPTY_OUTBOX: Outbox = { linked: false, seq: 0, pending: null }

/** A projector paired for the first time has no show worth keeping, so it takes the iPhone's. */
export const firstPairing = (show: Show): Outbox => ({ ...EMPTY_OUTBOX, pending: show })

export function queuePatch(o: Outbox, patch: ShowPatch, now: number): Step {
  const pending = { ...o.pending, ...patch }
  if (!o.linked) return { outbox: { ...o, seq: 0, pending } }
  const seq = Math.max(o.seq + 1, now)
  return { outbox: { ...o, seq, pending }, send: showSet(seq, patch, now) }
}

export function onHello(o: Outbox, ack: number, show: ShowWire, now: number): Step {
  // The last tap did arrive and only its confirmation got lost. Sending it again could undo hours of rotation.
  const applied = o.seq !== 0 && o.seq === ack
  const pending = applied ? null : dropExpiredSleep(o.pending, now)
  if (!pending) return { outbox: { linked: true, seq: ack, pending: null }, adopt: showFromWire(show, now) }
  const seq = Math.max(ack + 1, now)
  return { outbox: { linked: true, seq, pending }, send: showSet(seq, pending, now) }
}

/** A timer that ran out while the projector was off must not black out the wall when it returns. */
function dropExpiredSleep(patch: ShowPatch | null, now: number): ShowPatch | null {
  if (!patch?.sleepAt || patch.sleepAt > now) return patch
  const { sleepAt: _expired, ...rest } = patch
  return Object.keys(rest).length ? rest : null
}

/** A show that predates the latest tap would revert it, so only an up to date ack is adopted. */
export function onShow(o: Outbox, ack: number, show: ShowWire, now: number): Step {
  if (!o.linked || ack !== o.seq) return { outbox: o }
  return { outbox: { ...o, pending: null }, adopt: showFromWire(show, now) }
}

export const unlink = (o: Outbox): Outbox => ({ ...o, linked: false })

export function diffShow(from: Show, to: Show): ShowPatch | null {
  const patch: ShowPatch = {
    ...(from.visualId !== to.visualId && { visualId: to.visualId }),
    ...(from.playing !== to.playing && { playing: to.playing }),
    ...(from.blackout !== to.blackout && { blackout: to.blackout }),
    ...(from.sleepAt !== to.sleepAt && { sleepAt: to.sleepAt }),
  }
  return Object.keys(patch).length ? patch : null
}

export function showToWire({ sleepAt, switchedAt, ...show }: TimedShow, now: number): ShowWire {
  return { ...show, sleepInMs: remaining(sleepAt, now), sinceSwitchMs: Math.max(0, now - switchedAt) }
}

function showFromWire({ sleepInMs, sinceSwitchMs, ...show }: ShowWire, now: number): TimedShow {
  return { ...show, sleepAt: deadline(sleepInMs, now), switchedAt: now - sinceSwitchMs }
}

export function patchFromWire({ sleepInMs, ...patch }: ShowPatchWire, now: number): ShowPatch {
  return sleepInMs === undefined ? patch : { ...patch, sleepAt: deadline(sleepInMs, now) }
}

function showSet(seq: number, { sleepAt, ...patch }: ShowPatch, now: number): MessageOf<'show-set'> {
  return { t: 'show-set', seq, patch: sleepAt === undefined ? patch : { ...patch, sleepInMs: remaining(sleepAt, now) } }
}

const remaining = (at: number | null, now: number) => (at === null ? null : Math.max(0, at - now))
const deadline = (inMs: number | null, now: number) => (inMs === null ? null : now + inMs)

/** Wait before retry number `attempt` (from 0). */
export const reconnectDelay = (attempt: number) => Math.min(15_000, 1000 * 2 ** attempt)

export interface Size { width: number; height: number }

/** Output size that fills `screen` without letterbox, or null when `output` already does (1 % tolerance). */
export function outputForScreen(output: Size, screen: Size): Size | null {
  const want = screen.width / screen.height
  if (Math.abs(output.width / output.height / want - 1) <= 0.01) return null
  // Limits of profileSchema.output. Scaling both sides keeps the aspect.
  const scale = Math.max(160 / screen.width, 90 / screen.height, Math.min(1, 7680 / screen.width, 4320 / screen.height))
  const size = { width: Math.round(screen.width * scale), height: Math.round(screen.height * scale) }
  return size.width <= 7680 && size.height <= 4320 ? size : null
}

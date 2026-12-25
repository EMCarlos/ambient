import { create } from 'zustand'

/** For the projector, `disconnected` means registered and waiting for its iPhone. */
export type ConnStatus = 'idle' | 'connecting' | 'connected' | 'reconnecting' | 'disconnected' | 'failed'
export type ConnRole = 'none' | 'controller' | 'receiver'

export interface ConnectionState {
  role: ConnRole
  status: ConnStatus
  code: string | null
  /** Controller: round trip of a message, counting the time it waits while the projector draws. */
  latencyMs: number | null
  /** Controller: the projector confirmed the last change made here. */
  settled: boolean
  /** Controller: frames per second on the wall. */
  wallFps: number | null
  error: string | null
  /** This pairing worked at least once and is remembered on this device. */
  paired: boolean
  /** Controller: progress of the file being sent, or null. */
  transfer: { name: string; progress: number } | null
  /** Controller: files offered that the projector has not said it holds. */
  filesPending: string[]
  /** Controller: files the projector cannot take. */
  filesRefused: string[]
}

export const IDLE: ConnectionState = {
  role: 'none',
  status: 'idle',
  code: null,
  latencyMs: null,
  settled: false,
  wallFps: null,
  error: null,
  paired: false,
  transfer: null,
  filesPending: [],
  filesRefused: [],
}

export const useConnection = create<ConnectionState>(() => IDLE)

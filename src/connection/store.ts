import { create } from 'zustand'

export type ConnStatus = 'idle' | 'connecting' | 'connected' | 'reconnecting' | 'disconnected' | 'failed'
export type ConnRole = 'none' | 'controller' | 'receiver'

export interface ConnectionState {
  role: ConnRole
  status: ConnStatus
  code: string | null
  latencyMs: number | null
  error: string | null
  /** Receiver: controller currently paired. */
  paired: boolean
  /** Controller: bytes of media sent so far (progress) or null. */
  transfer: { name: string; progress: number } | null
}

export const useConnection = create<ConnectionState>(() => ({
  role: 'none',
  status: 'idle',
  code: null,
  latencyMs: null,
  error: null,
  paired: false,
  transfer: null,
}))

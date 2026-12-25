import { createStore, del, get, keys, set, values, type UseStore } from 'idb-keyval'

let stores: { profiles: UseStore; media: UseStore; photos: UseStore } | null = null
/** Lazily creates the IndexedDB stores (allows tests to install fake-indexeddb first). */
export function getStores() {
  stores ??= { profiles: createStore('ambient-profiles', 'profiles'), media: createStore('ambient-media', 'media'), photos: createStore('ambient-photos', 'photos') }
  return stores
}
export function resetStoresForTest() { stores = null }

export async function requestPersistence(): Promise<boolean> {
  try {
    return (await navigator.storage?.persist?.()) ?? false
  } catch {
    return false
  }
}

export const idb = { get, set, del, keys, values }

/** Reads a localStorage record, or null when it is missing or unreadable. */
export function loadLocal(key: string): unknown {
  try { return JSON.parse(localStorage.getItem(key) ?? 'null') } catch { return null }
}
/** Writes a localStorage record; null deletes it. */
export function saveLocal(key: string, value: unknown) {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify(value))
  } catch { /* quota or private mode */ }
}

/** Same as loadLocal/saveLocal, for records that must not survive turning the device off. */
export function loadSession(key: string): unknown {
  try { return JSON.parse(sessionStorage.getItem(key) ?? 'null') } catch { return null }
}
export function saveSession(key: string, value: unknown) {
  try { sessionStorage.setItem(key, JSON.stringify(value)) } catch { /* quota or private mode */ }
}

const PREFS_KEY = 'ambient:prefs:v1'
export const loadPrefs = <T extends object>(defaults: T): T => ({ ...defaults, ...(loadLocal(PREFS_KEY) as Partial<T> | null) })
export const savePrefs = (prefs: object) => saveLocal(PREFS_KEY, prefs)

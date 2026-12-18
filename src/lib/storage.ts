import { createStore, del, get, keys, set, values, type UseStore } from 'idb-keyval'

let stores: { profiles: UseStore; media: UseStore } | null = null
/** Lazily creates the IndexedDB stores (allows tests to install fake-indexeddb first). */
export function getStores() {
  stores ??= { profiles: createStore('ambient-profiles', 'profiles'), media: createStore('ambient-media', 'media') }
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

const PREFS_KEY = 'ambient:prefs:v1'
export function loadPrefs<T extends object>(defaults: T): T {
  try {
    const raw = localStorage.getItem(PREFS_KEY)
    return raw ? { ...defaults, ...(JSON.parse(raw) as Partial<T>) } : defaults
  } catch {
    return defaults
  }
}
export function savePrefs(prefs: object) {
  try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)) } catch { /* quota or private mode */ }
}

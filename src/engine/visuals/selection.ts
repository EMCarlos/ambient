import { VISUALS } from './meta'

/** Ids of all built-in visuals plus any extra (e.g. media) ids. */
export function allVisualIds(extra: readonly string[] = []): string[] {
  return [...VISUALS.map((v) => v.id), ...extra]
}

export interface PickOptions {
  current: string
  pool: readonly string[]
  shuffle: boolean
  rng?: () => number
}

/** Chooses the next visual from the pool. Shuffle never repeats the current one when alternatives exist. */
export function pickNext({ current, pool, shuffle, rng = Math.random }: PickOptions): string {
  if (pool.length === 0) return current
  if (shuffle) {
    const others = pool.filter((id) => id !== current)
    if (others.length === 0) return current
    return others[Math.min(others.length - 1, Math.floor(rng() * others.length))]!
  }
  const i = pool.indexOf(current)
  return pool[(i + 1) % pool.length]!
}

export function pickPrevious(current: string, pool: readonly string[]): string {
  if (pool.length === 0) return current
  const i = pool.indexOf(current)
  return pool[(i <= 0 ? pool.length : i) - 1]!
}

/** Playlist wins when non-empty, otherwise the entire catalog (optionally favorites only). */
export function buildPool(opts: { playlist: readonly string[]; favorites: readonly string[]; favoritesOnly: boolean; extra?: readonly string[] }): string[] {
  const all = allVisualIds(opts.extra)
  const valid = (ids: readonly string[]) => ids.filter((id) => all.includes(id))
  const playlist = valid(opts.playlist)
  if (playlist.length) return playlist
  if (opts.favoritesOnly) {
    const fav = valid(opts.favorites)
    if (fav.length) return fav
  }
  return all
}

export function toggleFavorite(favorites: readonly string[], id: string): string[] {
  return favorites.includes(id) ? favorites.filter((f) => f !== id) : [...favorites, id]
}

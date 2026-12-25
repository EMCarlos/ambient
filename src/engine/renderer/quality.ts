import type { Quality } from '@/store/types'

export interface QualityConfig { visualHeight: number; maxDpr: number }

export const QUALITY: Record<Exclude<Quality, 'auto'>, QualityConfig> = {
  low: { visualHeight: 360, maxDpr: 1 },
  medium: { visualHeight: 540, maxDpr: 1 },
  high: { visualHeight: 720, maxDpr: 1.5 },
}

const MIN_SCALE = 0.35
/** Each rise is small, because it is a guess. */
const STEP = 0.85
const FIRST_RECOVERY_MS = 10_000
const MAX_RECOVERY_MS = 300_000
/** Frames and time that make a verdict: few frames would be noise, and on a slow GPU many would take seconds. */
const MIN_FRAMES = 4
const WINDOW_MS = 500

/** Names a combination of visuals on screen: the one of the scene and those that belong to a surface. */
export const visualsKey = (scene: string, own: Iterable<string>) => [scene, ...[...own].sort()].join()

/** One governor per combination of visuals, because each costs the GPU a different amount. */
export class Governors {
  private all = new Map<string, { governor: Governor; settled: boolean }>()

  private of(key: string) {
    const known = this.all.get(key)
    if (known) return known
    const made = { governor: new Governor(), settled: false }
    this.all.set(key, made)
    return made
  }

  scale(key: string) { return this.of(key).governor.scale }

  /** A fade draws two visuals, so it says little about either. Only one never seen before learns from it. */
  tick(key: string, fading: boolean, intervalMs: number, budgetMs: number) {
    const g = this.of(key)
    if (fading && g.settled) return
    g.settled ||= !fading
    g.governor.tick(intervalMs, budgetMs)
  }
}

/**
 * Lowers a resolution scale while frames arrive late and raises it again after a steady stretch.
 * It reads the interval between frames because CPU time hides a saturated GPU. Capped frames never beat
 * the budget, so raising the scale is a guess: each wrong guess doubles the wait before the next one.
 * When the lowest scale is no faster, resolution is not the limit (iOS caps pages at 30 fps in Low Power
 * Mode), so the scale goes back up and that pace becomes the one to expect.
 */
export class Governor {
  scale = 1
  private window: number[] = []
  private windowMs = 0
  private steadyMs = 0
  private recoveryMs = FIRST_RECOVERY_MS
  private recovered = false
  /** Pace at full scale when the descent began. */
  private paceBefore = 0
  private paceLimit = 0

  tick(intervalMs: number, budgetMs: number) {
    this.window.push(intervalMs)
    this.windowMs += intervalMs
    if (this.window.length < MIN_FRAMES || this.windowMs < WINDOW_MS) return
    // The median ignores one long hitch, such as a shader compiling.
    const pace = this.window.sort((a, b) => a - b)[this.window.length >> 1]!
    const elapsed = this.windowMs
    this.window = []
    this.windowMs = 0

    if (pace < this.paceLimit * 0.8) this.paceLimit = 0
    if (pace > Math.max(budgetMs, this.paceLimit) * 1.3) { this.steadyMs = 0; this.lower(pace, budgetMs); return }
    this.steadyMs += elapsed
    if (this.steadyMs <= this.recoveryMs || this.scale === 1) return
    this.scale = Math.min(1, this.scale / STEP)
    this.steadyMs = 0
    this.recovered = true
  }

  private lower(pace: number, budgetMs: number) {
    if (this.scale === 1) this.paceBefore = pace
    if (this.scale === MIN_SCALE) {
      if (pace < this.paceBefore * 0.9) return
      this.scale = 1
      this.paceLimit = pace
      return
    }
    // The cost follows the number of pixels. After a wrong guess the scale before it is known to work.
    const factor = this.recovered ? STEP : Math.min(STEP, Math.sqrt(budgetMs / pace))
    this.scale = Math.max(MIN_SCALE, this.scale * factor)
    if (this.recovered) this.recoveryMs = Math.min(MAX_RECOVERY_MS, this.recoveryMs * 2)
    this.recovered = false
  }
}

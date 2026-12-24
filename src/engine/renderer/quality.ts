import type { Quality } from '@/store/types'

export interface QualityConfig { visualHeight: number; maxDpr: number }

export const QUALITY: Record<Exclude<Quality, 'auto'>, QualityConfig> = {
  low: { visualHeight: 360, maxDpr: 1 },
  medium: { visualHeight: 540, maxDpr: 1 },
  high: { visualHeight: 720, maxDpr: 1.5 },
}

const MIN_SCALE = 0.5
const STEP = 0.85
const FIRST_RECOVERY_MS = 10_000
const MAX_RECOVERY_MS = 300_000

/**
 * Lowers a resolution scale while frames arrive late and raises it again after a steady stretch.
 * It reads the interval between frames because CPU time hides a saturated GPU. Capped frames never beat
 * the budget, so raising the scale is a guess: each wrong guess doubles the wait before the next one.
 * When the lowest scale is no faster, resolution is not the limit (iOS caps pages at 30 fps in Low Power
 * Mode), so the scale goes back up and that pace becomes the one to expect.
 */
export class Governor {
  scale = 1
  private ema = 0
  private slowMs = 0
  private steadyMs = 0
  private recoveryMs = FIRST_RECOVERY_MS
  private recovered = false
  /** Pace at full scale when the descent began. */
  private paceBefore = 0
  private paceLimit = 0

  tick(intervalMs: number, budgetMs: number) {
    // One long hitch (a shader compiling) must not read as a slow GPU.
    const dt = Math.min(intervalMs, budgetMs * 4)
    this.ema = this.ema ? this.ema + (dt - this.ema) * 0.1 : budgetMs
    if (this.ema < this.paceLimit * 0.8) this.paceLimit = 0
    if (this.ema > Math.max(budgetMs, this.paceLimit) * 1.3) { this.slowMs += dt; this.steadyMs = 0 }
    else { this.steadyMs += dt; this.slowMs = 0 }

    if (this.slowMs > 1000) this.lower()
    else if (this.steadyMs > this.recoveryMs && this.scale < 1) {
      this.scale = Math.min(1, this.scale / STEP)
      this.steadyMs = 0
      this.recovered = true
    }
  }

  private lower() {
    this.slowMs = 0
    if (this.scale === 1) this.paceBefore = this.ema
    if (this.scale === MIN_SCALE) {
      if (this.ema < this.paceBefore * 0.9) return
      this.scale = 1
      this.paceLimit = this.ema
      return
    }
    this.scale = Math.max(MIN_SCALE, this.scale * STEP)
    if (this.recovered) this.recoveryMs = Math.min(MAX_RECOVERY_MS, this.recoveryMs * 2)
    this.recovered = false
  }
}

import type { Quality } from '@/store/types'

export interface QualityConfig { visualHeight: number; maxDpr: number }

export const QUALITY: Record<Exclude<Quality, 'auto'>, QualityConfig> = {
  low: { visualHeight: 360, maxDpr: 1 },
  medium: { visualHeight: 540, maxDpr: 1 },
  high: { visualHeight: 720, maxDpr: 1.5 },
}

/** Adjusts a resolution scale from observed frame times so slow GPUs stay fluid. */
export class Governor {
  scale = 1
  private ema = 16
  private slowMs = 0
  private fastMs = 0

  reset() { this.scale = 1; this.slowMs = 0; this.fastMs = 0 }

  tick(frameMs: number, budgetMs: number, dtMs: number) {
    this.ema += (frameMs - this.ema) * 0.1
    if (this.ema > budgetMs * 1.3) { this.slowMs += dtMs; this.fastMs = 0 }
    else if (this.ema < budgetMs * 0.7) { this.fastMs += dtMs; this.slowMs = 0 }
    else { this.slowMs = 0; this.fastMs = 0 }
    if (this.slowMs > 1000 && this.scale > 0.5) { this.scale = Math.max(0.5, this.scale * 0.85); this.slowMs = 0 }
    if (this.fastMs > 4000 && this.scale < 1) { this.scale = Math.min(1, this.scale * 1.1); this.fastMs = 0 }
  }
}

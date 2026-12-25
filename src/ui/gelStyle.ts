import type { CSSProperties } from 'react'
import { gelTint } from '@/engine/visuals/meta'
import { litShare } from './accent'

/** Film of a visual for the `.gel` class. */
export function gelStyle(id: string): CSSProperties {
  const gel = gelTint(id)
  return { '--gel': gel, '--lit': `${Math.round(litShare(gel) * 100)}%` } as CSSProperties
}

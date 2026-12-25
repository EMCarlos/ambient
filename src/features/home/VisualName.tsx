import { animate, useReducedMotion } from 'motion/react'
import { useEffect, useRef } from 'react'
import { gelNumber } from '@/engine/visuals/meta'
import { useStore } from '@/store'
import { visualName } from '@/ui/format'

/** Number and name of the visual on the wall. A new one slides in from the side of the fan it was on. */
export function VisualName() {
  const visualId = useStore((s) => s.profile.visualId)
  const name = useStore((s) => visualName(visualId, s.media))
  const reduced = useReducedMotion()
  const ref = useRef<HTMLDivElement>(null)
  const last = useRef(visualId)

  useEffect(() => {
    if (last.current === visualId) return
    const from = gelNumber(visualId) < gelNumber(last.current) ? -24 : 24
    last.current = visualId
    const run = animate(ref.current!, { opacity: [0, 1], x: [reduced ? 0 : from, 0] }, { duration: 0.26, ease: [0.16, 1, 0.3, 1] })
    return () => run.stop()
  }, [visualId, reduced])

  return (
    <div ref={ref} className="flex items-baseline gap-2">
      <span className="font-display text-lg text-accent tabular">{gelNumber(visualId)}</span>
      <span className="font-display truncate text-2xl leading-tight" data-testid="active-visual">{name}</span>
    </div>
  )
}

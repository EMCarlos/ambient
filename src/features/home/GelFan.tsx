import { motion, useReducedMotion, useScroll, useSpring, useTransform, useVelocity, type MotionStyle } from 'motion/react'
import { useEffect, useRef } from 'react'
import { VISUALS } from '@/engine/visuals/meta'
import { useStore } from '@/store'
import { GelStrip } from '@/ui/VisualCard'

/** The swatchbook. Its strips hang from a bolt, so flicking the fan makes them swing and settle. */
export function GelFan() {
  const visualId = useStore((s) => s.profile.visualId)
  const favorites = useStore((s) => s.settings.favorites)
  const reduced = useReducedMotion()
  const ref = useRef<HTMLDivElement>(null)
  const seen = useRef(false)
  const { scrollX } = useScroll({ container: ref })
  const speed = useVelocity(scrollX)
  const swing = useSpring(useTransform(speed, [-2500, 2500], [-14, 14]), { stiffness: 180, damping: 14, mass: 0.6 })

  useEffect(() => {
    ref.current?.querySelector('[data-on="true"]')?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: seen.current && !reduced ? 'smooth' : 'instant' })
    seen.current = true
  }, [visualId, reduced])

  const active = VISUALS.findIndex((v) => v.id === visualId)
  return (
    <motion.div
      ref={ref}
      role="group"
      aria-label="Muestrario de visuales"
      style={{ overflowY: 'hidden', ...(!reduced && { '--swing': swing }) } as MotionStyle}
      className="scroll-y relative z-10 -mt-12 flex snap-x snap-mandatory gap-2 overflow-x-auto px-[calc(50%-44px)] pt-4 pb-3"
    >
      {VISUALS.map((v, i) => (
        <GelStrip key={v.id} id={v.id} name={v.name} active={v.id === visualId} offset={active < 0 ? 0 : i - active} favorite={favorites.includes(v.id)} onSelect={() => useStore.getState().chooseVisual(v.id)} />
      ))}
    </motion.div>
  )
}
